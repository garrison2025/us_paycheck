import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { evaluateTotalCompOffer } from './compare';
import { calculateContractorVsW2 } from './contractor';
import { encodeContractorQuery, readInitialContractorParams } from '../../views/ContractorPage';
import { calculateAnnualTaxLiability, calculatePayrollWithholding, computeAllowableObbbaDeductions } from './engines';
import {
  createDefaultPaycheckInput,
  formatCrossStateCsvStateTaxLabel,
  formatCrossStateJurisdictionBadge,
  formatPaycheckSummaryText,
  round2,
} from './helpers';
import {
  calculateBonusWithholding,
  calculateOvertimeDeduction,
  calculateTipDeduction,
  canCarryTipsToW2Workbench,
} from './obbba';
import { decodeWorkbenchQuery, encodeWorkbenchQuery, resolveModeSwitchSearch } from './permalink';
import {
  buildDefaultScenarioName,
  calculateRaiseImpact,
  MAX_SAVED_SCENARIOS,
  parseSavedScenarios,
  removeSavedScenario,
  upsertSavedScenario,
  type SavedScenario,
} from './scenarios';
import { generateAnnualPaySchedule } from './schedule';
import { diagnosePaycheckVariance } from './verification';
import { ALL_CANONICAL_PATHS, parseRoute } from '../router';
import { matchesStateDirectoryQuery } from '../searchIndex';
import { CITY_LANDING_PAGES, getCityPageBySlug } from '../tax/cityPages';
import { getLocalOptionById, getLocalOptionsForState, getWorkLocalOptionsForState } from '../tax/locals';
import { evaluateReciprocityRule, NO_INCOME_TAX_STATES } from '../tax/reciprocity';
import { getAllStates, getStateRules } from '../tax/states';
import { readInitialBonusParams } from '../../views/BonusTaxPage';
import { readInitialOvertimeParams, readInitialTipParams } from '../../views/OvertimeTipsPages';

test('Cross-state work-city local tax: NJ resident working in Philadelphia Non-Resident pays $0 PA state tax via REV-419 + 3.425% Philly wage tax', () => {
  const input = createDefaultPaycheckInput({
    taxYear: 2026,
    payDate: '2026-07-15',
    stateCode: 'NJ',
    workStateCode: 'PA',
    workLocalId: 'PA_PHILA_NONRES',
    annualSalary: 120000,
    section125Annual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
  });

  const res = calculatePayrollWithholding(input);
  assert.ok(res.crossStateSummary, 'Expected crossStateSummary');
  assert.equal(res.crossStateSummary.mode, 'reciprocity');
  assert.equal(res.crossStateSummary.reciprocityForm, 'Form REV-419');
  assert.equal(res.crossStateSummary.workStateIncomeTaxAnnual, 0);
  // Philadelphia Non-Resident effective 2026-07-01 is 3.425% of $120,000 = $4,110
  assert.equal(res.localTaxAnnual, 4110);
  assert.equal(res.crossStateSummary.workLocalTaxAnnual, 4110);
  assert.match(res.localLabelApplied, /Philadelphia — Non-Resident/);

  // Exact accounting identity preserved
  const reconstructedNet = round2(
    res.grossAnnual -
      res.preTaxSection125Annual -
      res.preTax401kAnnual -
      res.preTax457bAnnual -
      res.totalTaxesAnnual -
      res.postTaxAnnual
  );
  assert.equal(reconstructedNet, res.netPayAnnual);

  // Full-year schedule tracks July 1, 2026 Philadelphia Non-Res rate drop (3.43% -> 3.425%)
  const schedule = generateAnnualPaySchedule(input);
  assert.ok(
    schedule.milestones.some((m) => m.kind === 'local_rate_change'),
    'Expected mid-year local rate change milestone for cross-state Philadelphia Non-Resident'
  );
});

test('Cross-state combined residence + work-city local tax: IN Marion County resident working in OH Columbus pays both local taxes', () => {
  const input = createDefaultPaycheckInput({
    taxYear: 2026,
    payDate: '2026-07-15',
    stateCode: 'IN',
    localId: 'IN_MARION',
    workStateCode: 'OH',
    workLocalId: 'OH_COLUMBUS',
    annualSalary: 100000,
    section125Annual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
  });

  const res = calculateAnnualTaxLiability(input);
  assert.equal(res.crossStateSummary?.mode, 'reciprocity');
  assert.equal(res.crossStateSummary?.reciprocityForm, 'Form IT-4NR');
  // Columbus 2.50% of $100,000 = $2,500; Marion County 2.02% of ($100,000 - $1,000 IN exemption = $99,000) = $1,999.80
  assert.equal(res.crossStateSummary?.workLocalTaxAnnual, 2500);
  assert.equal(res.localTaxAnnual, 4499.8);
  assert.match(res.localLabelApplied, /Marion.*Columbus/);
});

test('Permalink round-trips wloc query parameter and rejects invalid work local IDs', () => {
  const input = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'NJ',
    workStateCode: 'PA',
    workLocalId: 'PA_PHILA_NONRES',
    annualSalary: 140000,
  });
  const q = encodeWorkbenchQuery(input, 'withholding', 'stub');
  assert.match(q, /wst=PA/);
  assert.match(q, /wloc=PA_PHILA_NONRES/);

  const decoded = decodeWorkbenchQuery(q, 'TX');
  assert.equal(decoded.patch.stateCode, 'NJ');
  assert.equal(decoded.patch.workStateCode, 'PA');
  assert.equal(decoded.patch.workLocalId, 'PA_PHILA_NONRES');

  // Resident-only local IDs must NOT be accepted for wloc
  const invalidDecoded = decodeWorkbenchQuery('?st=NJ&wst=PA&wloc=PA_PHILA_RES', 'TX');
  assert.equal(invalidDecoded.patch.workLocalId, undefined);

  // Verify getWorkLocalOptionsForState excludes resident-only NYC / Philly Res / Detroit Res
  const nyWorkLocals = getWorkLocalOptionsForState('NY').map((o) => o.id);
  assert.ok(!nyWorkLocals.includes('NY_NYC'));
  assert.ok(nyWorkLocals.includes('NY_YONKERS_NONRES'));
  const kyWorkLocals = getWorkLocalOptionsForState('KY').map((o) => o.id);
  assert.ok(kyWorkLocals.includes('KY_LOUISVILLE_NONRES'));
});

test('formatPaycheckSummaryText reflects cross-state reciprocity and local tax labels', () => {
  const input = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'NJ',
    workStateCode: 'PA',
    workLocalId: 'PA_PHILA_NONRES',
    annualSalary: 120000,
  });
  const res = calculatePayrollWithholding(input);
  const text = formatPaycheckSummaryText({
    result: res,
    taxYear: 2026,
    stateName: 'New Jersey',
    frequencyLabel: 'Biweekly',
  });
  assert.match(text, /Work PA → Home NJ/);
  assert.match(text, /REV-419/);
  assert.match(text, /Philadelphia — Non-Resident/);
});

test('calculateRaiseImpact preserves exact delta identity, models SS cap crossover retention jump, and scales 401(k)%', () => {
  // Base salary $100K in TX (below SS cap) vs. $190K in TX (above $184.5K SS cap)
  const base100k = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'TX',
    annualSalary: 100000,
    section125Annual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
  });
  const impact100k = calculateRaiseImpact({
    baseInput: base100k,
    raiseMode: 'dollar',
    raiseValue: 10000,
    engineMode: 'annual',
  });
  assert.equal(impact100k.grossDeltaAnnual, 10000);
  assert.equal(impact100k.newGrossAnnual, 110000);
  assert.equal(
    round2(
      impact100k.netDeltaAnnual +
        impact100k.federalDeltaAnnual +
        impact100k.ficaDeltaAnnual +
        impact100k.stateLocalDeltaAnnual +
        impact100k.preTaxDeltaAnnual
    ),
    impact100k.grossDeltaAnnual
  );
  // Below SS cap: FICA delta is 7.65% of $10,000 = $765
  assert.equal(impact100k.ficaDeltaAnnual, 765);

  // Above SS cap ($190K -> $200K, still <= $200K Addl Medicare): FICA delta drops to Medicare 1.45% = $145!
  const base190k = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'TX',
    annualSalary: 190000,
    section125Annual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
  });
  const impact190k = calculateRaiseImpact({
    baseInput: base190k,
    raiseMode: 'dollar',
    raiseValue: 10000,
    engineMode: 'annual',
  });
  assert.equal(impact190k.ficaDeltaAnnual, 145);

  // 10% raise with 10% 401(k) scaling increases pre-tax 401(k) by $1,000
  const baseWith401k = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'TX',
    annualSalary: 100000,
    section125Annual: 0,
    retirement401k403b: { annualContribution: 10000, ytdAmount: 0 },
  });
  const impactPct = calculateRaiseImpact({
    baseInput: baseWith401k,
    raiseMode: 'percent',
    raiseValue: 10,
    engineMode: 'annual',
    k401Percent: 10,
  });
  assert.equal(impactPct.grossDeltaAnnual, 10000);
  assert.equal(impactPct.preTaxDeltaAnnual, 1000);
  assert.equal(impactPct.raisedInput.retirement401k403b.annualContribution, 11000);
});

