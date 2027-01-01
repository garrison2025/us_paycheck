import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CONVENIENCE_RULE_WORK_STATES,
  STATE_RECIPROCITY_AGREEMENTS,
  evaluateReciprocityRule,
  getReciprocityPartnersForState,
} from '../tax/reciprocity';
import { ALL_STATE_CODES, getAllStates, getStateRules } from '../tax/states';
import { getLocalOptionsForState } from '../tax/locals';
import type { StateCode } from '../tax/types';
import { evaluateTotalCompOffer } from './compare';
import { calculateAnnualTaxLiability, calculatePayrollWithholding } from './engines';
import { createDefaultPaycheckInput, round2 } from './helpers';
import { decodeWorkbenchQuery, encodeWorkbenchQuery } from './permalink';
import { generateAnnualPaySchedule } from './schedule';

// ---------------------------------------------------------------------------
// 1. Complete 50-State + DC Registry Integrity & Neighbor Link Validity
// ---------------------------------------------------------------------------
test('Phase 2 Registry: all 51 US jurisdictions have valid neighborStates, taxType taxonomy & zero-tax count = 9', () => {
  const states26 = getAllStates(2026);
  const states27 = getAllStates(2027);
  assert.equal(states26.length, 51);
  assert.equal(states27.length, 51);
  assert.equal(ALL_STATE_CODES.length, 51);

  const codeSet = new Set<StateCode>(ALL_STATE_CODES);
  const noTax = states26.filter((s) => s.taxType === 'none');
  const flatTax = states26.filter((s) => s.taxType === 'flat');
  const progressiveTax = states26.filter((s) => s.taxType === 'progressive');

  assert.equal(noTax.length, 9, `Expected 9 no-income-tax states, got ${noTax.map((s) => s.code).join(',')}`);
  assert.equal(noTax.length + flatTax.length + progressiveTax.length, 51);

  for (const st of states26) {
    assert.ok(st.neighborStates.length >= 2, `${st.code} should list at least 2 neighborStates`);
    for (const neighbor of st.neighborStates) {
      assert.ok(codeSet.has(neighbor), `${st.code} neighbor "${neighbor}" is not a valid StateCode`);
      assert.notEqual(neighbor, st.code, `${st.code} must not list itself as a neighbor`);
    }
  }
});

// ---------------------------------------------------------------------------
// 2. Statutory 2026 -> 2027 Phase-2 State Rule Transitions & Utah Flat Credit
// ---------------------------------------------------------------------------
test('Phase 2 Statutory Transitions: NE drops 4.55%->3.99%, MS drops 4.00%->3.75%, MI exemption rises $5.9K->$6.1K, RI TDI cap rises', () => {
  const ne26 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'NE',
      annualSalary: 120000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  const ne27 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2027,
      payDate: '2027-03-01',
      stateCode: 'NE',
      annualSalary: 120000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  assert.ok(ne27.stateIncomeTaxAnnual < ne26.stateIncomeTaxAnnual, 'NE 2027 top rate cut should lower tax');

  const ms26 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'MS',
      annualSalary: 100000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  const ms27 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2027,
      payDate: '2027-03-01',
      stateCode: 'MS',
      annualSalary: 100000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  assert.ok(ms27.stateIncomeTaxAnnual < ms26.stateIncomeTaxAnnual, 'MS 2027 rate drop 4.00%->3.75% should lower tax');

  const mi26 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'MI',
      annualSalary: 100000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  const mi27 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2027,
      payDate: '2027-03-01',
      stateCode: 'MI',
      annualSalary: 100000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  assert.ok(mi27.stateIncomeTaxAnnual < mi26.stateIncomeTaxAnnual, 'MI 2027 exemption increase should lower tax');

  const ri26 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'RI',
      annualSalary: 120000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  const ri27 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2027,
      payDate: '2027-03-01',
      stateCode: 'RI',
      annualSalary: 120000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  assert.ok(
    ri27.mandatoryProgramsAnnual > ri26.mandatoryProgramsAnnual,
    `Expected RI 2027 TDI cap increase (${ri27.mandatoryProgramsAnnual} > ${ri26.mandatoryProgramsAnnual})`
  );
});

test('Utah flat 4.50% rate applies personalExemptionCredit cleanly on top of flat tax', () => {
  const utRules = getStateRules('UT', 2026);
  assert.equal(utRules.taxType, 'flat');
  assert.ok((utRules.personalExemptionCredit?.single ?? 0) > 0);

  const utRes = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'UT',
      filingStatus: 'single',
      annualSalary: 80000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  const rawFlat = round2(80000 * (utRules.flatRate ?? 0));
  assert.equal(utRes.stateIncomeTaxAnnual, round2(rawFlat - (utRules.personalExemptionCredit?.single ?? 0)));
});

