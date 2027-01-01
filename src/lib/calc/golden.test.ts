import assert from 'node:assert/strict';
import test from 'node:test';
import { checkCrossStateScope } from '../tax/conformity';
import { getFederalRules } from '../tax/federal';
import { ALL_STATE_CODES, getStateRules, isStateVerifiedForYear } from '../tax/states';
import { calculateAnnualTaxLiability, calculatePayrollWithholding } from './engines';
import { createDefaultPaycheckInput } from './helpers';
import {
  calculateBonusWithholding,
  calculateOvertimeDeduction,
  calculateTipDeduction,
} from './obbba';
import { solveNetToGross } from './reverse';
import { diagnosePaycheckVariance } from './verification';

test('Schema & Year Isolation: rejects unverified tax years without silent fallback', () => {
  assert.throws(() => getFederalRules(2028), /not verified/i);
  assert.throws(() => getFederalRules(2025), /not verified/i);

  const fed2026 = getFederalRules(2026);
  const fed2027 = getFederalRules(2027);
  assert.equal(fed2026.status, 'verified');
  assert.equal(fed2027.status, 'verified');
  assert.ok(fed2026.effective_date && fed2026.source_url);
  assert.ok(fed2027.effective_date && fed2027.source_url);

  for (const code of ALL_STATE_CODES) {
    const s26 = getStateRules(code, 2026);
    const s27 = getStateRules(code, 2027);
    assert.equal(s26.status, 'verified');
    assert.equal(
      s27.status,
      isStateVerifiedForYear(code, 2027) ? 'verified' : 'pending',
      `State ${code} 2027 status mismatch`
    );
    assert.ok(s26.effective_date && s26.source_url);
  }
});

test('T01a: 2026 Single, TX, $60,000 Biweekly Payroll Withholding (IRS Pub 15-T + W-4)', () => {
  const base = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'TX',
    filingStatus: 'single',
    payFrequency: 'biweekly',
    annualSalary: 60000,
    section125Annual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
  });
  const res = calculatePayrollWithholding(base);
  assert.equal(res.grossPeriod, 2307.69);
  assert.equal(res.federalIncomeTaxPeriod, 193.08);
  assert.equal(res.socialSecurityPeriod, 143.08);
  assert.equal(res.medicarePeriod, 33.46);
  assert.equal(res.stateIncomeTaxPeriod, 0);

  // Verify W-4 Step 4(c) extra withholding + Step 3 dependents credit
  const withW4 = calculatePayrollWithholding({
    ...base,
    w4: {
      step2MultipleJobs: false,
      step3DependentsCredit: 2200,
      step4aOtherIncome: 0,
      step4bDeductions: 0,
      step4cExtraWithholdingPerPeriod: 50,
    },
  });
  // 193.08 - (2200/26 = 84.615) + 50 = 158.46
  assert.equal(withW4.federalIncomeTaxPeriod, 158.46);
});

test('T01b: 2026 Single, TX, $60,000 Annual Tax Liability (IRS Rev. Proc. 2025-32)', () => {
  const res = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      filingStatus: 'single',
      annualSalary: 60000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  // Taxable = 60,000 - 16,100 = 43,900 -> 12,400*10% (1,240) + 31,500*12% (3,780) = 5,020.00
  assert.equal(res.federalIncomeTaxAnnual, 5020);
  assert.equal(res.socialSecurityAnnual, 3720);
  assert.equal(res.medicareAnnual, 870);
  assert.equal(res.stateIncomeTaxAnnual, 0);
});

test('T02: 2026 Single, TX, $220,000 — SS capped at $184,500 ($11,439) + Addl Medicare >$200K', () => {
  const res = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      filingStatus: 'single',
      annualSalary: 220000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  assert.equal(res.socialSecurityAnnual, 11439);
  assert.equal(res.additionalMedicareAnnual, 180);
});