test('SavedScenario storage helpers validate, deduplicate, enforce max cap, and remove cleanly', () => {
  assert.deepEqual(parseSavedScenarios(null), []);
  assert.deepEqual(parseSavedScenarios('{bad json'), []);
  assert.deepEqual(parseSavedScenarios(JSON.stringify([{ bad: true }])), []);

  const makeScenario = (idx: number, query = `?st=TX&sal=${100000 + idx * 1000}`): SavedScenario => ({
    id: `id_${idx}`,
    name: buildDefaultScenarioName({ stateCode: 'TX', grossAnnual: 100000 + idx * 1000, taxYear: 2026 }),
    savedAt: '2026-07-15T00:00:00.000Z',
    query,
    stateCode: 'TX',
    taxYear: 2026,
    engineMode: 'withholding',
    payFrequency: 'biweekly',
    grossAnnual: 100000 + idx * 1000,
    netPayAnnual: 75000 + idx * 700,
    netPayPeriod: round2((75000 + idx * 700) / 26),
  });

  let list: SavedScenario[] = [];
  for (let i = 0; i < MAX_SAVED_SCENARIOS + 3; i += 1) {
    list = upsertSavedScenario(list, makeScenario(i));
  }
  assert.equal(list.length, MAX_SAVED_SCENARIOS);
  assert.equal(list[0].id, `id_${MAX_SAVED_SCENARIOS + 2}`);

  // Round-trip through JSON parse validation
  const parsed = parseSavedScenarios(JSON.stringify(list));
  assert.equal(parsed.length, MAX_SAVED_SCENARIOS);

  // Deduplicating same query moves updated item to top without growing length
  const dup = { ...makeScenario(99, parsed[3].query), name: 'Updated Label' };
  const deduped = upsertSavedScenario(parsed, dup);
  assert.equal(deduped.length, MAX_SAVED_SCENARIOS);
  assert.equal(deduped[0].name, 'Updated Label');

  // Remove by ID
  const afterRemove = removeSavedScenario(deduped, deduped[0].id);
  assert.equal(afterRemove.length, MAX_SAVED_SCENARIOS - 1);
});

test('Bonus Tax engine supports statutory state supplemental flat rates (OR 8.00%, CT 6.99%, MN 6.25%, OH 3.50%, MD 6.50%+county)', () => {
  const cases: Array<{ state: 'OR' | 'CT' | 'MN' | 'OH' | 'NC'; expectedFlat: number; localId?: string }> = [
    { state: 'OR', expectedFlat: 800 }, // 8.00% of $10,000
    { state: 'CT', expectedFlat: 699 }, // 6.99% of $10,000
    { state: 'MN', expectedFlat: 625 }, // 6.25% of $10,000
    { state: 'OH', expectedFlat: 350, localId: 'OH_NONE' }, // 3.50% of $10,000
    { state: 'NC', expectedFlat: 409 }, // 4.09% of $10,000 in 2026
  ];

  for (const c of cases) {
    const res = calculateBonusWithholding({
      taxYear: 2026,
      payDate: '2026-07-15',
      stateCode: c.state,
      localId: c.localId,
      filingStatus: 'single',
      regularAnnualSalary: 100000,
      bonusAmount: 10000,
      ytdBonusWages: 0,
      ytdEmployerSsTaxableWages: 60000,
      ytdEmployerMedicareTaxableWages: 60000,
      isSeparatelyStated: true,
      hasRegularWageWithholdingInCurrentOrPriorYear: true,
    });
    assert.equal(res.flatStateAndLocalWithholding, c.expectedFlat, `Failed flat supplemental for ${c.state}`);
    assert.ok(res.stateSupplementalNote && res.stateSupplementalNote.length > 20);
  }

  // MD Montgomery County (3.20%) + 6.50% state (HB 352) = 9.70% ($970 on $10,000) for 2026 & 2027
  for (const [taxYear, payDate] of [
    [2026, '2026-07-15'],
    [2027, '2027-02-15'],
  ] as const) {
    const mdRes = calculateBonusWithholding({
      taxYear,
      payDate,
      stateCode: 'MD',
      localId: 'MD_MONTGOMERY',
      filingStatus: 'single',
      regularAnnualSalary: 100000,
      bonusAmount: 10000,
      ytdBonusWages: 0,
      ytdEmployerSsTaxableWages: 60000,
      ytdEmployerMedicareTaxableWages: 60000,
      isSeparatelyStated: true,
      hasRegularWageWithholdingInCurrentOrPriorYear: true,
    });
    assert.equal(mdRes.flatStateAndLocalWithholding, 970, `Failed MD flat supplemental for ${taxYear}`);
    assert.match(mdRes.stateSupplementalNote ?? '', /6\.50% top state rate/);
  }
});

test('Bonus 401(k) pre-tax deferral reduces federal & conforming state tax, leaves FICA unchanged, respects IRS cap, and honors PA non-conformity', () => {
  const baseOr = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-07-15',
    stateCode: 'OR',
    filingStatus: 'single',
    regularAnnualSalary: 100000,
    bonusAmount: 10000,
    bonus401kPercent: 0,
    ytdBonusWages: 0,
    ytdEmployerSsTaxableWages: 60000,
    ytdEmployerMedicareTaxableWages: 60000,
    isSeparatelyStated: true,
    hasRegularWageWithholdingInCurrentOrPriorYear: true,
  });
  const with401kOr = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-07-15',
    stateCode: 'OR',
    filingStatus: 'single',
    regularAnnualSalary: 100000,
    bonusAmount: 10000,
    bonus401kPercent: 10, // $1,000 pre-tax deferral
    ytdBonusWages: 0,
    ytdEmployerSsTaxableWages: 60000,
    ytdEmployerMedicareTaxableWages: 60000,
    isSeparatelyStated: true,
    hasRegularWageWithholdingInCurrentOrPriorYear: true,
  });

  assert.equal(with401kOr.bonus401kDeferral, 1000);
  // Federal flat 22% on $9,000 = $1,980 (down from $2,200)
  assert.equal(with401kOr.flatFederalWithholding, 1980);
  // OR conforms to 401(k): 8.00% on $9,000 = $720 (down from $800)
  assert.equal(with401kOr.flatStateAndLocalWithholding, 720);
  // FICA must remain identical ($620 SS + $145 Med)
  assert.equal(with401kOr.socialSecurityWithholding, baseOr.socialSecurityWithholding);
  assert.equal(with401kOr.medicareWithholding, baseOr.medicareWithholding);

  // PA does NOT conform to 401(k): PA 3.07% state tax still applies to full $10,000 ($307)
  const paBonus = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-07-15',
    stateCode: 'PA',
    localId: 'PA_NONE',
    filingStatus: 'single',
    regularAnnualSalary: 100000,
    bonusAmount: 10000,
    bonus401kPercent: 20, // $2,000 deferral
    ytdBonusWages: 0,
    ytdEmployerSsTaxableWages: 60000,
    ytdEmployerMedicareTaxableWages: 60000,
    isSeparatelyStated: true,
    hasRegularWageWithholdingInCurrentOrPriorYear: true,
  });
  assert.equal(paBonus.bonus401kDeferral, 2000);
  assert.equal(paBonus.flatFederalWithholding, 1760); // 22% of $8,000
  assert.equal(paBonus.flatStateAndLocalWithholding, 307); // 3.07% of full $10,000!

  // Cap check: 50% of $100,000 bonus caps at 2026 IRS 401(k) limit ($24,500)
  const capped = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-07-15',
    stateCode: 'TX',
    filingStatus: 'single',
    regularAnnualSalary: 120000,
    bonusAmount: 100000,
    bonus401kPercent: 50,
    ytdBonusWages: 0,
    ytdEmployerSsTaxableWages: 100000,
    ytdEmployerMedicareTaxableWages: 100000,
    isSeparatelyStated: true,
    hasRegularWageWithholdingInCurrentOrPriorYear: true,
  });
  assert.equal(capped.bonus401kDeferral, 24500);

  // 2027 IRS 401(k) cap ($25,500)
  const capped2027 = calculateBonusWithholding({
    taxYear: 2027,
    payDate: '2027-02-15',
    stateCode: 'TX',
    filingStatus: 'single',
    regularAnnualSalary: 120000,
    bonusAmount: 100000,
    bonus401kPercent: 50,
    ytdBonusWages: 0,
    ytdEmployerSsTaxableWages: 100000,
    ytdEmployerMedicareTaxableWages: 100000,
    isSeparatelyStated: true,
    hasRegularWageWithholdingInCurrentOrPriorYear: true,
  });
  assert.equal(capped2027.bonus401kDeferral, 25500);
});

test('parseRoute preserves search queries and query decoders reset cleanly on empty search for Bonus, Overtime, and Tips pages', () => {
  const bonusRoute = parseRoute('/bonus-tax-calculator/', '?bon=50000&st=NY&k401p=12&y=2027');
  assert.equal(bonusRoute.page, 'bonus');
  assert.equal(bonusRoute.search, '?bon=50000&st=NY&k401p=12&y=2027');

  const parsedBonus = readInitialBonusParams(bonusRoute.search);
  assert.equal(parsedBonus.bonusAmount, 50000);
  assert.equal(parsedBonus.stateCode, 'NY');
  assert.equal(parsedBonus.bonus401kPercent, 12);
  assert.equal(parsedBonus.taxYear, 2027);

  const resetBonus = readInitialBonusParams('');
  assert.equal(resetBonus.bonusAmount, 10000);
  assert.equal(resetBonus.stateCode, 'TX');
  assert.equal(resetBonus.bonus401kPercent, 0);

  const otRoute = parseRoute('/overtime-tax-calculator/', '?amt=24000&st=CO&y=2027');
  assert.equal(otRoute.page, 'overtime');
  assert.equal(otRoute.search, '?amt=24000&st=CO&y=2027');
  assert.equal(readInitialOvertimeParams(otRoute.search).amountEntered, 24000);
  assert.equal(readInitialOvertimeParams(otRoute.search).stateCode, 'CO');
  assert.equal(readInitialOvertimeParams('').amountEntered, 15000);
  assert.equal(readInitialOvertimeParams('').stateCode, 'TX');

  const tipRoute = parseRoute('/tip-tax-calculator/', '?tips=18500&st=FL&se=1');
  assert.equal(tipRoute.page, 'tips');
  assert.equal(tipRoute.search, '?tips=18500&st=FL&se=1');
  assert.equal(readInitialTipParams(tipRoute.search).reportedTips, 18500);
  assert.equal(readInitialTipParams(tipRoute.search).isSelfEmployed, true);
  assert.equal(readInitialTipParams('').reportedTips, 20000);
  assert.equal(readInitialTipParams('').isSelfEmployed, false);
});