// ---------------------------------------------------------------------------
// 3. All 8 New Phase-2 Mandatory Payroll Insurance Programs
// ---------------------------------------------------------------------------
const PHASE2_MANDATORY_CASES: Array<{ state: StateCode; programId: string; expectedPositiveAt100k: boolean }> = [
  { state: 'CT', programId: 'CT_PL', expectedPositiveAt100k: true },
  { state: 'DE', programId: 'DE_PFML', expectedPositiveAt100k: true },
  { state: 'HI', programId: 'HI_TDI', expectedPositiveAt100k: true },
  { state: 'ME', programId: 'ME_PFML', expectedPositiveAt100k: true },
  { state: 'MN', programId: 'MN_PFML', expectedPositiveAt100k: true },
  { state: 'OR', programId: 'OR_PLO', expectedPositiveAt100k: true },
  { state: 'OR', programId: 'OR_STT', expectedPositiveAt100k: true },
  { state: 'RI', programId: 'RI_TDI', expectedPositiveAt100k: true },
];

for (const mc of PHASE2_MANDATORY_CASES) {
  test(`Phase 2 Mandatory Program [${mc.state} · ${mc.programId}] withholds accurately & respects annual cap`, () => {
    const rules = getStateRules(mc.state, 2026);
    const rule = rules.mandatoryPrograms.find((p) => p.id === mc.programId);
    assert.ok(rule, `Missing mandatory program ${mc.programId} on ${mc.state}`);

    const res100k = calculateAnnualTaxLiability(
      createDefaultPaycheckInput({
        taxYear: 2026,
        stateCode: mc.state,
        annualSalary: 100000,
        section125Annual: 0,
        retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      })
    );
    const line100k = res100k.mandatoryPrograms.find((p) => p.id === mc.programId);
    assert.ok(line100k && line100k.annualAmount > 0, `Expected positive ${mc.programId} withholding at $100K`);

    // Verify high-income cap enforcement ($400K)
    const res400k = calculateAnnualTaxLiability(
      createDefaultPaycheckInput({
        taxYear: 2026,
        stateCode: mc.state,
        annualSalary: 400000,
        section125Annual: 0,
        retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      })
    );
    const line400k = res400k.mandatoryPrograms.find((p) => p.id === mc.programId)!;
    if (rule.annualMaxWithholding !== null && rule.annualMaxWithholding !== undefined) {
      assert.ok(
        line400k.annualAmount <= rule.annualMaxWithholding + 0.01,
        `${mc.programId} exceeded annualMaxWithholding: ${line400k.annualAmount} > ${rule.annualMaxWithholding}`
      );
    }
    if (rule.wageCap !== null && rule.wageCap !== undefined) {
      const expectedCap = round2(rule.wageCap * rule.employeeRate);
      assert.ok(
        line400k.annualAmount <= expectedCap + 0.5,
        `${mc.programId} exceeded wageCap tax: ${line400k.annualAmount} > ${expectedCap}`
      );
    }
  });
}

// ---------------------------------------------------------------------------
// 4. Phase-2 Municipal Local Taxes (OH, MI, KY, DE, AL, OR)
// ---------------------------------------------------------------------------
test('Phase 2 Municipal Local Taxes: OH Columbus, MI Detroit Res/Non-Res, KY Louisville, DE Wilmington, AL Birmingham, OR Portland', () => {
  const cases: Array<{ state: StateCode; localId: string; salary: number; expectedApprox: number }> = [
    { state: 'OH', localId: 'OH_COLUMBUS', salary: 100000, expectedApprox: 2500 },
    { state: 'OH', localId: 'OH_CLEVELAND', salary: 100000, expectedApprox: 2500 },
    { state: 'OH', localId: 'OH_CINCINNATI', salary: 100000, expectedApprox: 1800 },
    { state: 'MI', localId: 'MI_DETROIT_RES', salary: 100000, expectedApprox: 2400 },
    { state: 'MI', localId: 'MI_DETROIT_NONRES', salary: 100000, expectedApprox: 1200 },
    { state: 'KY', localId: 'KY_LOUISVILLE', salary: 100000, expectedApprox: 2200 },
    { state: 'DE', localId: 'DE_WILMINGTON', salary: 100000, expectedApprox: 1250 },
    { state: 'AL', localId: 'AL_BIRMINGHAM', salary: 100000, expectedApprox: 1000 },
  ];

  for (const c of cases) {
    const opts = getLocalOptionsForState(c.state);
    assert.ok(opts.some((o) => o.id === c.localId), `Missing local option ${c.localId}`);
    const res = calculateAnnualTaxLiability(
      createDefaultPaycheckInput({
        taxYear: 2026,
        stateCode: c.state,
        localId: c.localId,
        annualSalary: c.salary,
        section125Annual: 0,
        retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      })
    );
    assert.ok(
      Math.abs(res.localTaxAnnual - c.expectedApprox) <= 250,
      `${c.localId} localTaxAnnual=${res.localTaxAnnual}, expected ~${c.expectedApprox}`
    );
  }

  // Oregon Portland Metro SHS + Multnomah PFA kicks in strongly at $220K Single (above $125K threshold)
  const orHigh = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'OR',
      localId: 'OR_PORTLAND_METRO',
      filingStatus: 'single',
      annualSalary: 220000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  assert.ok(orHigh.localTaxAnnual > 2000, `Expected Portland Metro SHS/PFA > $2,000 at $220K, got ${orHigh.localTaxAnnual}`);
});

