import { getFederalRules } from '../tax/federal';
import type { FilingStatus, PayFrequency, StateCode, SupportedTaxYear } from '../tax/types';
import { calculateAnnualTaxLiability, calculatePayrollWithholding } from './engines';
import { createDefaultPaycheckInput, getPeriodsPerYear, round2 } from './helpers';

export interface W4PlannerInput {
  taxYear: SupportedTaxYear;
  stateCode: StateCode;
  localId?: string;
  filingStatus: FilingStatus;
  payFrequency: PayFrequency;
  annualSalary: number;
  expectedBonusAnnual: number;
  preTaxSection125Annual: number;
  hsaAnnual: number;
  hsaCoverage: 'self' | 'family';
  preTax401kAnnual: number;
  otherIncomeStep4a: number;
  extraDeductionsStep4b: number;
  qualifyingChildrenUnder17: number;
  otherDependents: number;
  hasMultipleJobsStep2c: boolean;
  currentStep3Credits: number;
  currentStep4aOtherIncome: number;
  currentStep4bDeductions: number;
  currentStep4cExtraPerCheck: number;
  ytdFedWithheld: number;
  remainingPayPeriods: number;
  targetRefundAmount: number;
}

export interface W4PlannerResult {
  taxYear: SupportedTaxYear;
  periodsPerYear: number;
  remainingPayPeriods: number;
  childTaxCreditPerChild: number;
  grossChildAndDependentCredits: number;
  allowableStep3Credits: number;
  ctcPhaseoutReduction: number;
  projectedAnnualFederalTax: number;
  marginalFederalRate: number;
  bonusFederalWithholding: number;
  currentPeriodFedWithholding: number;
  currentFullYearFedWithholding: number;
  currentProjectedRefundOrDue: number;
  recommendedStep2c: boolean;
  recommendedStep3Credits: number;
  recommendedStep4aOtherIncome: number;
  recommendedStep4bDeductions: number;
  recommendedStep4cExtraPerCheck: number;
  recommendedPeriodFedWithholding: number;
  recommendedFullYearFedWithholding: number;
  recommendedProjectedRefundOrDue: number;
  perCheckCashDelta: number;
  actionSummary: string;
  guidanceNotes: string[];
}

export function createDefaultW4Input(
  overrides: Partial<W4PlannerInput> = {}
): W4PlannerInput {
  const taxYear: SupportedTaxYear = overrides.taxYear ?? 2027;
  const payFrequency: PayFrequency = overrides.payFrequency ?? 'biweekly';
  const periods = getPeriodsPerYear(payFrequency);
  return {
    taxYear,
    stateCode: 'TX',
    localId: 'TX_NONE',
    filingStatus: 'single',
    payFrequency,
    annualSalary: 115000,
    expectedBonusAnnual: 15000,
    preTaxSection125Annual: 2400,
    hsaAnnual: 0,
    hsaCoverage: 'self',
    preTax401kAnnual: 10000,
    otherIncomeStep4a: 4000,
    extraDeductionsStep4b: 0,
    qualifyingChildrenUnder17: 0,
    otherDependents: 0,
    hasMultipleJobsStep2c: false,
    currentStep3Credits: 0,
    currentStep4aOtherIncome: 0,
    currentStep4bDeductions: 0,
    currentStep4cExtraPerCheck: 0,
    ytdFedWithheld: 0,
    remainingPayPeriods: periods,
    targetRefundAmount: 0,
    ...overrides,
  };
}

function clampNonNegative(v: number, max = 50_000_000): number {
  if (!Number.isFinite(v) || v <= 0) return 0;
  return Math.min(max, v);
}

/**
 * Deterministic Form W-4 planner reconciling IRS Pub 15-T payroll withholding
 * against IRS Rev. Proc. 2025-32 (2026) / 2026-35 (2027) annual federal tax liability.
 */