test('Regression (Audit 2 #1): public/ directory contains no unused aistudio reference assets or internal spec docs', () => {
  const staleDir = path.resolve(process.cwd(), 'public/assets/aistudio');
  assert.equal(fs.existsSync(staleDir), false, 'public/assets/aistudio should not exist');
});

test('Regression (Audit 2 #2): Tip Tax Calculator applies IRS Schedule SE (15.3% x 92.35% + 0.9% Addl Med) for self-employed Schedule C workers', () => {
  const w2 = calculateTipDeduction({
    taxYear: 2026,
    filingStatus: 'mfj',
    stateCode: 'NV',
    magi: 120000,
    reportedVoluntaryTips: 20000,
    isQualifiedOccupation: true,
    isVoluntaryTipsConfirmed: true,
    isSelfEmployed: false,
    selfEmployedNetBusinessIncome: 0,
  });
  const se = calculateTipDeduction({
    taxYear: 2026,
    filingStatus: 'mfj',
    stateCode: 'NV',
    magi: 120000,
    reportedVoluntaryTips: 20000,
    isQualifiedOccupation: true,
    isVoluntaryTipsConfirmed: true,
    isSelfEmployed: true,
    selfEmployedNetBusinessIncome: 45000,
  });

  assert.equal(w2.payrollTaxType, 'w2_fica');
  assert.equal(w2.ficaTaxOnTips, 1530); // 20000 * 7.65%
  assert.equal(se.payrollTaxType, 'schedule_se');
  // 20000 * 0.9235 = 18470 net SE earnings; 18470 * 0.153 = 2825.91
  assert.equal(se.ficaTaxOnTips, 2825.91);

  // Above SS cap ($184,500) & Additional Medicare ($200,000 Single): SS tapers to 0, 2.9% Med + 0.9% Addl Med remain on 92.35%
  const highSe = calculateTipDeduction({
    taxYear: 2026,
    filingStatus: 'single',
    stateCode: 'NV',
    magi: 300000,
    reportedVoluntaryTips: 20000,
    isQualifiedOccupation: true,
    isVoluntaryTipsConfirmed: true,
    isSelfEmployed: true,
    selfEmployedNetBusinessIncome: 100000,
  });
  // baseNetSE = 280000 * 0.9235 = 258580 (> 184500 SS cap & > 200000 Addl Med threshold)
  // incrementalNetSE = 18470 -> 18470 * (0.029 + 0.009) = 701.86
  assert.equal(highSe.ficaTaxOnTips, round2(20000 * 0.9235 * (0.029 + 0.009)));
});

test('Regression (Audit 2 #3): State pages parse and preserve ?mode=verify and ?mode=reverse without inflating clean URLs', () => {
  const revRoute = parseRoute('/paycheck-calculator/california/', '?mode=reverse');
  assert.equal(revRoute.page, 'state');
  assert.equal(revRoute.initialMode, 'reverse');

  const verRoute = parseRoute('/paycheck-calculator/new-york/', '?mode=verify');
  assert.equal(verRoute.page, 'state');
  assert.equal(verRoute.initialMode, 'verify');

  const decodedModeOnly = decodeWorkbenchQuery('?mode=reverse', 'CA');
  assert.equal(decodedModeOnly.hasParams, false);
  assert.equal(decodedModeOnly.workbenchMode, 'reverse');

  const baseInput = createDefaultPaycheckInput({ stateCode: 'CA', annualSalary: 120000 });
  assert.equal(
    resolveModeSwitchSearch('?mode=reverse', 'stub', baseInput, 'withholding', 'CA'),
    ''
  );
  assert.equal(
    resolveModeSwitchSearch('?mode=reverse', 'verify', baseInput, 'withholding', 'CA'),
    '?mode=verify'
  );
});

test('Regression (Audit 2 #4): Verify Stub suppresses false-positive cross-state warning at $0 variance and tailors copy when workStateCode is already set', () => {
  const njPaInput = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'NJ',
    workStateCode: 'PA',
    annualSalary: 120000,
  });
  const expected = calculatePayrollWithholding(njPaInput);

  // Exact match ($0.00 delta) should NOT show a misleading High-confidence cross-state cause
  const zeroVariance = diagnosePaycheckVariance({
    actualNetPayPeriod: expected.netPayPeriod,
    expectedResult: expected,
    paycheckInput: njPaInput,
    confirmedW4Details: false,
    confirmedPreTaxTypes: false,
    confirmedYtdWages: false,
    includesBonusOrCommission: false,
    isMultiStateOrReciprocity: false,
  });
  assert.equal(zeroVariance.statusLabel, 'Within Rounding Tolerance');
  assert.equal(zeroVariance.ruleCoverage, 'Multi-State Reciprocity / Credit Mode');
  assert.equal(
    zeroVariance.candidateCauses.some((c) => c.id === 'multi_state'),
    false
  );

  // Non-zero variance should show tailored explanation acknowledging active NJ -> PA modeling
  const realVariance = diagnosePaycheckVariance({
    actualNetPayPeriod: expected.netPayPeriod - 125,
    expectedResult: expected,
    paycheckInput: njPaInput,
    confirmedW4Details: true,
    confirmedPreTaxTypes: true,
    confirmedYtdWages: true,
    includesBonusOrCommission: false,
    isMultiStateOrReciprocity: false,
  });
  const csCause = realVariance.candidateCauses.find((c) => c.id === 'multi_state');
  assert.ok(csCause);
  assert.ok(csCause.explanation.includes('NJ residence → PA work state'));
  assert.ok(!csCause.explanation.includes('Set your Work State inside Advanced W-4'));
});

test('Regression (Audit 2 #5): ComparePage cross-state summary exposes workLocalTaxAnnual & label for reciprocity and dual-state credit offers', () => {
  const phillyEval = evaluateTotalCompOffer(
    {
      id: 'nj-philly',
      label: 'Philly Commuter',
      workState: 'PA',
      residenceState: 'NJ',
      isRelocating: false,
      localId: 'NJ_NONE',
      workLocalId: 'PA_PHILA_NONRES',
      annualSalary: 120000,
      annualBonus: 0,
      section125Annual: 0,
      contrib401k: 0,
      contrib457b: 0,
      employerMatchPct: 0,
    },
    2026,
    'single'
  );

  const philly = phillyEval.combinedResult.crossStateSummary;
  assert.ok(philly);
  assert.equal(philly.mode, 'reciprocity');
  assert.equal(philly.reciprocityForm, 'Form REV-419');
  assert.equal(philly.workLocalTaxAnnual, round2(120000 * 0.03425));
  assert.ok(philly.workLocalLabelApplied && philly.workLocalLabelApplied.includes('Philadelphia'));

  const yonkersEval = evaluateTotalCompOffer(
    {
      id: 'nj-yonkers',
      label: 'Yonkers Commuter',
      workState: 'NY',
      residenceState: 'NJ',
      isRelocating: false,
      localId: 'NJ_NONE',
      workLocalId: 'NY_YONKERS_NONRES',
      annualSalary: 120000,
      annualBonus: 0,
      section125Annual: 0,
      contrib401k: 0,
      contrib457b: 0,
      employerMatchPct: 0,
    },
    2026,
    'single'
  );

  const yonkers = yonkersEval.combinedResult.crossStateSummary;
  assert.ok(yonkers);
  assert.equal(yonkers.mode, 'dual_state_credit');
  assert.equal(yonkers.workLocalTaxAnnual, round2(120000 * 0.005));
  assert.ok(yonkers.workLocalLabelApplied && yonkers.workLocalLabelApplied.includes('Yonkers'));
});