test('T03: 2026 & 2027 Single, WA, $100,000 — WA Cares 0.58% + WA PFML 2026 (1.13%) / 2027 (1.20%)', () => {
  const wa2026 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'WA',
      filingStatus: 'single',
      annualSalary: 100000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  const wa2027 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2027,
      payDate: '2027-02-01',
      stateCode: 'WA',
      filingStatus: 'single',
      annualSalary: 100000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );

  const cares26 = wa2026.mandatoryPrograms.find((p) => p.id === 'WA_CARES')!;
  const pfml26 = wa2026.mandatoryPrograms.find((p) => p.id === 'WA_PFML')!;
  const pfml27 = wa2027.mandatoryPrograms.find((p) => p.id === 'WA_PFML')!;

  assert.equal(cares26.annualAmount, 580);
  assert.equal(pfml26.totalRate, 0.0113);
  assert.equal(pfml27.totalRate, 0.012);
  assert.ok(pfml27.annualAmount > pfml26.annualAmount);
});

test('T04: 2026 Single, CA, $250,000 — CA SDI 1.30% uncapped ($3,250)', () => {
  const res = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'CA',
      filingStatus: 'single',
      annualSalary: 250000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  const sdi = res.mandatoryPrograms.find((p) => p.id === 'CA_SDI')!;
  assert.equal(sdi.annualAmount, 3250);
});

test('T05: 2026 Single, NY ($120,000) — NY only vs NYC vs Yonkers Resident & Non-Resident', () => {
  const base = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'NY',
    filingStatus: 'single',
    annualSalary: 120000,
    section125Annual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
  });
  const nyOnly = calculateAnnualTaxLiability({ ...base, localId: 'NY_NONE' });
  const nyc = calculateAnnualTaxLiability({ ...base, localId: 'NY_NYC' });
  const yonkersRes = calculateAnnualTaxLiability({ ...base, localId: 'NY_YONKERS_RES' });
  const yonkersNonRes = calculateAnnualTaxLiability({ ...base, localId: 'NY_YONKERS_NONRES' });

  assert.equal(nyOnly.localTaxAnnual, 0);
  assert.equal(nyc.localTaxAnnual, 4216.29);
  assert.equal(yonkersRes.localTaxAnnual, Math.round(nyOnly.stateIncomeTaxAnnual * 0.1675 * 100) / 100);
  assert.equal(yonkersNonRes.localTaxAnnual, 600);
});

test('T06a & T06b: PA + Philadelphia date-versioned wage tax before & after 2026-07-01', () => {
  const base = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'PA',
    filingStatus: 'single',
    annualSalary: 100000,
    section125Annual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
  });

  // T06a: 2026-06-15 -> Resident 3.74% / Non-Resident 3.43%
  const preRes = calculatePayrollWithholding({ ...base, payDate: '2026-06-15', localId: 'PA_PHILA_RES' });
  const preNon = calculatePayrollWithholding({ ...base, payDate: '2026-06-15', localId: 'PA_PHILA_NONRES' });
  assert.equal(preRes.localRateApplied, 0.0374);
  assert.equal(preRes.localTaxAnnual, 3740);
  assert.equal(preNon.localRateApplied, 0.0343);
  assert.equal(preNon.localTaxAnnual, 3430);

  // T06b: 2026-07-15 -> Resident 3.735% / Non-Resident 3.425%
  const postRes = calculatePayrollWithholding({ ...base, payDate: '2026-07-15', localId: 'PA_PHILA_RES' });
  const postNon = calculatePayrollWithholding({ ...base, payDate: '2026-07-15', localId: 'PA_PHILA_NONRES' });
  assert.equal(postRes.localRateApplied, 0.03735);
  assert.equal(postRes.localTaxAnnual, 3735);
  assert.equal(postNon.localRateApplied, 0.03425);
  assert.equal(postNon.localTaxAnnual, 3425);
});

test('T07: 2026 Single, MD Dorchester & Kent counties ($90,000) — 3.30% local rate', () => {
  const dorchester = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'MD',
      localId: 'MD_DORCHESTER',
      filingStatus: 'single',
      annualSalary: 90000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  const kent = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'MD',
      localId: 'MD_KENT',
      filingStatus: 'single',
      annualSalary: 90000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  // MD taxable (HB 352 flat std ded) = 90,000 - 3,350 - 3,200 = 83,450; 83,450 * 3.30% = 2,753.85
  assert.equal(dorchester.localRateApplied, 0.033);
  assert.equal(dorchester.localTaxAnnual, 2753.85);
  assert.equal(kent.localTaxAnnual, 2753.85);
  assert.ok(dorchester.stateIncomeTaxAnnual > 0);
});

