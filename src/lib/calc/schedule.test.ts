import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateAnnualTaxLiability, calculatePayrollWithholding } from './engines';
import { createDefaultPaycheckInput, round2 } from './helpers';
import {
  decodeWorkbenchQuery,
  encodeWorkbenchQuery,
  resolveModeSwitchSearch,
} from './permalink';
import {
  canFilterScheduleMilestones,
  computeTaxYearDelta,
  computeW4Reconciliation,
  generateAnnualPaySchedule,
  selectVisibleSchedulePeriods,
} from './schedule';

test('Annual Paycheck Schedule: $120K TX biweekly has 26 uniform checks and exact annual sums', () => {
  const input = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'TX',
    annualSalary: 120000,
    payFrequency: 'biweekly',
    section125Annual: 2600,
    retirement401k403b: { annualContribution: 5200, ytdAmount: 0 },
  });

  const schedule = generateAnnualPaySchedule(input);
  assert.equal(schedule.periodsPerYear, 26);
  assert.equal(schedule.periods.length, 26);
  assert.equal(schedule.milestones.length, 0);
  assert.equal(schedule.firstCheckNet, schedule.lastCheckNet);
  assert.ok(Math.abs(schedule.totals.gross - 120000) <= 0.2);

  const expectedSs = (120000 - 2600) * 0.062;
  assert.ok(Math.abs(schedule.totals.socialSecurity - expectedSs) <= 0.3);
});

test('Annual Paycheck Schedule: $240K TX biweekly detects mid-year SS cap ($184.5K) and +0.9% Addl Medicare ($200K)', () => {
  const input = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'TX',
    annualSalary: 240000,
    payFrequency: 'biweekly',
    section125Annual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
  });

  const schedule = generateAnnualPaySchedule(input);
  assert.equal(schedule.periods.length, 26);

  const ssMilestone = schedule.milestones.find((m) => m.kind === 'ss_cap');
  const medMilestone = schedule.milestones.find((m) => m.kind === 'addl_medicare');
  assert.ok(ssMilestone, 'Expected mid-year Social Security cap milestone');
  assert.ok(medMilestone, 'Expected mid-year Additional Medicare milestone');
  assert.ok(ssMilestone.periodNumber < 26);
  assert.ok(medMilestone.periodNumber < 26);

  // Final check has $0 Social Security and positive Additional Medicare
  const lastCheck = schedule.periods[25];
  assert.equal(lastCheck.socialSecurity, 0);
  assert.ok(lastCheck.additionalMedicare > 0);
  assert.ok(
    schedule.lastCheckNet > schedule.firstCheckNet,
    `Expected net pay jump after SS cap (first=${schedule.firstCheckNet}, last=${schedule.lastCheckNet})`
  );

  // Full-year SS sum matches exact statutory 2026 cap ($184,500 * 6.2% = $11,439.00)
  assert.equal(schedule.totals.socialSecurity, 11439);
  // Full-year Addl Medicare sum matches ($240,000 - $200,000) * 0.9% = $360
  assert.ok(Math.abs(schedule.totals.additionalMedicare - 360) <= 0.25);

  // Also verify $220K + $2,600 Sec. 125 biweekly never drifts past $11,439.00
  const capDriftCheck = generateAnnualPaySchedule(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      annualSalary: 220000,
      payFrequency: 'biweekly',
      section125Annual: 2600,
      retirement401k403b: { annualContribution: 24500, ytdAmount: 0 },
    })
  );
  assert.equal(capDriftCheck.totals.socialSecurity, 11439);
});

test('Annual Paycheck Schedule: $240K NJ biweekly detects capped state payroll insurance milestones', () => {
  const input = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'NJ',
    annualSalary: 240000,
    payFrequency: 'biweekly',
    section125Annual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
  });

  const schedule = generateAnnualPaySchedule(input);
  const stateCaps = schedule.milestones.filter((m) => m.kind === 'state_program_cap');
  assert.ok(stateCaps.length >= 1, 'Expected NJ capped state program milestone');
});