test('Regression (Audit 2 #6 & Audit 4 #6): BaseLayout.astro and built dist/index.html include canonical, og:url, og:image, twitter:image, summary_large_image, and real 1200x630 PNG asset', () => {
  const layoutSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/layouts/BaseLayout.astro'),
    'utf8'
  );
  assert.ok(layoutSrc.includes('<link rel="canonical" href={canonicalUrl} />'));
  assert.ok(layoutSrc.includes('property="og:url"'));
  assert.ok(layoutSrc.includes('property="og:image" content={ogImageUrl}'));
  assert.ok(layoutSrc.includes('<meta property="og:image:width" content="1200" />'));
  assert.ok(layoutSrc.includes('<meta property="og:image:height" content="630" />'));
  assert.ok(layoutSrc.includes('<meta name="twitter:card" content="summary_large_image" />'));
  assert.ok(layoutSrc.includes('<meta name="twitter:image" content={ogImageUrl} />'));

  const distIndexPath = path.resolve(process.cwd(), 'dist/index.html');
  if (fs.existsSync(distIndexPath)) {
    const html = fs.readFileSync(distIndexPath, 'utf8');
    assert.ok(html.includes('<link rel="canonical" href="https://uspaycheckstudio.com/">') || html.includes('<link rel="canonical" href="https://uspaycheckstudio.com/" />'));
    assert.ok(html.includes('property="og:url" content="https://uspaycheckstudio.com/"'));
    assert.ok(html.includes('property="og:image" content="https://uspaycheckstudio.com/og-card.png"'));
    assert.ok(html.includes('property="og:image:width" content="1200"'));
    assert.ok(html.includes('property="og:image:height" content="630"'));
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'));
    assert.ok(html.includes('name="twitter:image" content="https://uspaycheckstudio.com/og-card.png"'));
  }

  const ogCardPath = path.resolve(process.cwd(), 'public/og-card.png');
  assert.ok(fs.existsSync(ogCardPath), 'public/og-card.png must exist');
  const buf = fs.readFileSync(ogCardPath);
  // Verify valid PNG magic header + exact 1200x630 IHDR dimensions
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(buf.readUInt32BE(16), 1200);
  assert.equal(buf.readUInt32BE(20), 630);
});

test('Regression (Audit 3 #1): Cross-state guidance accurately handles all 9 zero-income-tax states without bogus filing or credit claims', () => {
  assert.equal(NO_INCOME_TAX_STATES.size, 9);

  // Case A: Work WA (0%) / Live OR (taxing) -> single_taxing_state, no WA filing/credit claim
  const waToOr = evaluateReciprocityRule('WA', 'OR', false);
  assert.equal(waToOr.mode, 'single_taxing_state');
  assert.equal(waToOr.workStateHasNoIncomeTax, true);
  assert.equal(waToOr.residenceStateHasNoIncomeTax, false);
  assert.equal(waToOr.convenienceRuleApplies, false);
  assert.match(waToOr.summary, /do not file a WA non-resident return/i);
  assert.ok(!/claim the Resident Credit/i.test(waToOr.reciprocityNote ?? ''));

  const waOrEngine = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'OR',
      workStateCode: 'WA',
      annualSalary: 120000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  assert.equal(waOrEngine.crossStateSummary?.mode, 'single_taxing_state');
  assert.equal(waOrEngine.crossStateSummary?.workStateHasNoIncomeTax, true);
  assert.equal(waOrEngine.crossStateSummary?.workStateIncomeTaxAnnual, 0);
  assert.equal(waOrEngine.crossStateSummary?.residentTaxCreditAnnual, 0);
  assert.ok(waOrEngine.stateIncomeTaxAnnual > 8000);
  assert.ok(waOrEngine.mandatoryPrograms.some((p) => p.id === 'WA_PFML'));
  const waOrText = formatPaycheckSummaryText({
    result: waOrEngine,
    taxYear: 2026,
    stateName: 'Oregon',
    frequencyLabel: 'Biweekly',
  });
  assert.match(waOrText, /OR Residence Tax Only/);

  // Case B: Work NY (taxing + convenience rule) / Live FL (0%) -> single_taxing_state, convenience rule stays active, no FL credit claim
  const nyToFl = evaluateReciprocityRule('NY', 'FL', false);
  assert.equal(nyToFl.mode, 'single_taxing_state');
  assert.equal(nyToFl.workStateHasNoIncomeTax, false);
  assert.equal(nyToFl.residenceStateHasNoIncomeTax, true);
  assert.equal(nyToFl.convenienceRuleApplies, true);
  assert.match(nyToFl.convenienceNote ?? '', /no FL resident credit/i);
  assert.ok(!/claim a resident credit in FL/i.test(nyToFl.convenienceNote ?? ''));

  // Case C: Both zero-income-tax (Work WA / Live TX) -> no_state_income_tax, WA PFML/Cares situs still charged
  const waToTx = evaluateReciprocityRule('WA', 'TX', false);
  assert.equal(waToTx.mode, 'no_state_income_tax');
  assert.equal(waToTx.workStateHasNoIncomeTax, true);
  assert.equal(waToTx.residenceStateHasNoIncomeTax, true);
  assert.match(waToTx.summary, /Neither WA nor TX levies/i);

  const waTxEngine = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      workStateCode: 'WA',
      annualSalary: 120000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  assert.equal(waTxEngine.crossStateSummary?.mode, 'no_state_income_tax');
  assert.equal(waTxEngine.stateIncomeTaxAnnual, 0);
  assert.ok(waTxEngine.mandatoryPrograms.some((p) => p.id === 'WA_PFML'));

  // Case D: DC reciprocity with zero-tax residence state (Work DC / Live FL)
  const dcToFl = evaluateReciprocityRule('DC', 'FL', false);
  assert.equal(dcToFl.mode, 'reciprocity');
  assert.equal(dcToFl.reciprocityForm, 'Form D-4A');
  assert.equal(dcToFl.residenceStateHasNoIncomeTax, true);
  assert.match(dcToFl.summary, /combined state income tax is \$0/i);

  // Case E: Two taxing states without reciprocity (Work NY / Live NJ) remains dual_state_credit
  const nyToNj = evaluateReciprocityRule('NY', 'NJ', false);
  assert.equal(nyToNj.mode, 'dual_state_credit');
  assert.equal(nyToNj.workStateHasNoIncomeTax, false);
  assert.equal(nyToNj.residenceStateHasNoIncomeTax, false);
});

test('Regression (Audit 3 #2): Maryland exposes MD_NONRESIDENT (2.25%) for cross-state commuters and rejects resident county fallback', () => {
  const mdWorkLocals = getWorkLocalOptionsForState('MD');
  assert.deepEqual(
    mdWorkLocals.map((o) => o.id),
    ['MD_NONE', 'MD_NONRESIDENT']
  );
  assert.ok(!mdWorkLocals.some((o) => o.id === 'MD_DORCHESTER'));

  // Permalink accepts MD_NONRESIDENT and rejects resident-only MD_DORCHESTER
  const validDecoded = decodeWorkbenchQuery('?st=DE&wst=MD&wloc=MD_NONRESIDENT&sal=120000', 'TX');
  assert.equal(validDecoded.patch.workStateCode, 'MD');
  assert.equal(validDecoded.patch.workLocalId, 'MD_NONRESIDENT');

  const invalidDecoded = decodeWorkbenchQuery('?st=DE&wst=MD&wloc=MD_DORCHESTER&sal=120000', 'TX');
  assert.equal(invalidDecoded.patch.workLocalId, undefined);

  // Engine computes MD Special Non-Resident Local Tax (2.25% of MD taxable income) for DE->MD commuter
  const deToMd = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'DE',
      localId: 'DE_NONE',
      workStateCode: 'MD',
      workLocalId: 'MD_NONRESIDENT',
      annualSalary: 120000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  assert.ok(deToMd.crossStateSummary);
  assert.equal(deToMd.crossStateSummary.mode, 'dual_state_credit');
  assert.ok((deToMd.crossStateSummary.workLocalTaxAnnual ?? 0) > 2500);
  assert.equal(deToMd.localTaxAnnual, deToMd.crossStateSummary.workLocalTaxAnnual);
  assert.match(deToMd.localLabelApplied, /MD Special Non-Resident Tax/);

  // Compare engine also supports MD_NONRESIDENT cleanly
  const cmp = evaluateTotalCompOffer(
    {
      id: 'de-md',
      label: 'Baltimore Commuter',
      workState: 'MD',
      residenceState: 'DE',
      isRelocating: false,
      localId: 'DE_NONE',
      workLocalId: 'MD_NONRESIDENT',
      annualSalary: 120000,
      annualBonus: 0,
      section125Annual: 0,
      contrib401k: 0,
      contrib457b: 0,
      employerMatchPct: 0,
    },
    2026,
    'single'
  );
  assert.equal(cmp.combinedResult.crossStateSummary?.workLocalTaxAnnual, deToMd.localTaxAnnual);
});

test('Regression (Audit 3 #3): NC 2026 & 2027 bonus flat supplemental rate stays synchronized with states.ts (flatRate + 0.10%)', () => {
  for (const year of [2026, 2027] as const) {
    const ncFlat = getStateRules('NC', year).flatRate!;
    const expectedSuppRate = Math.round((ncFlat + 0.001) * 10000) / 10000;
    const res = calculateBonusWithholding({
      taxYear: year,
      payDate: `${year}-07-15`,
      stateCode: 'NC',
      filingStatus: 'single',
      regularAnnualSalary: 100000,
      bonusAmount: 10000,
      ytdBonusWages: 0,
      ytdEmployerSsTaxableWages: 60000,
      ytdEmployerMedicareTaxableWages: 60000,
      isSeparatelyStated: true,
      hasRegularWageWithholdingInCurrentOrPriorYear: true,
    });

    assert.equal(res.stateAndLocalWithholding, round2(10000 * ncFlat));
    assert.equal(res.flatStateAndLocalWithholding, round2(10000 * expectedSuppRate));
    // Statutory +0.10% over-withholding always produces a small state refund (+$10), never a bogus tax due!
    assert.equal(res.expectedStateRefundOrDueFromFlat, 10);
    assert.match(
      res.stateSupplementalNote ?? '',
      new RegExp(`${(expectedSuppRate * 100).toFixed(2)}% flat supplemental`)
    );
  }
});