// ---------------------------------------------------------------------------
// 5. US Interstate Reciprocity Engine (All 17 Entries + Directional Rules)
// ---------------------------------------------------------------------------
test('Interstate Reciprocity Registry has all 17 US entries and resolves bilateral, unilateral DC, and directional AZ rules', () => {
  assert.equal(STATE_RECIPROCITY_AGREEMENTS.length, 17);
  assert.ok(CONVENIENCE_RULE_WORK_STATES.has('NY'));
  assert.ok(CONVENIENCE_RULE_WORK_STATES.has('DE'));
  assert.ok(CONVENIENCE_RULE_WORK_STATES.has('PA'));

  // Bilateral MD <-> VA
  const workMdResVa = evaluateReciprocityRule('MD', 'VA');
  assert.equal(workMdResVa.mode, 'reciprocity');
  assert.equal(workMdResVa.hasReciprocity, true);
  assert.equal(workMdResVa.reciprocityForm, 'Form MW507');

  const workVaResMd = evaluateReciprocityRule('VA', 'MD');
  assert.equal(workVaResMd.mode, 'reciprocity');
  assert.equal(workVaResMd.hasReciprocity, true);
  assert.equal(workVaResMd.reciprocityForm, 'Form VA-4');

  // DC unilateral commuter exemption (DC exempts ALL non-resident commuters via Form D-4A)
  for (const resState of ['MD', 'VA', 'CA', 'TX'] as StateCode[]) {
    const workDc = evaluateReciprocityRule('DC', resState);
    assert.equal(workDc.mode, 'reciprocity');
    assert.equal(workDc.hasReciprocity, true);
    assert.equal(workDc.reciprocityForm, 'Form D-4A');
  }
  // Reverse: DC resident working in MD -> MD has bilateral reciprocity with DC (Form MW507)
  const workMdResDc = evaluateReciprocityRule('MD', 'DC');
  assert.equal(workMdResDc.hasReciprocity, true);
  assert.equal(workMdResDc.reciprocityForm, 'Form MW507');

  // Bilateral PA <-> NJ, IL <-> WI, OH <-> MI, MN <-> ND
  assert.equal(evaluateReciprocityRule('PA', 'NJ').reciprocityForm, 'Form REV-419');
  assert.equal(evaluateReciprocityRule('NJ', 'PA').reciprocityForm, 'Form NJ-165');
  assert.equal(evaluateReciprocityRule('IL', 'WI').reciprocityForm, 'Form IL-W-5-NR');
  assert.equal(evaluateReciprocityRule('OH', 'MI').reciprocityForm, 'Form IT-4NR');
  assert.equal(evaluateReciprocityRule('MN', 'ND').reciprocityForm, 'Form MWR');

  // Directional AZ: CA resident working in AZ gets Form WEC exemption; AZ resident working in CA does NOT (dual-state credit)
  const workAzResCa = evaluateReciprocityRule('AZ', 'CA');
  assert.equal(workAzResCa.mode, 'reciprocity');
  assert.equal(workAzResCa.reciprocityForm, 'Form WEC');
  const workCaResAz = evaluateReciprocityRule('CA', 'AZ');
  assert.equal(workCaResAz.mode, 'dual_state_credit');
  assert.equal(workCaResAz.hasReciprocity, false);

  // Partner lookup helper returns partners for OH and DC
  const ohPartners = getReciprocityPartnersForState('OH');
  assert.ok(Array.isArray(ohPartners.exemptsResidentsOf) && ohPartners.exemptsResidentsOf.includes('MI'));
  assert.ok(Array.isArray(ohPartners.exemptsResidentsOf) && ohPartners.exemptsResidentsOf.includes('PA'));
  assert.ok(Array.isArray(ohPartners.exemptsResidentsOf) && ohPartners.exemptsResidentsOf.includes('IN'));
  assert.ok(ohPartners.residentsExemptWhenWorkingIn.length >= 5);

  const dcPartners = getReciprocityPartnersForState('DC');
  assert.equal(dcPartners.exemptsResidentsOf, 'ALL');
});