test('Annual Paycheck Schedule: $0 salary handles zero floor with no NaN', () => {
  const input = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'CA',
    annualSalary: 0,
    payFrequency: 'monthly',
  });
  const schedule = generateAnnualPaySchedule(input);
  assert.equal(schedule.periods.length, 12);
  assert.equal(schedule.totals.netPay, 0);
  assert.equal(Number.isNaN(schedule.totals.netPay), false);
});

test('W-4 Reconciliation: balanced default, MFS Additional Medicare under-withholding, and Step 2 over-withholding', () => {
  // 1. Balanced default
  const balancedInput = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'TX',
    filingStatus: 'single',
    annualSalary: 120000,
  });
  const balRec = computeW4Reconciliation(
    calculatePayrollWithholding(balancedInput),
    calculateAnnualTaxLiability(balancedInput),
    balancedInput
  );
  assert.equal(balRec.status, 'balanced');
  assert.equal(balRec.recommendedExtraStep4cPerPeriod, 0);

  // 2. MFS $180K triggers $125K annual Additional Medicare threshold vs $200K employer withholding -> owes ~$495
  const mfsInput = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'TX',
    filingStatus: 'mfs',
    annualSalary: 180000,
    section125Annual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
  });
  const mfsRec = computeW4Reconciliation(
    calculatePayrollWithholding(mfsInput),
    calculateAnnualTaxLiability(mfsInput),
    mfsInput
  );
  assert.equal(mfsRec.status, 'owe');
  assert.ok(mfsRec.combinedFederalDeltaAnnual < -450);
  assert.ok(mfsRec.recommendedExtraStep4cPerPeriod > 0);

  // 3. Single $150K with W-4 Step 2(c) checked -> over-withheld (refund)
  const step2Input = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'TX',
    filingStatus: 'single',
    annualSalary: 150000,
    w4: {
      step2MultipleJobs: true,
      step3DependentsCredit: 0,
      step4aOtherIncome: 0,
      step4bDeductions: 0,
      step4cExtraWithholdingPerPeriod: 0,
    },
  });
  const step2Rec = computeW4Reconciliation(
    calculatePayrollWithholding(step2Input),
    calculateAnnualTaxLiability(step2Input),
    step2Input
  );
  assert.equal(step2Rec.status, 'refund');
  assert.ok(step2Rec.combinedFederalDeltaAnnual > 1000);
  assert.equal(step2Rec.recommendedExtraStep4cPerPeriod, 0);
});

test('2026 -> 2027 Law Delta captures federal bracket inflation, SS cap jump ($184.5K -> $192.3K), and IN rate drop (2.95% -> 2.90%)', () => {
  const inInput = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'IN',
    localId: 'IN_NONE',
    filingStatus: 'single',
    annualSalary: 220000,
    section125Annual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
  });
  const delta = computeTaxYearDelta(inInput, 'annual');

  // 2027 inflation brackets reduce federal tax
  assert.ok(delta.federalTaxDelta < 0, `Expected lower 2027 federal tax, got ${delta.federalTaxDelta}`);
  // 2027 SS cap increases from $184,500 to $192,300 (+$7,800 * 6.2% = +$483.60)
  assert.ok(Math.abs(delta.ficaTaxDelta - 483.6) <= 0.1, `Expected +$483.60 FICA delta, got ${delta.ficaTaxDelta}`);
  // 2027 IN flat rate drops 2.95% -> 2.90% -> state tax savings (~$109.50)
  assert.ok(delta.stateLocalTaxDelta < -100, `Expected >$100 IN state savings, got ${delta.stateLocalTaxDelta}`);
  // Net annual take-home rises in 2027 for IN $220K earner
  assert.ok(delta.netAnnualDelta > 0);
});