test('Regression (Audit 3 #4): High bonus 401(k)% caps cleanly at post-FICA/tax net-pay floor with exact penny reconciliation', () => {
  // 100% 401(k) on $10,000 bonus in TX, CA (mandatory SDI + 10.23% flat), and PA (401k non-conforming)
  for (const stateCode of ['TX', 'CA', 'PA'] as const) {
    const res = calculateBonusWithholding({
      taxYear: 2026,
      payDate: '2026-07-15',
      stateCode,
      filingStatus: 'single',
      regularAnnualSalary: 100000,
      bonusAmount: 10000,
      bonus401kPercent: 100,
      ytdBonusWages: 0,
      ytdEmployerSsTaxableWages: 60000,
      ytdEmployerMedicareTaxableWages: 60000,
      isSeparatelyStated: true,
      hasRegularWageWithholdingInCurrentOrPriorYear: true,
    });

    assert.equal(res.bonus401kCapReason, 'net_pay_floor');
    assert.ok(res.bonus401kDeferral > 0 && res.bonus401kDeferral < 10000);

    const ficaAndMand = round2(
      res.socialSecurityWithholding +
        res.medicareWithholding +
        res.additionalMedicareWithholding +
        res.mandatoryProgramWithholding
    );
    const flatReconstructedNet = round2(
      10000 - res.bonus401kDeferral - res.flatFederalWithholding - res.flatStateAndLocalWithholding - ficaAndMand
    );
    const aggReconstructedNet = round2(
      10000 - res.bonus401kDeferral - res.aggregateFederalWithholding - res.stateAndLocalWithholding - ficaAndMand
    );

    assert.ok(flatReconstructedNet >= 0, `${stateCode} flat net went negative: ${flatReconstructedNet}`);
    assert.ok(aggReconstructedNet >= 0, `${stateCode} agg net went negative: ${aggReconstructedNet}`);
    assert.equal(flatReconstructedNet, res.netBonusFlat, `${stateCode} flat table does not reconcile`);
    assert.equal(aggReconstructedNet, res.netBonusAggregate, `${stateCode} agg table does not reconcile`);
  }

  // Large $200,000 bonus at 20% ($40,000 requested) still triggers IRS annual cap ($24,500) rather than net_pay_floor
  const irsCapRes = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-07-15',
    stateCode: 'TX',
    filingStatus: 'single',
    regularAnnualSalary: 150000,
    bonusAmount: 200000,
    bonus401kPercent: 20,
    ytdBonusWages: 0,
    ytdEmployerSsTaxableWages: 100000,
    ytdEmployerMedicareTaxableWages: 100000,
    isSeparatelyStated: true,
    hasRegularWageWithholdingInCurrentOrPriorYear: true,
  });
  assert.equal(irsCapRes.bonus401kDeferral, 24500);
  assert.equal(irsCapRes.bonus401kCapReason, 'irs_limit');
});

test('Regression (Audit 3 #5): Cross-state UI labels reflect both work and residence states in Paycheck and Compare Conformity cards', () => {
  const workbenchSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/PaycheckWorkbench.tsx'),
    'utf8'
  );
  const compareSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/views/ComparePage.tsx'),
    'utf8'
  );
  assert.ok(
    workbenchSrc.includes(
      '${displayedResult.crossStateSummary.workStateCode}→${displayedResult.crossStateSummary.residenceStateCode}'
    )
  );
  assert.ok(
    compareSrc.includes(
      '${combinedResult.crossStateSummary.workStateCode} → ${combinedResult.crossStateSummary.residenceStateCode} Conformity Note'
    )
  );
});

test('Regression (Audit 4 #1): Pay Stub jurisdiction badge and CSV state tax label handle all 4 cross-state modes accurately', () => {
  const cases = [
    {
      name: 'no_state_income_tax (TX -> FL)',
      input: { stateCode: 'FL' as const, workStateCode: 'TX' as const },
      resName: 'Florida',
      expectedBadge: 'TX→FL · No State Income Tax',
      expectedCsv: 'State Income Tax (TX & FL — No Income Tax)',
    },
    {
      name: 'single_taxing_state work-free (WA -> OR)',
      input: { stateCode: 'OR' as const, workStateCode: 'WA' as const },
      resName: 'Oregon',
      expectedBadge: 'WA→OR · OR Residence Tax',
      expectedCsv: 'Oregon State Income Tax (WA No Income Tax)',
    },
    {
      name: 'single_taxing_state residence-free (CA -> TX)',
      input: { stateCode: 'TX' as const, workStateCode: 'CA' as const },
      resName: 'Texas',
      expectedBadge: 'CA→TX · CA Non-Res Tax',
      expectedCsv: 'CA Non-Resident State Tax (TX No Income Tax)',
    },
    {
      name: 'reciprocity (DC -> VA)',
      input: { stateCode: 'VA' as const, workStateCode: 'DC' as const },
      resName: 'Virginia',
      expectedBadge: 'DC→VA · Form D-4A',
      expectedCsv: 'Virginia State Tax (DC Exempt · Form D-4A)',
    },
    {
      name: 'dual_state_credit (NY -> NJ)',
      input: { stateCode: 'NJ' as const, workStateCode: 'NY' as const },
      resName: 'New Jersey',
      expectedBadge: 'NY→NJ · Dual-State Credit',
      expectedCsv: 'Combined State Tax (NY Work + NJ Credit)',
    },
  ];

  for (const tc of cases) {
    const res = calculateAnnualTaxLiability(
      createDefaultPaycheckInput({
        taxYear: 2026,
        ...tc.input,
        annualSalary: 120000,
      })
    );
    assert.ok(res.crossStateSummary, `${tc.name}: expected crossStateSummary`);
    assert.equal(
      formatCrossStateJurisdictionBadge(res.crossStateSummary),
      tc.expectedBadge,
      `${tc.name}: jurisdiction badge mismatch`
    );
    assert.equal(
      formatCrossStateCsvStateTaxLabel(res.crossStateSummary, tc.resName),
      tc.expectedCsv,
      `${tc.name}: CSV state tax label mismatch`
    );
  }
});

test('Regression (Audit 4 #2): HomePage state-tier SlidingSwitch provides mobile-safe shortLabel to prevent 390px clipping', () => {
  const switchSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/SlidingSwitch.tsx'), 'utf8');
  const homeSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/views/StateDirectoryIsland.tsx'), 'utf8');
  assert.ok(switchSrc.includes('shortLabel?: string'));
  assert.ok(switchSrc.includes('sm:hidden'));
  assert.ok(homeSrc.includes('shortLabel: `Prog. (${tierC.length})`'));
});

test('Regression (Audit 4 #3): Shared matchesStateDirectoryQuery indexes cities, programs, and forms identically across Layout and HomePage', () => {
  const states = getAllStates(2026);
  const findCodes = (q: string) =>
    states.filter((s) => matchesStateDirectoryQuery(s, q, 2026)).map((s) => s.code);

  assert.ok(findCodes('NYC').includes('NY'), 'NYC should match NY');
  assert.ok(findCodes('Philadelphia').includes('PA'), 'Philadelphia should match PA');
  assert.ok(findCodes('CASDI').includes('CA'), 'CASDI should match CA');
  assert.ok(findCodes('DE 4').includes('CA'), 'DE 4 should match CA');
  assert.ok(findCodes('WA Cares').includes('WA'), 'WA Cares should match WA');
  assert.ok(findCodes('TX').includes('TX'), 'TX should match TX');

  // Verify both headerInteractions.ts and StateDirectoryIsland.tsx consume matchesStateDirectoryQuery (no dead searchIndex)
  const layoutSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/headerInteractions.ts'), 'utf8');
  const homeSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/views/StateDirectoryIsland.tsx'), 'utf8');
  assert.ok(layoutSrc.includes('matchesStateDirectoryQuery'));
  assert.ok(homeSrc.includes('matchesStateDirectoryQuery'));
});

test('Regression (Audit 4 #4): BonusTaxPage IRS Pub 15 precondition checklist renders strictly in 1 -> 2 -> 3 order', () => {
  const bonusSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/views/BonusTaxPage.tsx'), 'utf8');
  const idx1 = bonusSrc.indexOf('1. Separately Stated');
  const idx2 = bonusSrc.indexOf('2. Prior/Current Regular Wage Withholding');
  const idx3 = bonusSrc.indexOf('3. YTD Supplemental ($)');
  assert.ok(idx1 > 0, 'Missing step 1');
  assert.ok(idx2 > idx1, 'Step 2 must appear after Step 1');
  assert.ok(idx3 > idx2, 'Step 3 must appear after Step 2');
});

test('Regression (Audit 4 #5): Schedule C self-employed Tips cannot silently carry into W-2 FICA paycheck workbench', () => {
  const seResult = calculateTipDeduction({
    taxYear: 2026,
    filingStatus: 'single',
    stateCode: 'FL',
    magi: 72000,
    reportedVoluntaryTips: 18000,
    isQualifiedOccupation: true,
    isVoluntaryTipsConfirmed: true,
    isSelfEmployed: true,
    selfEmployedNetBusinessIncome: 14000,
  });
  assert.equal(seResult.eligible, true);
  assert.equal(seResult.payrollTaxType, 'schedule_se');
  assert.equal(seResult.allowableFederalDeduction, 14000);
  assert.equal(canCarryTipsToW2Workbench(seResult), false);

  const w2Result = calculateTipDeduction({
    taxYear: 2026,
    filingStatus: 'single',
    stateCode: 'NV',
    magi: 58000,
    reportedVoluntaryTips: 18000,
    isQualifiedOccupation: true,
    isVoluntaryTipsConfirmed: true,
    isSelfEmployed: false,
    selfEmployedNetBusinessIncome: 0,
  });
  assert.equal(w2Result.eligible, true);
  assert.equal(w2Result.payrollTaxType, 'w2_fica');
  assert.equal(canCarryTipsToW2Workbench(w2Result), true);
});