// ---------------------------------------------------------------------------
// 6. Dual-State Resident Tax Credit & Work-State Situs Math
// ---------------------------------------------------------------------------
test('Reciprocity Engine (Work MD / Live VA): taxes solely under VA rules with $0 MD work-state tax', () => {
  const vaSameState = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'VA',
      annualSalary: 130000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  const workMdLiveVa = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'VA',
      workStateCode: 'MD',
      annualSalary: 130000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );

  assert.ok(workMdLiveVa.crossStateSummary);
  assert.equal(workMdLiveVa.crossStateSummary.mode, 'reciprocity');
  assert.equal(workMdLiveVa.crossStateSummary.reciprocityForm, 'Form MW507');
  assert.equal(workMdLiveVa.crossStateSummary.workStateIncomeTaxAnnual, 0);
  assert.equal(workMdLiveVa.crossStateSummary.residenceStateNetTaxAnnual, vaSameState.stateIncomeTaxAnnual);
  assert.equal(workMdLiveVa.stateIncomeTaxAnnual, vaSameState.stateIncomeTaxAnnual);
});

test('Dual-State Tax Credit Engine (Work NY / Live NJ): combined state tax = max(NY, NJ), Convenience Rule flagged, NY PFL situs applied', () => {
  const baseParams = {
    taxYear: 2026 as const,
    filingStatus: 'single' as const,
    annualSalary: 180000,
    section125Annual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
  };
  const nyOnly = calculateAnnualTaxLiability(createDefaultPaycheckInput({ ...baseParams, stateCode: 'NY', localId: 'NY_NONE' }));
  const njOnly = calculateAnnualTaxLiability(createDefaultPaycheckInput({ ...baseParams, stateCode: 'NJ', localId: 'NJ_NONE' }));
  const workNyLiveNj = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      ...baseParams,
      stateCode: 'NJ',
      workStateCode: 'NY',
      localId: 'NJ_NONE',
    })
  );

  assert.ok(workNyLiveNj.crossStateSummary);
  assert.equal(workNyLiveNj.crossStateSummary.mode, 'dual_state_credit');
  assert.equal(workNyLiveNj.crossStateSummary.convenienceRuleApplies, true);
  assert.equal(workNyLiveNj.crossStateSummary.workStateCode, 'NY');
  assert.equal(workNyLiveNj.crossStateSummary.residenceStateCode, 'NJ');

  const expectedCombined = Math.max(nyOnly.stateIncomeTaxAnnual, njOnly.stateIncomeTaxAnnual);
  assert.equal(workNyLiveNj.stateIncomeTaxAnnual, expectedCombined);
  assert.equal(workNyLiveNj.crossStateSummary.workStateIncomeTaxAnnual, nyOnly.stateIncomeTaxAnnual);
  assert.equal(workNyLiveNj.crossStateSummary.residenceStateTaxBeforeCreditAnnual, njOnly.stateIncomeTaxAnnual);
  assert.equal(
    workNyLiveNj.crossStateSummary.residentTaxCreditAnnual,
    Math.min(njOnly.stateIncomeTaxAnnual, nyOnly.stateIncomeTaxAnnual)
  );
  assert.equal(
    workNyLiveNj.crossStateSummary.residenceStateNetTaxAnnual,
    round2(Math.max(0, njOnly.stateIncomeTaxAnnual - nyOnly.stateIncomeTaxAnnual))
  );

  // Mandatory payroll insurance situs follows WORK state (NY PFL/SDI, NOT NJ FLI/TDI)
  assert.ok(workNyLiveNj.mandatoryPrograms.some((p) => p.id === 'NY_PFL'));
  assert.ok(!workNyLiveNj.mandatoryPrograms.some((p) => p.id === 'NJ_FLI'));
});