test('Permalink encode/decode round-trips salary, catch-up tier, W-4 4(a)/4(b), OBBBA deductions, and sanitizes malformed query values', () => {
  const nyInput = createDefaultPaycheckInput({
    taxYear: 2027,
    payDate: '2027-03-15',
    stateCode: 'NY',
    localId: 'NY_NYC',
    filingStatus: 'mfj',
    payFrequency: 'semimonthly',
    annualSalary: 185000,
    section125Annual: 3600,
    retirement401k403b: { annualContribution: 35750, ytdAmount: 0, ageBracket: 'age60to63' },
    retirement457b: { annualContribution: 0, ytdAmount: 0, ageBracket: 'age60to63' },
    w4: {
      step2MultipleJobs: true,
      step3DependentsCredit: 2200,
      step4aOtherIncome: 6000,
      step4bDeductions: 4500,
      step4cExtraWithholdingPerPeriod: 75,
    },
    obbbaOvertimeDeduction: 4000,
    obbbaTipDeduction: 3000,
  });

  const query = encodeWorkbenchQuery(nyInput, 'annual', 'stub');
  const decoded = decodeWorkbenchQuery(query, 'CA');

  assert.equal(decoded.hasParams, true);
  assert.equal(decoded.engineMode, 'annual');
  assert.equal(decoded.patch.taxYear, 2027);
  assert.equal(decoded.patch.stateCode, 'NY');
  assert.equal(decoded.patch.localId, 'NY_NYC');
  assert.equal(decoded.patch.filingStatus, 'mfj');
  assert.equal(decoded.patch.payFrequency, 'semimonthly');
  assert.equal(decoded.patch.annualSalary, 185000);
  assert.equal(decoded.patch.section125Annual, 3600);
  assert.equal(decoded.patch.retirement401k403b?.annualContribution, 35750);
  assert.equal(decoded.patch.retirement401k403b?.ageBracket, 'age60to63');
  assert.equal(decoded.ageBracket, 'age60to63');
  assert.equal(decoded.patch.w4?.step2MultipleJobs, true);
  assert.equal(decoded.patch.w4?.step3DependentsCredit, 2200);
  assert.equal(decoded.patch.w4?.step4aOtherIncome, 6000);
  assert.equal(decoded.patch.w4?.step4bDeductions, 4500);
  assert.equal(decoded.patch.w4?.step4cExtraWithholdingPerPeriod, 75);
  assert.equal(decoded.patch.obbbaOvertimeDeduction, 4000);
  assert.equal(decoded.patch.obbbaTipDeduction, 3000);

  // Malformed query sanitization
  const dirty = decodeWorkbenchQuery(
    '?st=ZZ&loc=NY_NYC&sal=-500&hr=999999&fs=invalid&y=1999&eng=hacked&age=bogus&obbot=999999',
    'TX'
  );
  assert.equal(dirty.hasParams, true);
  assert.equal(dirty.patch.stateCode, undefined);
  assert.equal(dirty.patch.localId, undefined);
  assert.equal(dirty.patch.annualSalary, 0);
  assert.equal(dirty.patch.hourlyRate, 5000);
  assert.equal(dirty.patch.filingStatus, undefined);
  assert.equal(dirty.patch.taxYear, undefined);
  assert.equal(dirty.engineMode, undefined);
  assert.equal(dirty.patch.retirement401k403b, undefined);
  assert.equal(dirty.patch.obbbaOvertimeDeduction, 25000);
});