test('Regression (Audit 5 #1): getLocalOptionById normalizes case and NYC contractor/net-to-gross presets use canonical uppercase IDs', () => {
  assert.equal(getLocalOptionById('ny_nyc', 'NY').id, 'NY_NYC');
  assert.equal(getLocalOptionById('pa_phila_res', 'PA').id, 'PA_PHILA_RES');

  const nycComparison = calculateContractorVsW2({
    taxYear: 2026,
    stateCode: 'NY',
    localId: 'NY_NYC',
    filingStatus: 'single',
    w2Salary: 115000,
    w2HealthPremiumAnnual: 2800,
    w2Retirement401kAnnual: 10000,
    w2EmployerMatchPct: 4,
    gross1099Annual: 145000,
    businessExpensesAnnual: 7200,
    seHealthInsuranceAnnual: 9600,
    solo401kAnnual: 15000,
    includeQbiDeduction: true,
    isSstb: false,
    billableHoursPerYear: 1800,
  });
  assert.ok(nycComparison.w2.localTax > 3000, `Expected W-2 NYC local tax > $3,000, got ${nycComparison.w2.localTax}`);
  assert.ok(nycComparison.contractor.localTax > 3000, `Expected 1099 NYC local tax > $3,000, got ${nycComparison.contractor.localTax}`);

  const contractorSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/views/ContractorPage.tsx'), 'utf8');
  const intentSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/views/IntentLandingPages.tsx'), 'utf8');
  assert.ok(!contractorSrc.includes("'ny_nyc'") && !contractorSrc.includes("'tx_none'"), 'ContractorPage must use uppercase localIds');
  assert.ok(!intentSrc.includes("'ny_nyc'") && !intentSrc.includes("'tx_none'"), 'IntentLandingPages must use uppercase localIds');
});

test('Regression (Audit 5 #2 & #3): HourlyPaycheckPage uses passive onActiveStateChange and IntentLandingPages guards reference tables', () => {
  const wbSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/PaycheckWorkbench.tsx'), 'utf8');
  const intentSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/views/IntentLandingPages.tsx'), 'utf8');
  assert.ok(wbSrc.includes('onActiveStateChange?: (stateCode: StateCode) => void;'));
  assert.ok(intentSrc.includes('onActiveStateChange={setActiveState}'));
  assert.ok(!intentSrc.includes('onStateChange={(code) => setActiveState(code)}'));
  assert.ok(intentSrc.includes('useRuleManifestScope('), 'HourlyPaycheckPage ladder must use useRuleManifestScope');
  assert.ok(intentSrc.includes('useRuleManifestScopes('), 'NetToGrossPage matrix must use useRuleManifestScopes');
  assert.ok(intentSrc.includes('<RuleUnavailablePanel'), 'IntentLandingPages must render RuleUnavailablePanel when blocked');
});

test('Regression (Audit 5 #4 & #5): Layout Quick Search preserves ?loc= localId and ContractorPage keeps Billable Hours visible alongside Local Tax', () => {
  const layoutSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/headerInteractions.ts'), 'utf8');
  const contractorSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/views/ContractorPage.tsx'), 'utf8');
  assert.ok(layoutSrc.includes('resolveSearchEntryHref'));
  assert.ok(layoutSrc.includes('loc=${encodeURIComponent(entry.localId)}'));
  assert.ok(contractorSrc.includes('id="c1099-billable-hours"'));
  assert.ok(contractorSrc.includes('lg:grid-cols-4'));
});

test('Major US city shortcuts map to valid localIds with zero duplicate canonical routes', () => {
  assert.equal(CITY_LANDING_PAGES.length, 12);
  const stateSlugs = new Set(getAllStates(2026).map((s) => s.slug));
  const canonicalSet = new Set(ALL_CANONICAL_PATHS);

  for (const city of CITY_LANDING_PAGES) {
    assert.ok(!stateSlugs.has(city.slug), `City slug "${city.slug}" collides with a state slug`);
    assert.ok(
      !canonicalSet.has(`/paycheck-calculator/${city.slug}/`),
      `City slug "${city.slug}" must not appear as a separate cloned canonical route`
    );
    const locals = getLocalOptionsForState(city.stateCode);
    assert.ok(
      locals.some((opt) => opt.id === city.localId && opt.type !== 'none'),
      `City ${city.slug} localId "${city.localId}" must exist as a taxing option in ${city.stateCode}`
    );
    const parentState = getAllStates(2026).find((s) => s.code === city.stateCode)!;
    const parsed = parseRoute(`/paycheck-calculator/${city.slug}/`);
    assert.equal(parsed.page, 'state');
    if (parsed.page === 'state') {
      assert.equal(parsed.stateCode, city.stateCode);
      assert.equal(parsed.slug, parentState.slug);
      assert.equal(new URLSearchParams(parsed.search).get('loc'), city.localId);
    }
    assert.equal(getCityPageBySlug(city.slug)?.localId, city.localId);
  }
});

test('OBBBA MAGI phase-out uses IRC § 224/225 Math.ceil ($100 per $1,000 or fraction thereof)', () => {
  // $150,000 -> $0 reduction; $150,001 -> $100; $150,500 -> $100; $151,000 -> $100; $151,001 -> $200
  const expected: Array<[number, number]> = [
    [150000, 0],
    [150001, 100],
    [150500, 100],
    [151000, 100],
    [151001, 200],
  ];
  for (const [magi, red] of expected) {
    const ot = calculateOvertimeDeduction({
      taxYear: 2026,
      filingStatus: 'single',
      stateCode: 'TX',
      magi,
      inputMode: 'box12_tt',
      amountEntered: 10000,
      isFlsaSection7Eligible: true,
    });
    assert.equal(ot.phaseoutReductionAmount, red, `OT reduction mismatch at MAGI $${magi}`);

    const tip = calculateTipDeduction({
      taxYear: 2026,
      filingStatus: 'single',
      stateCode: 'TX',
      magi,
      reportedVoluntaryTips: 10000,
      isQualifiedOccupation: true,
      isVoluntaryTipsConfirmed: true,
      isSelfEmployed: false,
      selfEmployedNetBusinessIncome: 0,
    });
    assert.equal(tip.phaseoutReductionAmount, red, `Tip reduction mismatch at MAGI $${magi}`);

    const eng = computeAllowableObbbaDeductions('single', magi, 10000, 0);
    assert.equal(eng.allowableOvertime, 10000 - red, `Engine reduction mismatch at MAGI $${magi}`);
  }
});

test('1099 Contractor enforces § 199A W-2/UBIA limit above threshold and PA conformity/LST exemption', () => {
  // Solo non-SSTB with $0 W-2 wages above $276,750 Single taxable income gets $0 QBI
  const soloHigh = calculateContractorVsW2({
    taxYear: 2026,
    stateCode: 'TX',
    filingStatus: 'single',
    w2Salary: 250000,
    w2HealthPremiumAnnual: 0,
    w2Retirement401kAnnual: 0,
    w2EmployerMatchPct: 0,
    gross1099Annual: 320000,
    businessExpensesAnnual: 0,
    seHealthInsuranceAnnual: 0,
    solo401kAnnual: 0,
    includeQbiDeduction: true,
    isSstb: false,
    w2WagesPaidAnnual: 0,
    ubiaPropertyAnnual: 0,
    billableHoursPerYear: 1840,
  });
  assert.equal(soloHigh.contractor.qbiDeduction, 0);
  assert.equal(soloHigh.contractor.qbiPhaseOutApplied, true);

  // Same non-SSTB with sufficient W-2 wages retains QBI
  const employerHigh = calculateContractorVsW2({
    taxYear: 2026,
    stateCode: 'TX',
    filingStatus: 'single',
    w2Salary: 250000,
    w2HealthPremiumAnnual: 0,
    w2Retirement401kAnnual: 0,
    w2EmployerMatchPct: 0,
    gross1099Annual: 320000,
    businessExpensesAnnual: 0,
    seHealthInsuranceAnnual: 0,
    solo401kAnnual: 0,
    includeQbiDeduction: true,
    isSstb: false,
    w2WagesPaidAnnual: 200000,
    ubiaPropertyAnnual: 0,
    billableHoursPerYear: 1840,
  });
  assert.ok(employerHigh.contractor.qbiDeduction > 50000);

  // PA contractor taxes net profit (3.07%) without Solo 401(k) deduction; $10K profit exempt from $52 LST
  const paLow = calculateContractorVsW2({
    taxYear: 2026,
    stateCode: 'PA',
    localId: 'PA_EIT_LST',
    filingStatus: 'single',
    w2Salary: 10000,
    w2HealthPremiumAnnual: 0,
    w2Retirement401kAnnual: 0,
    w2EmployerMatchPct: 0,
    gross1099Annual: 10000,
    businessExpensesAnnual: 0,
    seHealthInsuranceAnnual: 0,
    solo401kAnnual: 2000,
    includeQbiDeduction: false,
    isSstb: false,
    billableHoursPerYear: 1000,
  });
  assert.equal(paLow.contractor.stateIncomeTax, round2(10000 * 0.0307));
  assert.equal(paLow.contractor.localTax, round2(10000 * 0.01)); // PA 1% EIT, $0 LST under $12,000
});