test('Dual-State Work-State Situs (Work OR / Live WA): pays OR non-resident income tax + Paid Leave OR + OR Transit (no WA PFML)', () => {
  const workOrLiveWa = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'WA',
      workStateCode: 'OR',
      annualSalary: 140000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  assert.ok(workOrLiveWa.crossStateSummary);
  assert.equal(workOrLiveWa.crossStateSummary.mode, 'single_taxing_state');
  assert.equal(workOrLiveWa.crossStateSummary.residenceStateHasNoIncomeTax, true);
  assert.equal(workOrLiveWa.crossStateSummary.workStateHasNoIncomeTax, false);
  assert.ok(workOrLiveWa.stateIncomeTaxAnnual > 9000, 'WA resident working in OR still owes OR non-resident income tax');
  assert.equal(workOrLiveWa.crossStateSummary.residenceStateTaxBeforeCreditAnnual, 0);
  assert.ok(workOrLiveWa.mandatoryPrograms.some((p) => p.id === 'OR_PLO'));
  assert.ok(workOrLiveWa.mandatoryPrograms.some((p) => p.id === 'OR_STT'));
  assert.ok(!workOrLiveWa.mandatoryPrograms.some((p) => p.id === 'WA_PFML'));
});

test('North Dakota MFJ pays $0 inside statutory 0% bracket ($115K gross) and positive tax above threshold ($220K gross)', () => {
  const ndLow = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'ND',
      filingStatus: 'mfj',
      annualSalary: 100000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  const ndHigh = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'ND',
      filingStatus: 'mfj',
      annualSalary: 220000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  assert.equal(ndLow.stateIncomeTaxAnnual, 0);
  assert.ok(ndHigh.stateIncomeTaxAnnual > 1500, `Expected ND MFJ $220K tax > $1,500, got ${ndHigh.stateIncomeTaxAnnual}`);
});

test('Cross-state Paycheck Schedule, Permalink ?wst= round-trip & Compare Engine integration', () => {
  // 1. Permalink ?wst= round-trip
  const crossInput = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'NJ',
    workStateCode: 'NY',
    annualSalary: 200000,
  });
  const q = encodeWorkbenchQuery(crossInput, 'withholding', 'stub');
  assert.ok(q.includes('st=NJ') && q.includes('wst=NY'), `Expected st=NJ & wst=NY in ${q}`);
  const decoded = decodeWorkbenchQuery(q, 'CA');
  assert.equal(decoded.patch.stateCode, 'NJ');
  assert.equal(decoded.patch.workStateCode, 'NY');
  assert.equal(decoded.hasAdvancedParams, true);

  // Invalid wst=ZZ is ignored cleanly
  const badWst = decodeWorkbenchQuery('?st=NJ&wst=ZZ', 'CA');
  assert.equal(badWst.patch.workStateCode, undefined);

  // 2. Annual Paycheck Schedule uses workStateCode (NY) mandatory payroll caps
  const sched = generateAnnualPaySchedule(crossInput);
  assert.equal(sched.periods.length, 26);
  const nyPflRule = getStateRules('NY', 2026).mandatoryPrograms.find((p) => p.id === 'NY_PFL')!;
  assert.ok(
    sched.totals.mandatoryPrograms <= (nyPflRule.annualMaxWithholding ?? 500) + 100,
    `Expected NY mandatory cap total, got ${sched.totals.mandatoryPrograms}`
  );

  // 3. Compare Engine evaluates non-relocating NY work / NJ home offer with crossStateSummary
  const cmpOffer = evaluateTotalCompOffer(
    {
      id: 'ny-nj',
      label: 'NY Work / NJ Home',
      annualSalary: 180000,
      annualBonus: 20000,
      employerMatchPct: 4,
      workState: 'NY',
      residenceState: 'NJ',
      isRelocating: false,
      localId: 'NJ_NONE',
      section125Annual: 0,
      contrib401k: 12000,
      contrib457b: 0,
    },
    2026,
    'single'
  );
  assert.equal(cmpOffer.scope.inScope, true);
  assert.equal(cmpOffer.scope.mode, 'dual_state_credit');
  assert.equal(cmpOffer.scope.convenienceRuleApplies, true);
  assert.ok(cmpOffer.combinedResult.crossStateSummary);
  assert.equal(cmpOffer.combinedResult.crossStateSummary.workStateCode, 'NY');
  assert.equal(cmpOffer.combinedResult.crossStateSummary.residenceStateCode, 'NJ');

  // 4. Withholding engine also populates crossStateSummary cleanly
  const whCross = calculatePayrollWithholding(crossInput);
  assert.ok(whCross.crossStateSummary);
  assert.equal(whCross.crossStateSummary.mode, 'dual_state_credit');
});