test('T08: 2026 Single, GA ($80,000 + $5,000 OT) — 4.99% H.B. 463 rate + GA OBBBA non-conformity', () => {
  const res = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'GA',
      filingStatus: 'single',
      annualSalary: 85000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      obbbaOvertimeDeduction: 1666.67,
    })
  );
  // GA std deduction = $15,000 -> GA taxable = $70,000 (unchanged by OBBBA!) * 4.99% = $3,493.00
  assert.equal(res.stateIncomeTaxAnnual, 3493);
  assert.ok(res.conformityNotes.some((n) => n.includes('Georgia Non-Conformity')));
});

test('T09: 2026 1.5x Overtime $15,000, Single, MAGI $90,000 — $5,000 federal deduction, FICA unchanged', () => {
  const res = calculateOvertimeDeduction({
    taxYear: 2026,
    filingStatus: 'single',
    stateCode: 'TX',
    magi: 90000,
    isFlsaSection7Eligible: true,
    inputMode: 'total_1_5x',
    amountEntered: 15000,
  });
  assert.equal(res.eligible, true);
  assert.equal(res.qualifiedOvertimeHalfPremium, 5000);
  assert.equal(res.allowableFederalDeduction, 5000);
  assert.equal(res.ficaTaxOnOvertime, 1147.5);
});

test('T10: 2026 1.5x Overtime $18,000 — MAGI Phase-out ($180K -> $3K, $275K -> $0) & MFS -> $0', () => {
  const at180k = calculateOvertimeDeduction({
    taxYear: 2026,
    filingStatus: 'single',
    stateCode: 'TX',
    magi: 180000,
    isFlsaSection7Eligible: true,
    inputMode: 'total_1_5x',
    amountEntered: 18000,
  });
  // Qualified = 18000/3 = 6000; Excess = 30,000 -> 30 steps * $100 = $3,000 reduction -> $3,000 allowable
  assert.equal(at180k.qualifiedOvertimeHalfPremium, 6000);
  assert.equal(at180k.phaseoutReductionAmount, 3000);
  assert.equal(at180k.allowableFederalDeduction, 3000);

  const at275k = calculateOvertimeDeduction({
    taxYear: 2026,
    filingStatus: 'single',
    stateCode: 'TX',
    magi: 275000,
    isFlsaSection7Eligible: true,
    inputMode: 'box12_tt',
    amountEntered: 12500,
  });
  assert.equal(at275k.allowableFederalDeduction, 0);

  const mfs = calculateOvertimeDeduction({
    taxYear: 2026,
    filingStatus: 'mfs',
    stateCode: 'TX',
    magi: 90000,
    isFlsaSection7Eligible: true,
    inputMode: 'total_1_5x',
    amountEntered: 18000,
  });
  assert.equal(mfs.eligible, false);
  assert.equal(mfs.allowableFederalDeduction, 0);
});

test('T11: 2026 Tips $20,000 (Qualified + Voluntary), MFJ — $20,000 federal deduction, FICA applies', () => {
  const res = calculateTipDeduction({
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
  assert.equal(res.eligible, true);
  assert.equal(res.allowableFederalDeduction, 20000);
  assert.equal(res.ficaTaxOnTips, 1530);
});

test('T12: Net-to-Gross reverse solver (< $1 error) + Independent 401(k) & 457(b) limit pools', () => {
  const baseInput = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'CA',
    filingStatus: 'single',
    section125Annual: 3000,
    retirement401k403b: { annualContribution: 24500, ytdAmount: 0 },
    retirement457b: { annualContribution: 24500, ytdAmount: 0 },
  });
  const solved = solveNetToGross({
    baseInput,
    targetNetAmount: 110000,
    targetBasis: 'annual',
    engine: 'annual',
  });
  assert.ok(solved.roundTripErrorAnnual < 1, `Expected <$1 error, got ${solved.roundTripErrorAnnual}`);
  assert.equal(solved.verifiedResult.preTax401kAnnual, 24500);
  assert.equal(solved.verifiedResult.preTax457bAnnual, 24500);
});

test('T13: Section 125 $5,000 vs Traditional 401(k) $5,000 — Section 125 saves exactly $382.50 in FICA', () => {
  const sec125 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      annualSalary: 90000,
      section125Annual: 5000,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  const k401 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      annualSalary: 90000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 5000, ytdAmount: 0 },
    })
  );
  assert.equal(sec125.federalIncomeTaxAnnual, k401.federalIncomeTaxAnnual);
  const ficaDiff =
    k401.socialSecurityAnnual +
    k401.medicareAnnual -
    (sec125.socialSecurityAnnual + sec125.medicareAnnual);
  assert.equal(Math.round(ficaDiff * 100) / 100, 382.5);
});