test('High-income Check #1 (YTD=$0) with singleCheckFicaMode yields exact 6.2% SS and $0 Additional Medicare', () => {
  const input = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'TX',
    filingStatus: 'single',
    payFrequency: 'biweekly',
    annualSalary: 260000, // $10,000/check > $184,500 cap annualized
    section125Annual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    ytd: {
      singleCheckFicaMode: true,
      remainingPayPeriods: 26,
      ytdEmployerSsTaxableWages: 0,
      ytdEmployerMedicareTaxableWages: 0,
      ytdEmployerSsWithheld: 0,
      ytdEmployerMedicareWithheld: 0,
      ytdAllEmployersGrossTaxableIncome: 0,
      ytdFedWithheld: 0,
      ytdStateWithheld: 0,
      ytdBonusWages: 0,
    },
  });
  const res = calculatePayrollWithholding(input);
  assert.equal(res.socialSecurityPeriod, 620); // $10,000 * 6.2% (NOT annualized $439.96)
  assert.equal(res.additionalMedicarePeriod, 0); // YTD $0 < $200,000
  const diag = diagnosePaycheckVariance({
    actualNetPayPeriod: res.netPayPeriod,
    expectedResult: res,
    paycheckInput: input,
    confirmedW4Details: true,
    confirmedPreTaxTypes: true,
    confirmedYtdWages: true,
    includesBonusOrCommission: false,
    isMultiStateOrReciprocity: false,
  });
  assert.equal(diag.statusLabel, 'Within Rounding Tolerance');
});

test('P3 Enhancement #1: SECURE 2.0 § 603 Mandatory Roth Catch-Up splits base pre-tax and after-tax catch-up across both engines, schedule, summary, and permalink', () => {
  const base2027 = createDefaultPaycheckInput({
    taxYear: 2027,
    payDate: '2027-02-15',
    stateCode: 'TX',
    filingStatus: 'single',
    payFrequency: 'biweekly',
    annualSalary: 180000,
    section125Annual: 0,
    retirement401k403b: {
      annualContribution: 37250, // $25,500 base + $11,750 super catch-up (Age 60-63)
      ytdAmount: 0,
      ageBracket: 'age60to63',
      mandatoryRothCatchup: false,
    },
    postTaxDeductionsAnnual: 0,
  });

  const roth2027 = {
    ...base2027,
    retirement401k403b: {
      ...base2027.retirement401k403b,
      mandatoryRothCatchup: true,
    },
  };

  for (const run of [calculatePayrollWithholding, calculateAnnualTaxLiability]) {
    const preTaxRes = run(base2027);
    const rothRes = run(roth2027);

    assert.equal(preTaxRes.preTax401kAnnual, 37250);
    assert.equal(preTaxRes.mandatoryRothCatchupAnnual, undefined);
    assert.equal(preTaxRes.postTaxAnnual, 0);

    assert.equal(rothRes.preTax401kAnnual, 25500);
    assert.equal(rothRes.mandatoryRothCatchupAnnual, 11750);
    assert.equal(rothRes.mandatoryRothCatchupPeriod, round2(11750 / 26));
    assert.equal(rothRes.postTaxAnnual, 11750);
    assert.ok(
      rothRes.federalIncomeTaxAnnual > preTaxRes.federalIncomeTaxAnnual + 2500,
      'Mandatory Roth catch-up must increase federal income tax because catch-up is after-tax'
    );
    assert.ok(
      rothRes.retirementLimitWarnings.some((w) => /SECURE 2\.0 § 603 active/i.test(w)),
      'Expected SECURE 2.0 active note in retirementLimitWarnings'
    );

    // Exact accounting identity preserved
    const reconstructedAnnual = round2(
      rothRes.grossAnnual -
        rothRes.preTaxSection125Annual -
        rothRes.preTaxHsaAnnual -
        rothRes.preTax401kAnnual -
        rothRes.preTax457bAnnual -
        rothRes.totalTaxesAnnual -
        rothRes.postTaxAnnual
    );
    assert.equal(reconstructedAnnual, rothRes.netPayAnnual);
  }

  // Coexistence with additional user post-tax deductions (e.g. $2,600/yr)
  const rothWithOtherPostTax = calculatePayrollWithholding({
    ...roth2027,
    postTaxDeductionsAnnual: 2600,
  });
  assert.equal(rothWithOtherPostTax.mandatoryRothCatchupAnnual, 11750);
  assert.equal(rothWithOtherPostTax.postTaxAnnual, 14350);
  const summaryText = formatPaycheckSummaryText({
    result: rothWithOtherPostTax,
    taxYear: 2027,
    stateName: 'Texas',
    frequencyLabel: 'Biweekly',
  });
  assert.match(summaryText, /Mandatory Roth Catch-Up \$11,750\.00 \+ Other \$2,600\.00/);

  // 26-period schedule preserves exact annual total
  const schedule = generateAnnualPaySchedule(roth2027);
  assert.equal(schedule.periods.length, 26);
  assert.ok(schedule.totals.postTax >= 11749.5 && schedule.totals.postTax <= 11750.5);

  // Permalink round-trips rothc=1 and sets hasAdvancedParams
  const q = encodeWorkbenchQuery(roth2027, 'withholding', 'stub');
  assert.match(q, /(?:^|[?&])rothc=1(?:&|$)/);
  const decoded = decodeWorkbenchQuery(q, 'TX');
  assert.equal(decoded.ageBracket, 'age60to63');
  assert.equal(decoded.mandatoryRothCatchup, true);
  assert.equal(decoded.hasAdvancedParams, true);

  // 2026 Age 50-59 limit ($24,500 base + $8,000 catch-up = $32,500)
  const roth2026 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      payDate: '2026-07-15',
      stateCode: 'CA',
      annualSalary: 165000,
      section125Annual: 0,
      retirement401k403b: {
        annualContribution: 32500,
        ytdAmount: 0,
        ageBracket: 'age50to59',
        mandatoryRothCatchup: true,
      },
      postTaxDeductionsAnnual: 0,
    })
  );
  assert.equal(roth2026.preTax401kAnnual, 24500);
  assert.equal(roth2026.mandatoryRothCatchupAnnual, 8000);
  assert.equal(roth2026.postTaxAnnual, 8000);
});

test('P3 Enhancement #2: Pay Stub Verifier optional line-item stub reconciliation pinpoints Federal, State/Local, and FICA deltas with neutral framing', () => {
  const input = createDefaultPaycheckInput({
    taxYear: 2027,
    payDate: '2027-02-15',
    stateCode: 'CA',
    filingStatus: 'single',
    payFrequency: 'biweekly',
    annualSalary: 120000,
    ytd: {
      singleCheckFicaMode: true,
      remainingPayPeriods: 26,
      ytdEmployerSsTaxableWages: 0,
      ytdEmployerMedicareTaxableWages: 0,
      ytdEmployerSsWithheld: 0,
      ytdEmployerMedicareWithheld: 0,
      ytdAllEmployersGrossTaxableIncome: 0,
      ytdFedWithheld: 0,
      ytdStateWithheld: 0,
      ytdBonusWages: 0,
    },
  });
  const expected = calculatePayrollWithholding(input);
  const expectedStateLocal = round2(
    expected.stateIncomeTaxPeriod + expected.localTaxPeriod + expected.mandatoryProgramsPeriod
  );
  const expectedFica = round2(
    expected.socialSecurityPeriod + expected.medicarePeriod + expected.additionalMedicarePeriod
  );

  // Case A: All 3 lines match within rounding tolerance
  const exactDiag = diagnosePaycheckVariance({
    actualNetPayPeriod: expected.netPayPeriod,
    expectedResult: expected,
    paycheckInput: input,
    actualFederalTaxPeriod: expected.federalIncomeTaxPeriod,
    actualStateLocalTaxPeriod: expectedStateLocal,
    actualFicaTaxPeriod: expectedFica,
    confirmedW4Details: true,
    confirmedPreTaxTypes: true,
    confirmedYtdWages: true,
    includesBonusOrCommission: false,
    isMultiStateOrReciprocity: false,
  });
  assert.equal(exactDiag.statusLabel, 'Within Rounding Tolerance');
  assert.equal(exactDiag.itemizedVariances.length, 3);
  assert.ok(exactDiag.itemizedVariances.every((v) => v.status === 'match'));

  // Case B: Federal tax withheld is +$150.00 higher (net pay $150.00 lower)
  const fedOverDiag = diagnosePaycheckVariance({
    actualNetPayPeriod: round2(expected.netPayPeriod - 150),
    expectedResult: expected,
    paycheckInput: input,
    actualFederalTaxPeriod: round2(expected.federalIncomeTaxPeriod + 150),
    confirmedW4Details: false,
    confirmedPreTaxTypes: false,
    confirmedYtdWages: false,
    includesBonusOrCommission: false,
    isMultiStateOrReciprocity: false,
  });
  assert.equal(fedOverDiag.statusLabel, 'Variance Pending Verification');
  assert.doesNotMatch(fedOverDiag.summaryStatement, /employer error/i);
  assert.equal(fedOverDiag.itemizedVariances.length, 1);
  assert.equal(fedOverDiag.itemizedVariances[0].id, 'federal');
  assert.equal(fedOverDiag.itemizedVariances[0].delta, 150);
  assert.equal(fedOverDiag.itemizedVariances[0].status, 'higher_withheld');
  assert.equal(fedOverDiag.candidateCauses[0].id, 'line_federal');
  assert.equal(fedOverDiag.candidateCauses[0].confidence, 'High');

  // Case C: Offsetting tax variances (+$100 Federal, -$100 State/Local) -> Net matches, but itemized lines flag neutral pending verification
  const offsetDiag = diagnosePaycheckVariance({
    actualNetPayPeriod: expected.netPayPeriod,
    expectedResult: expected,
    paycheckInput: input,
    actualFederalTaxPeriod: round2(expected.federalIncomeTaxPeriod + 100),
    actualStateLocalTaxPeriod: round2(Math.max(0, expectedStateLocal - 100)),
    confirmedW4Details: true,
    confirmedPreTaxTypes: true,
    confirmedYtdWages: true,
    includesBonusOrCommission: false,
    isMultiStateOrReciprocity: false,
  });
  assert.equal(offsetDiag.statusLabel, 'Variance Pending Verification');
  assert.match(offsetDiag.summaryStatement, /within rounding tolerance.*itemized tax lines differ/i);
  assert.ok(offsetDiag.candidateCauses.some((c) => c.id === 'line_federal' && c.confidence === 'High'));
  assert.ok(offsetDiag.candidateCauses.some((c) => c.id === 'line_state_local' && c.confidence === 'High'));
});