test('Permalink round-trips $0 Sec. 125 / 401(k) explicitly, reverse target net/basis, 401(k) %, and YTD fields', () => {
  const zeroInput = createDefaultPaycheckInput({
    taxYear: 2027,
    payDate: '2027-04-01',
    stateCode: 'PA',
    localId: 'PA_PHILA_RES',
    filingStatus: 'single',
    payFrequency: 'biweekly',
    annualSalary: 140000,
    section125Annual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    ytd: {
      ytdEmployerSsTaxableWages: 160000,
      ytdEmployerMedicareTaxableWages: 160000,
      ytdEmployerSsWithheld: 9920,
      ytdEmployerMedicareWithheld: 2320,
      ytdAllEmployersGrossTaxableIncome: 195000,
      remainingPayPeriods: 4,
      ytdFedWithheld: 22000,
      ytdStateWithheld: 4500,
      ytdBonusWages: 0,
    },
  });

  const query = encodeWorkbenchQuery(zeroInput, 'annual', 'reverse', {
    targetNetAmount: 105000,
    targetBasis: 'annual',
    k401Percent: 6,
  });
  assert.ok(query.includes('s125=0'), `Expected explicit s125=0 in ${query}`);
  assert.ok(query.includes('k401=0'), `Expected explicit k401=0 in ${query}`);
  assert.ok(query.includes('tnet=105000'), `Expected tnet=105000 in ${query}`);
  assert.ok(query.includes('tbas=annual'), `Expected tbas=annual in ${query}`);
  assert.ok(query.includes('yss=160000'), `Expected yss=160000 in ${query}`);

  const decoded = decodeWorkbenchQuery(query, 'TX');
  assert.equal(decoded.hasParams, true);
  assert.equal(decoded.hasAdvancedParams, true);
  assert.equal(decoded.workbenchMode, 'reverse');
  assert.equal(decoded.targetNetAmount, 105000);
  assert.equal(decoded.targetBasis, 'annual');
  assert.equal(decoded.k401Percent, 6);
  assert.equal(decoded.patch.section125Annual, 0);
  assert.equal(decoded.patch.retirement401k403b?.annualContribution, 0);
  assert.equal(decoded.patch.ytd?.ytdEmployerSsTaxableWages, 160000);
  assert.equal(decoded.patch.ytd?.ytdAllEmployersGrossTaxableIncome, 195000);
  assert.equal(decoded.patch.ytd?.remainingPayPeriods, 4);
  assert.equal(decoded.patch.ytd?.ytdFedWithheld, 22000);
  assert.equal(decoded.patch.ytd?.ytdStateWithheld, 4500);

  // StatePage URL without `st` still resolves valid localId against fallbackStateCode
  const paStateOnly = decodeWorkbenchQuery('?y=2027&loc=PA_PHILA_RES', 'PA');
  assert.equal(paStateOnly.hasParams, true);
  assert.equal(paStateOnly.patch.taxYear, 2027);
  assert.equal(paStateOnly.patch.stateCode, undefined);
  assert.equal(paStateOnly.patch.localId, 'PA_PHILA_RES');
});

test('P2 #7: Permalink with age bracket but no k401 param preserves retirement401k403b unset instead of zeroing to $0', () => {
  const decoded = decodeWorkbenchQuery('?st=TX&age=age50to59', 'CA');
  assert.equal(decoded.hasParams, true);
  assert.equal(decoded.ageBracket, 'age50to59');
  assert.equal(decoded.patch.retirement401k403b, undefined);
  assert.equal(decoded.patch.retirement457b, undefined);
});

test('P3 #9: Annual Paycheck Schedule clamps excessive post-tax per period and transitions Philadelphia Wage Tax on July 1', () => {
  // 1. Extreme post-tax deduction must satisfy exact accounting identity on EVERY paycheck
  const extremePostTax = generateAnnualPaySchedule(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'CA',
      annualSalary: 240000,
      payFrequency: 'biweekly',
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      postTaxDeductionsAnnual: 300000,
    })
  );
  for (const p of extremePostTax.periods) {
    assert.ok(p.netPay >= 0, `Period ${p.periodNumber} netPay was negative: ${p.netPay}`);
    const recomputed = round2(
      p.gross -
        p.preTaxBenefits -
        p.preTaxRetirement -
        p.federalTax -
        p.socialSecurity -
        p.medicare -
        p.additionalMedicare -
        p.stateTax -
        p.localTax -
        p.mandatoryPrograms -
        p.postTax
    );
    assert.ok(
      Math.abs(recomputed - p.netPay) <= 0.02,
      `Period ${p.periodNumber} ledger mismatch: ${recomputed} vs ${p.netPay}`
    );
  }

  // 2. 2026 Philadelphia Resident schedule transitions from 3.74% (H1) to 3.735% (H2) on July 1
  const philaSchedule = generateAnnualPaySchedule(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'PA',
      localId: 'PA_PHILA_RES',
      annualSalary: 104000, // $4,000/biweekly check
      payFrequency: 'biweekly',
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  const firstCheck = philaSchedule.periods[0];
  const lastCheck = philaSchedule.periods[25];
  assert.equal(firstCheck.localTax, round2(4000 * 0.0374)); // $149.60
  assert.equal(lastCheck.localTax, round2(4000 * 0.03735)); // $149.40
  assert.ok(
    philaSchedule.milestones.some((m) => m.kind === 'local_rate_change'),
    'Expected local_rate_change milestone for 2026 Philadelphia July 1 rate drop'
  );
});