export function calculateW4Plan(rawInput: W4PlannerInput): W4PlannerResult {
  const fed = getFederalRules(rawInput.taxYear);
  const periodsPerYear = getPeriodsPerYear(rawInput.payFrequency);
  const remainingPayPeriods = Math.max(
    1,
    Math.min(periodsPerYear, Math.round(rawInput.remainingPayPeriods || periodsPerYear))
  );
  const payDate = rawInput.taxYear === 2027 ? '2027-02-15' : '2026-07-15';

  const annualSalary = clampNonNegative(rawInput.annualSalary);
  const expectedBonusAnnual = clampNonNegative(rawInput.expectedBonusAnnual);
  const preTaxSection125Annual = clampNonNegative(rawInput.preTaxSection125Annual);
  const hsaAnnual = clampNonNegative(rawInput.hsaAnnual);
  const preTax401kAnnual = clampNonNegative(rawInput.preTax401kAnnual);
  const otherIncomeStep4a = clampNonNegative(rawInput.otherIncomeStep4a);
  const extraDeductionsStep4b = clampNonNegative(rawInput.extraDeductionsStep4b);
  const qualifyingChildren = Math.max(0, Math.min(20, Math.floor(rawInput.qualifyingChildrenUnder17 || 0)));
  const otherDependents = Math.max(0, Math.min(20, Math.floor(rawInput.otherDependents || 0)));
  const currentStep3Credits = clampNonNegative(rawInput.currentStep3Credits);
  const currentStep4aOtherIncome = clampNonNegative(rawInput.currentStep4aOtherIncome);
  const currentStep4bDeductions = clampNonNegative(rawInput.currentStep4bDeductions);
  const currentStep4cExtraPerCheck = clampNonNegative(rawInput.currentStep4cExtraPerCheck);
  const ytdFedWithheld = clampNonNegative(rawInput.ytdFedWithheld);
  const targetRefundAmount = clampNonNegative(rawInput.targetRefundAmount, 250_000);

  // 1. Child Tax Credit & Credit for Other Dependents (with statutory $200K / $400K MAGI phase-out)
  const childTaxCreditPerChild = fed.childTaxCredit.maxAmount;
  const grossChildAndDependentCredits = qualifyingChildren * childTaxCreditPerChild + otherDependents * 500;
  const estimatedAgi = Math.max(
    0,
    annualSalary +
      expectedBonusAnnual +
      otherIncomeStep4a -
      Math.min(preTaxSection125Annual, annualSalary) -
      Math.min(hsaAnnual, annualSalary) -
      Math.min(preTax401kAnnual, annualSalary)
  );
  const ctcThreshold = rawInput.filingStatus === 'mfj' ? 400_000 : 200_000;
  const ctcExcessUnits =
    estimatedAgi > ctcThreshold ? Math.ceil((estimatedAgi - ctcThreshold) / 1000) : 0;
  const ctcPhaseoutReduction = Math.min(grossChildAndDependentCredits, ctcExcessUnits * 50);
  const allowableStep3Credits = Math.max(0, grossChildAndDependentCredits - ctcPhaseoutReduction);

  // 2. Projected Annual Federal Tax Liability (includes regular salary + bonus + other income)
  const annualInput = createDefaultPaycheckInput({
    taxYear: rawInput.taxYear,
    payDate,
    stateCode: rawInput.stateCode,
    localId: rawInput.localId,
    filingStatus: rawInput.filingStatus,
    payFrequency: rawInput.payFrequency,
    payMode: 'salary',
    annualSalary: annualSalary + expectedBonusAnnual,
    section125Annual: preTaxSection125Annual,
    hsaAnnual,
    hsaCoverage: rawInput.hsaCoverage,
    retirement401k403b: {
      annualContribution: preTax401kAnnual,
      ytdAmount: 0,
      ageBracket: 'under50',
    },
    w4: {
      step2MultipleJobs: false,
      step3DependentsCredit: allowableStep3Credits,
      step4aOtherIncome: otherIncomeStep4a,
      step4bDeductions: extraDeductionsStep4b,
      step4cExtraWithholdingPerPeriod: 0,
    },
  });
  const annualResult = calculateAnnualTaxLiability(annualInput);
  const projectedAnnualFederalTax = annualResult.federalIncomeTaxAnnual;

  // 3. Supplemental flat federal withholding on expected bonus (22% <= $1M, 37% > $1M)
  const flatTierAmount = Math.min(expectedBonusAnnual, 1_000_000);
  const highTierAmount = Math.max(0, expectedBonusAnnual - 1_000_000);
  const bonusFederalWithholding = round2(flatTierAmount * 0.22 + highTierAmount * 0.37);

  // 4. Current Payroll Withholding baseline
  const basePayrollTemplate = createDefaultPaycheckInput({
    taxYear: rawInput.taxYear,
    payDate,
    stateCode: rawInput.stateCode,
    localId: rawInput.localId,
    filingStatus: rawInput.filingStatus,
    payFrequency: rawInput.payFrequency,
    payMode: 'salary',
    annualSalary,
    section125Annual: preTaxSection125Annual,
    hsaAnnual,
    hsaCoverage: rawInput.hsaCoverage,
    retirement401k403b: {
      annualContribution: preTax401kAnnual,
      ytdAmount: 0,
      ageBracket: 'under50',
    },
    w4: {
      step2MultipleJobs: rawInput.hasMultipleJobsStep2c,
      step3DependentsCredit: currentStep3Credits,
      step4aOtherIncome: currentStep4aOtherIncome,
      step4bDeductions: currentStep4bDeductions,
      step4cExtraWithholdingPerPeriod: currentStep4cExtraPerCheck,
    },
  });
  const currentPayroll = calculatePayrollWithholding(basePayrollTemplate);
  const currentPeriodFedWithholding = currentPayroll.federalIncomeTaxPeriod;
  const currentFullYearFedWithholding = round2(
    ytdFedWithheld + currentPeriodFedWithholding * remainingPayPeriods + bonusFederalWithholding
  );
  const currentProjectedRefundOrDue = round2(
    currentFullYearFedWithholding - projectedAnnualFederalTax
  );

  // 5. Recommended Form W-4 lines to achieve targetRefundAmount
  const desiredTotalWithholding = round2(Math.max(0, projectedAnnualFederalTax + targetRefundAmount));
  const neededRemainingWithholding = round2(
    desiredTotalWithholding - ytdFedWithheld - bonusFederalWithholding
  );

  const recommendedStep2c = rawInput.hasMultipleJobsStep2c;
  const recommendedStep4aOtherIncome = round2(otherIncomeStep4a);
  const recommendedStep4bDeductions = round2(extraDeductionsStep4b);

  // First evaluate recommended W-4 with exact Step 3 / 4(a) / 4(b) and $0 Step 4(c)
  const cleanRecBase = calculatePayrollWithholding({
    ...basePayrollTemplate,
    w4: {
      step2MultipleJobs: recommendedStep2c,
      step3DependentsCredit: allowableStep3Credits,
      step4aOtherIncome: recommendedStep4aOtherIncome,
      step4bDeductions: recommendedStep4bDeductions,
      step4cExtraWithholdingPerPeriod: 0,
    },
  });

  const cleanRemainingWithholding = round2(
    cleanRecBase.federalIncomeTaxPeriod * remainingPayPeriods
  );
  const residualGap = round2(neededRemainingWithholding - cleanRemainingWithholding);

  let recommendedStep3Credits = allowableStep3Credits;
  let recommendedStep4cExtraPerCheck = 0;

  if (residualGap > 1) {
    recommendedStep4cExtraPerCheck = round2(residualGap / remainingPayPeriods);
  } else if (residualGap < -1) {
    // Remaining checks would over-withhold even with clean Step 3/4(a)/4(b); add annualized Step 3 reduction
    const excessPerCheck = Math.abs(residualGap) / remainingPayPeriods;
    const maxReduciblePerCheck = cleanRecBase.federalIncomeTaxPeriod;
    const appliedReductionPerCheck = Math.min(excessPerCheck, maxReduciblePerCheck);
    recommendedStep3Credits = round2(
      allowableStep3Credits + appliedReductionPerCheck * periodsPerYear
    );
  }

  // Round-trip verify exact Pub 15-T withholding using the recommended W-4 entries
  const verifiedRecPayroll = calculatePayrollWithholding({
    ...basePayrollTemplate,
    w4: {
      step2MultipleJobs: recommendedStep2c,
      step3DependentsCredit: recommendedStep3Credits,
      step4aOtherIncome: recommendedStep4aOtherIncome,
      step4bDeductions: recommendedStep4bDeductions,
      step4cExtraWithholdingPerPeriod: recommendedStep4cExtraPerCheck,
    },
  });
  const recommendedPeriodFedWithholding = verifiedRecPayroll.federalIncomeTaxPeriod;
  const recommendedFullYearFedWithholding = round2(
    ytdFedWithheld + recommendedPeriodFedWithholding * remainingPayPeriods + bonusFederalWithholding
  );
  const recommendedProjectedRefundOrDue = round2(
    recommendedFullYearFedWithholding - projectedAnnualFederalTax
  );
  const perCheckCashDelta = round2(
    currentPeriodFedWithholding - recommendedPeriodFedWithholding
  );

  // Build crisp guidance notes
  const guidanceNotes: string[] = [];
  if (expectedBonusAnnual > 0 && annualResult.marginalFederalRate > 0.22) {
    guidanceNotes.push(
      `Your ${(annualResult.marginalFederalRate * 100).toFixed(0)}% marginal federal bracket exceeds the 22% statutory bonus withholding rate, creating an upfront tax shortfall that Step 4(c) covers.`
    );
  } else if (expectedBonusAnnual > 0 && annualResult.marginalFederalRate < 0.22) {
    guidanceNotes.push(
      `Because bonuses withhold at 22% flat while your marginal bracket is ${(annualResult.marginalFederalRate * 100).toFixed(0)}%, bonus checks tend to over-withhold unless offset via Step 3.`
    );
  }
  if (ctcPhaseoutReduction > 0) {
    guidanceNotes.push(
      `Child Tax Credit phases down by $${ctcPhaseoutReduction.toLocaleString()} because estimated AGI exceeds $${ctcThreshold.toLocaleString()} (${rawInput.filingStatus.toUpperCase()}).`
    );
  }
  if (remainingPayPeriods < periodsPerYear) {
    guidanceNotes.push(
      `Mid-year calibration spreads your remaining federal tax balance over ${remainingPayPeriods} remaining paychecks; submit a fresh Form W-4 next January so temporary Step 3 or 4(c) adjustments reset.`
    );
  }
  if (rawInput.hasMultipleJobsStep2c) {
    guidanceNotes.push(
      'Step 2(c) is checked (splitting standard deduction and tax brackets in half). Ensure BOTH jobs or both spouses check Step 2(c) when incomes are roughly similar.'
    );
  }

  let actionSummary = 'Your current W-4 withholding is already within $25 of your target.';
  if (recommendedStep4cExtraPerCheck > 0) {
    actionSummary = `Enter $${recommendedStep4cExtraPerCheck.toFixed(2)} on Form W-4 Line 4(c) (Extra Withholding per paycheck) across your remaining ${remainingPayPeriods} pay periods.`;
  } else if (recommendedStep3Credits > allowableStep3Credits + 1) {
    actionSummary = `Enter $${Math.round(recommendedStep3Credits).toLocaleString()} on Form W-4 Step 3 to stop over-withholding and raise take-home pay by $${Math.max(0, perCheckCashDelta).toFixed(2)} per paycheck.`;
  } else if (Math.abs(currentProjectedRefundOrDue - targetRefundAmount) > 25) {
    actionSummary = `Update Form W-4 Step 3 ($${Math.round(recommendedStep3Credits).toLocaleString()}), Step 4(a) ($${Math.round(recommendedStep4aOtherIncome).toLocaleString()}), and Step 4(b) ($${Math.round(recommendedStep4bDeductions).toLocaleString()}) with $0 on Line 4(c).`;
  }

  return {
    taxYear: rawInput.taxYear,
    periodsPerYear,
    remainingPayPeriods,
    childTaxCreditPerChild,
    grossChildAndDependentCredits,
    allowableStep3Credits,
    ctcPhaseoutReduction,
    projectedAnnualFederalTax,
    marginalFederalRate: annualResult.marginalFederalRate,
    bonusFederalWithholding,
    currentPeriodFedWithholding,
    currentFullYearFedWithholding,
    currentProjectedRefundOrDue,
    recommendedStep2c,
    recommendedStep3Credits,
    recommendedStep4aOtherIncome,
    recommendedStep4bDeductions,
    recommendedStep4cExtraPerCheck,
    recommendedPeriodFedWithholding,
    recommendedFullYearFedWithholding,
    recommendedProjectedRefundOrDue,
    perCheckCashDelta,
    actionSummary,
    guidanceNotes,
  };
}