test('T14: 2026 Bonus $10,000 — Flat 22% ($2,200) when eligible; Aggregate required if no regular withholding', () => {
  const eligible = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-07-15',
    stateCode: 'TX',
    filingStatus: 'single',
    regularAnnualSalary: 100000,
    bonusAmount: 10000,
    ytdBonusWages: 0,
    ytdEmployerSsTaxableWages: 50000,
    ytdEmployerMedicareTaxableWages: 50000,
    isSeparatelyStated: true,
    hasRegularWageWithholdingInCurrentOrPriorYear: true,
  });
  assert.equal(eligible.flatMethodEligible, true);
  assert.equal(eligible.recommendedMethod, 'flat');
  assert.equal(eligible.flatFederalWithholding, 2200);

  const ineligible = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-07-15',
    stateCode: 'TX',
    filingStatus: 'single',
    regularAnnualSalary: 100000,
    bonusAmount: 10000,
    ytdBonusWages: 0,
    ytdEmployerSsTaxableWages: 50000,
    ytdEmployerMedicareTaxableWages: 50000,
    isSeparatelyStated: true,
    hasRegularWageWithholdingInCurrentOrPriorYear: false,
  });
  assert.equal(ineligible.flatMethodEligible, false);
  assert.equal(ineligible.recommendedMethod, 'aggregate');
  assert.ok(ineligible.preconditionAlerts.some((a) => a.includes('Aggregate')));
});

test('T15: Current employer YTD SS $180,000 + current check $10,000 (2026) — only $4,500 taxed for SS ($279)', () => {
  const res = calculatePayrollWithholding(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      payFrequency: 'monthly',
      annualSalary: 120000, // $10,000 per monthly check
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      ytd: {
        ytdEmployerSsTaxableWages: 180000,
        ytdEmployerMedicareTaxableWages: 180000,
        ytdEmployerSsWithheld: 11160,
        ytdEmployerMedicareWithheld: 2610,
        ytdAllEmployersGrossTaxableIncome: 180000,
        ytdFedWithheld: 0,
        ytdStateWithheld: 0,
        ytdBonusWages: 0,
      },
    })
  );
  assert.equal(res.socialSecurityPeriod, 279);
  assert.equal(res.medicarePeriod, 145);
});

test('T16: MFJ Single Earner $220,000 Dual-Engine divergence on Additional Medicare (+0.9%)', () => {
  const input = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'TX',
    filingStatus: 'mfj',
    annualSalary: 220000,
    section125Annual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
  });
  const withholding = calculatePayrollWithholding(input);
  const annual = calculateAnnualTaxLiability(input);

  // Withholding engine MUST withhold +0.9% over $200,000 ($180) regardless of MFJ status
  assert.equal(withholding.additionalMedicareAnnual, 180);
  // Annual liability engine uses MFJ $250,000 threshold -> $0 Additional Medicare tax!
  assert.equal(annual.additionalMedicareAnnual, 0);
});

test('T17: 2027 Federal Rev. Proc. 2026-35 brackets + Notice 2026-66 $25,500 401(k) limit', () => {
  const res27 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2027,
      payDate: '2027-03-01',
      stateCode: 'TX',
      filingStatus: 'single',
      annualSalary: 100000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 25500, ytdAmount: 0 },
    })
  );
  // 2027 401k allows full $25,500; AGI = 74,500; Std Ded = 16,600 -> Taxable = 57,900
  // 10% on 12,800 (1,280) + 12% on (52,025 - 12,800 = 39,225 -> 4,707) + 22% on (57,900 - 52,025 = 5,875 -> 1,292.50) = 7,279.50
  assert.equal(res27.preTax401kAnnual, 25500);
  assert.equal(res27.federalIncomeTaxAnnual, 7279.5);
});