test('Regression P1 #1: Pub 15-T caps total federal withholding against available paycheck gross under extreme W-4 Step 4(a)', () => {
  const zeroSalary = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'CA',
    annualSalary: 0,
    section125Annual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    w4: {
      step2MultipleJobs: false,
      step3DependentsCredit: 0,
      step4aOtherIncome: 50000,
      step4bDeductions: 0,
      step4cExtraWithholdingPerPeriod: 0,
    },
  });
  const zeroWh = calculatePayrollWithholding(zeroSalary);
  assert.equal(zeroWh.federalIncomeTaxPeriod, 0);
  assert.equal(zeroWh.federalIncomeTaxAnnual, 0);
  assert.equal(zeroWh.totalTaxesPeriod, 0);
  assert.equal(zeroWh.netPayPeriod, 0);

  // Annual Form 1040 engine still models real federal tax liability on Step 4(a) other income
  const zeroAnn = calculateAnnualTaxLiability(zeroSalary);
  assert.ok(zeroAnn.federalIncomeTaxAnnual > 3000);

  // W-4 reconciliation must NOT recommend adding Step 4(c) when remaining paycheck net pay is $0
  const zeroRec = computeW4Reconciliation(zeroWh, zeroAnn, zeroSalary);
  assert.equal(zeroRec.status, 'owe');
  assert.equal(zeroRec.recommendedExtraStep4cPerPeriod, 0);
  assert.ok(zeroRec.summaryText.includes('1040-ES'));

  const lowSalaryHuge4a = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'TX',
    annualSalary: 20000,
    payFrequency: 'biweekly',
    section125Annual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    w4: {
      step2MultipleJobs: false,
      step3DependentsCredit: 0,
      step4aOtherIncome: 200000,
      step4bDeductions: 0,
      step4cExtraWithholdingPerPeriod: 0,
    },
  });
  const lowWh = calculatePayrollWithholding(lowSalaryHuge4a);
  assert.ok(lowWh.effectiveTaxRate <= 1.0001, `Effective rate exceeded 100%: ${lowWh.effectiveTaxRate}`);
  assert.equal(lowWh.netPayPeriod, 0);
  const recomputedPeriod = round2(
    lowWh.grossPeriod -
      lowWh.preTaxSection125Period -
      lowWh.preTax401kPeriod -
      lowWh.preTax457bPeriod -
      lowWh.totalTaxesPeriod -
      lowWh.postTaxPeriod
  );
  assert.ok(
    Math.abs(recomputedPeriod - lowWh.netPayPeriod) <= 0.02,
    `Paycheck identity broken: ${recomputedPeriod} vs ${lowWh.netPayPeriod}`
  );
});

test('Regression P1 #2: Annual Paycheck Schedule preserves exact accounting identity on Check #1 under high income + huge W-4 Step 4(c)', () => {
  const schedule = generateAnnualPaySchedule(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      annualSalary: 240000,
      payFrequency: 'biweekly',
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      w4: {
        step2MultipleJobs: false,
        step3DependentsCredit: 0,
        step4aOtherIncome: 0,
        step4bDeductions: 0,
        step4cExtraWithholdingPerPeriod: 9000,
      },
    })
  );

  for (const p of schedule.periods) {
    assert.ok(p.netPay >= 0, `Period ${p.periodNumber} netPay negative: ${p.netPay}`);
    const recomputed = round2(
      p.gross -
        p.preTaxBenefits -
        p.preTaxRetirement -
        p.federalTax -
        p.socialSecurity -
        p.medicare -
        p.additionalMedicare -
        p.stateTax -
        p.localTax -
        p.mandatoryPrograms -
        p.postTax
    );
    assert.ok(
      Math.abs(recomputed - p.netPay) <= 0.02,
      `Period ${p.periodNumber} mismatch: recomputed=${recomputed}, netPay=${p.netPay}`
    );
  }
});