test('P3 Enhancement #3: Secondary city tax URLs in locals.ts exclude all 5 retired/broken endpoints', () => {
  const localsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/lib/tax/locals.ts'),
    'utf-8'
  );
  const bannedFragments = [
    'columbus.gov/Services/Taxes-Payments/Income-Tax',
    'wilmingtonde.gov/residents/city-taxes',
    'ccatax.ci.cleveland.oh.us',
    'metrorevenue.org',
    "'https://www.in.gov/dor/'",
  ];
  for (const frag of bannedFragments) {
    assert.equal(
      localsSrc.includes(frag),
      false,
      `locals.ts should not contain retired/dead URL fragment: ${frag}`
    );
  }
});

test('Regression: calculateRaiseImpact tracks Mandatory Roth Catch-Up, post-tax, and HSA deltas with exact identity', () => {
  // 2027 TX Single $165K -> +10% ($181.5K), 15% 401(k), Age 50-59, Mandatory Roth Catch-Up
  const base = createDefaultPaycheckInput({
    taxYear: 2027,
    payDate: '2027-02-15',
    stateCode: 'TX',
    filingStatus: 'single',
    payFrequency: 'biweekly',
    annualSalary: 165000,
    section125Annual: 0,
    hsaAnnual: 0,
    retirement401k403b: {
      annualContribution: 24750,
      ytdAmount: 0,
      ageBracket: 'age50to59',
      mandatoryRothCatchup: true,
    },
    postTaxDeductionsAnnual: 0,
  });

  const impact = calculateRaiseImpact({
    baseInput: base,
    raiseMode: 'percent',
    raiseValue: 10,
    engineMode: 'withholding',
    k401Percent: 15,
  });

  assert.equal(impact.grossDeltaAnnual, 16500);
  assert.equal(impact.preTaxDeltaAnnual, 750);
  assert.equal(impact.mandatoryRothCatchupDeltaAnnual, 1725);
  assert.equal(impact.postTaxDeltaAnnual, 1725);
  assert.equal(
    round2(
      impact.netDeltaAnnual +
        impact.federalDeltaAnnual +
        impact.ficaDeltaAnnual +
        impact.stateLocalDeltaAnnual +
        impact.preTaxDeltaAnnual +
        impact.postTaxDeltaAnnual
    ),
    impact.grossDeltaAnnual
  );

  // Low gross where HSA was clipped before the raise -> HSA delta is included in preTaxDeltaAnnual
  const lowBase = createDefaultPaycheckInput({
    taxYear: 2027,
    payDate: '2027-02-15',
    stateCode: 'TX',
    filingStatus: 'single',
    payFrequency: 'biweekly',
    annualSalary: 2000,
    section125Annual: 0,
    hsaAnnual: 4500,
    hsaCoverage: 'self',
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    postTaxDeductionsAnnual: 0,
  });
  const lowImpact = calculateRaiseImpact({
    baseInput: lowBase,
    raiseMode: 'dollar',
    raiseValue: 3000,
    engineMode: 'annual',
  });
  assert.equal(lowImpact.preTaxDeltaAnnual, 2500);
});

test('Regression: ContractorPage share link round-trips Section 199A w2w and ubia and omits zero values', () => {
  const queryWith = encodeContractorQuery({
    taxYear: 2027,
    stateCode: 'TX',
    localId: 'TX_NONE',
    filingStatus: 'single',
    w2Salary: 250000,
    w2HealthPremiumAnnual: 0,
    w2Retirement401kAnnual: 0,
    w2EmployerMatchPct: 0,
    gross1099Annual: 320000,
    businessExpensesAnnual: 0,
    seHealthInsuranceAnnual: 0,
    solo401kAnnual: 0,
    includeQbiDeduction: true,
    isSstb: false,
    w2WagesPaidAnnual: 200000,
    ubiaPropertyAnnual: 150000,
    billableHoursPerYear: 1840,
  });
  assert.match(queryWith, /w2w=200000/);
  assert.match(queryWith, /ubia=150000/);

  const restored = readInitialContractorParams(queryWith);
  assert.equal(restored.w2WagesPaidAnnual, 200000);
  assert.equal(restored.ubiaPropertyAnnual, 150000);

  const queryZero = encodeContractorQuery({
    ...restored,
    w2WagesPaidAnnual: 0,
    ubiaPropertyAnnual: 0,
  });
  assert.ok(!queryZero.includes('w2w='));
  assert.ok(!queryZero.includes('ubia='));
});

test('Regression: low-salary over-deferral reserves room for mandatory FICA and statutory taxes with exact ledger identity', () => {
  const states: Array<{ code: 'TX' | 'AK' | 'CA' | 'PA' | 'IL'; localId?: string }> = [
    { code: 'TX', localId: 'TX_NONE' },
    { code: 'AK', localId: 'AK_NONE' },
    { code: 'CA', localId: 'CA_NONE' },
    { code: 'PA', localId: 'PA_PHILA_RES' },
    { code: 'IL', localId: 'IL_NONE' },
  ];

  for (const st of states) {
    const input = createDefaultPaycheckInput({
      taxYear: 2027,
      payDate: '2027-02-15',
      stateCode: st.code,
      localId: st.localId,
      filingStatus: 'single',
      payFrequency: 'biweekly',
      annualSalary: 15000,
      section125Annual: 2600,
      hsaAnnual: 4400,
      hsaCoverage: 'self',
      retirement401k403b: { annualContribution: 10000, ytdAmount: 0 },
      postTaxDeductionsAnnual: 0,
    });
    for (const run of [calculatePayrollWithholding, calculateAnnualTaxLiability]) {
      const r = run(input);
      assert.ok(r.netPayAnnual >= 0, `${st.code} ${r.engine} netPayAnnual must be >= 0`);
      assert.ok(r.netPayPeriod >= 0, `${st.code} ${r.engine} netPayPeriod must be >= 0`);
      const recon = round2(
        r.grossAnnual -
          r.preTaxSection125Annual -
          r.preTaxHsaAnnual -
          r.preTax401kAnnual -
          r.preTax457bAnnual -
          r.totalTaxesAnnual -
          r.postTaxAnnual
      );
      assert.ok(
        Math.abs(recon - r.netPayAnnual) <= 0.02,
        `${st.code} ${r.engine} identity drift: ${recon} vs ${r.netPayAnnual}`
      );
      assert.ok(
        r.retirementLimitWarnings.some((w) => /mandatory FICA and statutory payroll taxes/i.test(w)),
        `${st.code} ${r.engine} missing statutory tax floor reduction warning`
      );
    }
  }
});

test('Regression: extreme 99%-of-gross Section 125 caps pre-tax benefits to preserve mandatory statutory taxes & exact ledger identity', () => {
  const states: Array<{ code: 'CA' | 'WA' | 'PA'; localId?: string }> = [
    { code: 'CA', localId: 'CA_NONE' },
    { code: 'WA', localId: 'WA_NONE' },
    { code: 'PA', localId: 'PA_PHILA_RES' },
  ];

  for (const st of states) {
    const input = createDefaultPaycheckInput({
      taxYear: 2027,
      payDate: '2027-02-15',
      stateCode: st.code,
      localId: st.localId,
      filingStatus: 'single',
      payFrequency: 'biweekly',
      annualSalary: 15000,
      section125Annual: 14800,
      hsaAnnual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      postTaxDeductionsAnnual: 0,
    });
    for (const run of [calculatePayrollWithholding, calculateAnnualTaxLiability]) {
      const r = run(input);
      assert.ok(r.preTaxSection125Annual < 14800, `${st.code} ${r.engine} should cap Sec. 125`);
      assert.ok(r.netPayAnnual >= 0);
      const recon = round2(
        r.grossAnnual -
          r.preTaxSection125Annual -
          r.preTaxHsaAnnual -
          r.preTax401kAnnual -
          r.preTax457bAnnual -
          r.totalTaxesAnnual -
          r.postTaxAnnual
      );
      assert.ok(
        Math.abs(recon - r.netPayAnnual) <= 0.02,
        `${st.code} ${r.engine} identity drift: ${recon} vs ${r.netPayAnnual}`
      );
      assert.ok(
        r.retirementLimitWarnings.some((w) => /Pre-tax benefits \(Section 125 \/ HSA\) capped/i.test(w)),
        `${st.code} ${r.engine} missing pre-tax benefits reduction warning`
      );
    }
  }
});