test('T18: Paycheck Verification Diagnostic ($2,126.40 actual vs $2,184.70 expected -> -$58.30 / -2.67%)', () => {
  const expectedResult = calculatePayrollWithholding(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'PA',
      annualSalary: 72000,
    })
  );
  const mockedExpected = { ...expectedResult, netPayPeriod: 2184.7 };
  const diag = diagnosePaycheckVariance({
    actualNetPayPeriod: 2126.4,
    expectedResult: mockedExpected,
    paycheckInput: createDefaultPaycheckInput({ stateCode: 'PA', localId: 'PA_NONE', annualSalary: 72000 }),
    confirmedW4Details: false,
    confirmedPreTaxTypes: false,
    confirmedYtdWages: true,
    includesBonusOrCommission: false,
    isMultiStateOrReciprocity: false,
  });

  assert.equal(diag.deltaAmount, -58.3);
  assert.equal(diag.deltaPercent, -2.67);
  assert.equal(diag.statusLabel, 'Variance Pending Verification');
  assert.ok(diag.candidateCauses.length >= 2);
  assert.ok(diag.candidateCauses.some((c) => c.id === 'local_tax_omitted'));
});

test('Cross-State Offer Engine: resolves MD/VA non-relocating commuter with Phase-2 Reciprocity (Form VA-4)', () => {
  const scope = checkCrossStateScope('VA', 'MD', false);
  assert.equal(scope.inScope, true);
  assert.equal(scope.mode, 'reciprocity');
  assert.equal(scope.hasReciprocity, true);
  assert.equal(scope.reciprocityForm, 'Form VA-4');
  assert.ok(scope.reciprocityNote?.includes('MD'));

  const relocating = checkCrossStateScope('VA', 'MD', true);
  assert.equal(relocating.inScope, true);
  assert.equal(relocating.mode, 'single_state');
});

test('2027 agency examples: WA PFML, PA UC, IL exemption, CA SDI', () => {
  const pay = (stateCode: 'WA'|'PA'|'IL'|'CA') => calculatePayrollWithholding(
    createDefaultPaycheckInput({stateCode, annualSalary: 100000, taxYear: 2027,
      payDate: '2027-01-02', payFrequency: 'annual', filingStatus: 'single',
      section125Annual: 0, retirement401k403b: {annualContribution:0, ytdAmount:0}}));
  assert.equal(pay('WA').mandatoryPrograms.find(x=>x.id==='WA_PFML')?.annualAmount,848.40);
  assert.equal(pay('PA').mandatoryProgramsAnnual,70);
  assert.equal(pay('IL').stateIncomeTaxAnnual,4800.26);
  assert.equal(pay('CA').mandatoryProgramsAnnual,1400);
});

test('NC-30 annualized method vs NC annual income tax, no NC-4 allowances', () => {
  const wages = createDefaultPaycheckInput({stateCode:'NC',annualSalary:60000,taxYear:2027,
    payDate:'2027-01-15',payFrequency:'monthly',filingStatus:'mfj',section125Annual:0,
    retirement401k403b:{annualContribution:0,ytdAmount:0}});
  // $47,250 x .0359 / 12 rounded to the nearest dollar vs $34,500 x .0349
  assert.equal(calculatePayrollWithholding(wages).stateIncomeTaxPeriod,141);
  assert.equal(calculateAnnualTaxLiability(wages).stateIncomeTaxAnnual,1204.05);
});

test('Virginia January 2027 formula uses one $9200 payroll deduction, even for a joint return', () => {
  const wages = createDefaultPaycheckInput({stateCode:'VA',annualSalary:60000,taxYear:2027,
    payDate:'2027-01-15',payFrequency:'monthly',filingStatus:'mfj',section125Annual:0,
    retirement401k403b:{annualContribution:0,ytdAmount:0}});
  // $720 + .0575 x ($60,000 - $9,200 - $1,860 - $17,000)
  assert.equal(calculatePayrollWithholding(wages).stateIncomeTaxPeriod,213.05);
  assert.equal(calculateAnnualTaxLiability(wages).stateIncomeTaxAnnual,2027.55);
});

test('AK employee UI stops at the 2027 taxable wage base', () => {
  for (const [annualSalary, expected] of [[40000,200],[56900,284.50],[96000,284.50]]) {
    const result = calculatePayrollWithholding(createDefaultPaycheckInput({
      stateCode:'AK',annualSalary,taxYear:2027,payDate:'2027-01-15',payFrequency:'annual',
      section125Annual:0, retirement401k403b:{annualContribution:0,ytdAmount:0}}));
    assert.equal(result.mandatoryProgramsAnnual,expected);
  }
});