test('Regression P2 #3: YTD remainingPayPeriods is clamped to active payFrequency periodsPerYear in engine and permalink decoder', () => {
  const baseYtd = {
    ytdEmployerSsTaxableWages: 0,
    ytdEmployerMedicareTaxableWages: 0,
    ytdEmployerSsWithheld: 0,
    ytdEmployerMedicareWithheld: 0,
    ytdAllEmployersGrossTaxableIncome: 120000,
    ytdFedWithheld: 20000,
    ytdStateWithheld: 8000,
    ytdBonusWages: 0,
  };
  const monthlyOverflow = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      stateCode: 'CA',
      annualSalary: 120000,
      payFrequency: 'monthly',
      ytd: { ...baseYtd, remainingPayPeriods: 40 },
    })
  );
  const monthlyMax = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      stateCode: 'CA',
      annualSalary: 120000,
      payFrequency: 'monthly',
      ytd: { ...baseYtd, remainingPayPeriods: 12 },
    })
  );
  assert.deepEqual(monthlyOverflow.ytdReconciliation, monthlyMax.ytdReconciliation);

  const decodedMonthly = decodeWorkbenchQuery('?st=CA&freq=monthly&yall=120000&yrem=40', 'CA');
  assert.equal(decodedMonthly.patch.ytd?.remainingPayPeriods, 12);
});

test('Regression P2 #4: Annual (1/yr) Paycheck Schedule honors input.payDate for date-versioned local tax rates', () => {
  const preJulyInput = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'PA',
    localId: 'PA_PHILA_RES',
    payDate: '2026-03-15',
    payFrequency: 'annual',
    annualSalary: 100000,
    section125Annual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
  });
  const whPre = calculatePayrollWithholding(preJulyInput);
  const schedPre = generateAnnualPaySchedule(preJulyInput);
  assert.equal(schedPre.periods.length, 1);
  assert.equal(whPre.localTaxPeriod, 3740);
  assert.equal(schedPre.periods[0].localTax, 3740);

  const postJulyInput = { ...preJulyInput, payDate: '2026-07-15' };
  const schedPost = generateAnnualPaySchedule(postJulyInput);
  assert.equal(schedPost.periods[0].localTax, 3735);
});

test('Regression P3 #7 & #8: Period reverse permalink keeps 2 decimals and OBBBA tips-only state conformity works independently', () => {
  const q = encodeWorkbenchQuery(
    createDefaultPaycheckInput({ stateCode: 'TX', payFrequency: 'biweekly' }),
    'withholding',
    'reverse',
    { targetNetAmount: 3269.23, targetBasis: 'period' }
  );
  assert.ok(q.includes('tnet=3269.23'), `Expected decimal tnet in ${q}`);
  const dec = decodeWorkbenchQuery(q, 'TX');
  assert.equal(dec.targetNetAmount, 3269.23);
  assert.equal(dec.targetBasis, 'period');

  // OBBBA tips-only deduction conforms in CO (reduces state tax) and does not conform in GA
  const coBase = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      stateCode: 'CO',
      annualSalary: 90000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      obbbaTipDeduction: 0,
    })
  );
  const coTips = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      stateCode: 'CO',
      annualSalary: 90000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      obbbaTipDeduction: 10000,
    })
  );
  assert.ok(coTips.stateIncomeTaxAnnual < coBase.stateIncomeTaxAnnual);

  const gaBase = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      stateCode: 'GA',
      annualSalary: 90000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      obbbaTipDeduction: 0,
    })
  );
  const gaTips = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      stateCode: 'GA',
      annualSalary: 90000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      obbbaTipDeduction: 10000,
    })
  );
  assert.equal(gaTips.stateIncomeTaxAnnual, gaBase.stateIncomeTaxAnnual);
  assert.ok(gaTips.conformityNotes.length > 0);
});

test('Regression: AnnualScheduleTable milestone filter never traps schedule when milestones disappear or periodsPerYear <= 12', () => {
  const highBiweekly = generateAnnualPaySchedule(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      annualSalary: 240000,
      payFrequency: 'biweekly',
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  assert.equal(canFilterScheduleMilestones(highBiweekly), true);
  const filteredHigh = selectVisibleSchedulePeriods(highBiweekly, true);
  assert.ok(filteredHigh.length > 2 && filteredHigh.length < 26);

  // Drop salary below caps (0 milestones) -> must show all 26 checks even if onlyMilestones was true
  const lowBiweekly = generateAnnualPaySchedule(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      annualSalary: 85000,
      payFrequency: 'biweekly',
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  assert.equal(lowBiweekly.milestones.length, 0);
  assert.equal(canFilterScheduleMilestones(lowBiweekly), false);
  assert.equal(selectVisibleSchedulePeriods(lowBiweekly, true).length, 26);

  // Switch high salary to Monthly (12/yr) -> filter hidden, must show all 12 checks
  const highMonthly = generateAnnualPaySchedule(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      annualSalary: 240000,
      payFrequency: 'monthly',
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  assert.ok(highMonthly.milestones.length > 0);
  assert.equal(canFilterScheduleMilestones(highMonthly), false);
  assert.equal(selectVisibleSchedulePeriods(highMonthly, true).length, 12);
});

test('Regression: YTD Multi-Employer Reconciliation tracks hasFedWithholdingData & hasStateWithholdingData accurately', () => {
  // All-employers gross only (no YTD Fed/State withheld, 0 remaining periods) -> Excess SS credit valid, but Fed/State refund projections gated off
  const grossOnly = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'CA',
      annualSalary: 120000,
      ytd: {
        ytdEmployerSsTaxableWages: 0,
        ytdEmployerMedicareTaxableWages: 0,
        ytdEmployerSsWithheld: 0,
        ytdEmployerMedicareWithheld: 0,
        ytdAllEmployersGrossTaxableIncome: 220000,
        ytdFedWithheld: 0,
        ytdStateWithheld: 0,
        ytdBonusWages: 0,
      },
    })
  );
  assert.ok(grossOnly.ytdReconciliation);
  assert.ok(grossOnly.ytdReconciliation.projectedExcessSsCredit > 0);
  assert.equal(grossOnly.ytdReconciliation.hasFedWithholdingData, false);
  assert.equal(grossOnly.ytdReconciliation.hasStateWithholdingData, false);

  // Fed withheld entered in CA without State withheld -> Fed true, State false
  const fedOnlyCA = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'CA',
      annualSalary: 120000,
      ytd: {
        ytdEmployerSsTaxableWages: 0,
        ytdEmployerMedicareTaxableWages: 0,
        ytdEmployerSsWithheld: 0,
        ytdEmployerMedicareWithheld: 0,
        ytdAllEmployersGrossTaxableIncome: 220000,
        ytdFedWithheld: 25000,
        ytdStateWithheld: 0,
        ytdBonusWages: 0,
      },
    })
  );
  assert.equal(fedOnlyCA.ytdReconciliation?.hasFedWithholdingData, true);
  assert.equal(fedOnlyCA.ytdReconciliation?.hasStateWithholdingData, false);

  // Fed withheld entered in TX (0% state tax) -> both true
  const fedOnlyTX = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      annualSalary: 120000,
      ytd: {
        ytdEmployerSsTaxableWages: 0,
        ytdEmployerMedicareTaxableWages: 0,
        ytdEmployerSsWithheld: 0,
        ytdEmployerMedicareWithheld: 0,
        ytdAllEmployersGrossTaxableIncome: 220000,
        ytdFedWithheld: 25000,
        ytdStateWithheld: 0,
        ytdBonusWages: 0,
      },
    })
  );
  assert.equal(fedOnlyTX.ytdReconciliation?.hasFedWithholdingData, true);
  assert.equal(fedOnlyTX.ytdReconciliation?.hasStateWithholdingData, true);

  // Full remaining year entered (remainingPayPeriods === periodsPerYear) -> both true
  const fullRemaining = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'CA',
      payFrequency: 'biweekly',
      annualSalary: 120000,
      ytd: {
        remainingPayPeriods: 26,
        ytdEmployerSsTaxableWages: 0,
        ytdEmployerMedicareTaxableWages: 0,
        ytdEmployerSsWithheld: 0,
        ytdEmployerMedicareWithheld: 0,
        ytdAllEmployersGrossTaxableIncome: 120000,
        ytdFedWithheld: 0,
        ytdStateWithheld: 0,
        ytdBonusWages: 0,
      },
    })
  );
  assert.equal(fullRemaining.ytdReconciliation?.hasFedWithholdingData, true);
  assert.equal(fullRemaining.ytdReconciliation?.hasStateWithholdingData, true);
});

test('Regression: resolveModeSwitchSearch re-encodes live state after Share and strips reverse-only params', () => {
  const liveNyInput = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'NY',
    annualSalary: 220000,
  });

  // Normal browsing without scenario params -> minimal mode query
  assert.equal(resolveModeSwitchSearch('', 'verify', liveNyInput, 'withholding', 'CA'), '?mode=verify');
  assert.equal(resolveModeSwitchSearch('?mode=verify', 'stub', liveNyInput, 'withholding', 'CA'), '');

  // After Share with old TX $180K params, switching to Verify Stub re-encodes live NY $220K
  const staleTxShare = '?y=2026&st=TX&fs=single&freq=biweekly&eng=withholding&sal=180000&s125=0&k401=0';
  const updatedSearch = resolveModeSwitchSearch(
    staleTxShare,
    'verify',
    liveNyInput,
    'withholding',
    'CA'
  );
  const parsed = decodeWorkbenchQuery(updatedSearch, 'CA');
  assert.equal(parsed.workbenchMode, 'verify');
  assert.equal(parsed.patch.stateCode, 'NY');
  assert.equal(parsed.patch.annualSalary, 220000);

  // Leaving Net-to-Gross reverse mode drops tnet and tbas from shared URL
  const reverseShare =
    '?mode=reverse&y=2026&st=NY&fs=single&freq=biweekly&eng=withholding&tnet=140000&tbas=annual&sal=220000&s125=0&k401=0';
  const backToStub = resolveModeSwitchSearch(
    reverseShare,
    'stub',
    liveNyInput,
    'withholding',
    'CA',
    { targetNetAmount: 140000, targetBasis: 'annual' }
  );
  assert.ok(!backToStub.includes('tnet='), `Unexpected tnet in ${backToStub}`);
  assert.ok(!backToStub.includes('tbas='), `Unexpected tbas in ${backToStub}`);
  assert.ok(!backToStub.includes('mode='), `Unexpected mode in ${backToStub}`);
  assert.ok(backToStub.includes('st=NY') && backToStub.includes('sal=220000'));
});

test('Regression: decodeWorkbenchQuery aligns taxYear and payDate year bidirectionally', () => {
  // Explicit y=2026 overrides dt=2027-03-15 year prefix
  const mismatch2026 = decodeWorkbenchQuery('?y=2026&dt=2027-03-15', 'PA');
  assert.equal(mismatch2026.patch.taxYear, 2026);
  assert.equal(mismatch2026.patch.payDate, '2026-03-15');

  // Explicit y=2027 overrides dt=2026-06-15 year prefix
  const mismatch2027 = decodeWorkbenchQuery('?y=2027&dt=2026-06-15', 'PA');
  assert.equal(mismatch2027.patch.taxYear, 2027);
  assert.equal(mismatch2027.patch.payDate, '2027-06-15');

  // dt=2027-03-15 without y derives taxYear=2027
  const dtOnly2027 = decodeWorkbenchQuery('?dt=2027-03-15', 'PA');
  assert.equal(dtOnly2027.patch.taxYear, 2027);
  assert.equal(dtOnly2027.patch.payDate, '2027-03-15');

  // dt=2026-03-15 without y derives taxYear=2026
  const dtOnly2026 = decodeWorkbenchQuery('?dt=2026-03-15', 'PA');
  assert.equal(dtOnly2026.patch.taxYear, 2026);
  assert.equal(dtOnly2026.patch.payDate, '2026-03-15');

  // Missing dt defaults to 2027-02-15 for 2027 and 2026-07-15 for 2026
  const missingDt2027 = decodeWorkbenchQuery('?y=2027&st=TX&sal=180000', 'CA');
  assert.equal(missingDt2027.patch.taxYear, 2027);
  assert.equal(missingDt2027.patch.payDate, '2027-02-15');

  const missingDt2026 = decodeWorkbenchQuery('?y=2026&st=TX&sal=180000', 'CA');
  assert.equal(missingDt2026.patch.taxYear, 2026);
  assert.equal(missingDt2026.patch.payDate, '2026-07-15');
});




