import { getStateConformity } from '../tax/conformity';
import { getFederalRules } from '../tax/federal';
import { getLocalOptionById, resolveEffectiveLocalRate } from '../tax/locals';
import { getStateRules } from '../tax/states';
import type { FederalTaxRules, FilingStatus, PayFrequency, StateCode } from '../tax/types';
import { calculateAnnualTaxLiability, calculatePayrollWithholding } from './engines';
import { createDefaultPaycheckInput, getPeriodsPerYear, round2 } from './helpers';

/**
 * Computes marginal FICA (6.2% SS up to wage cap + 1.45% Medicare + 0.9% Additional Medicare
 * above filing-status threshold) on supplemental earnings stacked at the top of annual MAGI.
 */
function computeMarginalFicaOnEarnings(
  earnings: number,
  annualMagi: number,
  filingStatus: FilingStatus,
  fed: FederalTaxRules
): number {
  const amt = Math.max(0, earnings);
  if (amt === 0) return 0;
  const topWages = Math.max(Math.max(0, annualMagi), amt);
  const baseWages = Math.max(0, topWages - amt);

  const ssCap = fed.fica.socialSecurityWageCap;
  const ssTaxable = Math.max(0, Math.min(topWages, ssCap) - Math.min(baseWages, ssCap));
  const ssTax = ssTaxable * fed.fica.socialSecurityRate;

  const medTax = amt * fed.fica.medicareRate;

  const addMedThreshold = fed.fica.additionalMedicareAnnualThreshold[filingStatus];
  const addMedTaxable = Math.max(
    0,
    Math.max(0, topWages - addMedThreshold) - Math.max(0, baseWages - addMedThreshold)
  );
  const addMedTax = addMedTaxable * fed.fica.additionalMedicareRate;

  return round2(ssTax + medTax + addMedTax);
}

/**
 * Computes marginal IRS Schedule SE self-employment tax (12.4% SS up to wage cap + 2.9% Medicare
 * on 92.35% of net earnings, plus 0.9% Additional Medicare above filing-status threshold).
 */
function computeMarginalSelfEmploymentTaxOnEarnings(
  earnings: number,
  annualMagi: number,
  filingStatus: FilingStatus,
  fed: FederalTaxRules
): number {
  const amt = Math.max(0, earnings);
  if (amt === 0) return 0;
  const seFactor = 0.9235;
  const topNetEarnings = Math.max(Math.max(0, annualMagi), amt) * seFactor;
  const baseNetEarnings = Math.max(0, Math.max(Math.max(0, annualMagi), amt) - amt) * seFactor;
  const incrementalNetEarnings = amt * seFactor;

  const ssCap = fed.fica.socialSecurityWageCap;
  const ssTaxable = Math.max(
    0,
    Math.min(topNetEarnings, ssCap) - Math.min(baseNetEarnings, ssCap)
  );
  const ssTax = ssTaxable * (fed.fica.socialSecurityRate * 2);

  const medTax = incrementalNetEarnings * (fed.fica.medicareRate * 2);

  const addMedThreshold = fed.fica.additionalMedicareAnnualThreshold[filingStatus];
  const addMedTaxable = Math.max(
    0,
    Math.max(0, topNetEarnings - addMedThreshold) - Math.max(0, baseNetEarnings - addMedThreshold)
  );
  const addMedTax = addMedTaxable * fed.fica.additionalMedicareRate;

  return round2(ssTax + medTax + addMedTax);
}

export interface OvertimeDeductionInput {
  taxYear: number;
  filingStatus: FilingStatus;
  stateCode: StateCode;
  magi: number;
  /** FLSA Section 7 eligibility checkbox */
  isFlsaSection7Eligible: boolean;
  /** 'box12_tt' direct input OR derived from total overtime pay at 1.5x (÷3) or 2.0x (÷4) */
  inputMode: 'box12_tt' | 'total_1_5x' | 'total_2_0x';
  amountEntered: number;
}

export interface OvertimeDeductionResult {
  eligible: boolean;
  ineligibilityReason?: string;
  qualifiedOvertimeHalfPremium: number;
  statutoryCap: number;
  prePhaseoutDeduction: number;
  magiThreshold: number;
  magiExcess: number;
  phaseoutReductionSteps: number;
  phaseoutReductionAmount: number;
  allowableFederalDeduction: number;
  estimatedFederalTaxSavings: number;
  estimatedStateTaxSavings: number;
  estimatedTotalTaxSavings: number;
  ficaTaxOnOvertime: number;
  stateConforms: boolean;
  stateConformityNote: string;
}

/**
 * OBBBA Qualified Overtime Deduction (Notice 2025-69 / Schedule 1-A / IRC § 225)
 * - Eligible only if FLSA Section 7 qualified AND filing status !== MFS
 * - Qualified overtime = FLSA 0.5x premium only (W-2 Box 12 Code TT, or total 1.5x OT ÷ 3, or 2.0x OT ÷ 4)
 * - Cap: $12,500 (Single/HoH) / $25,000 (MFJ)
 * - Phase-out: $100 reduction per $1,000 of MAGI exceeding $150,000 (Single/HoH) or $300,000 (MFJ)
 *   Zeroes out max cap at $275,000 (Single) / $550,000 (MFJ).
 * - FICA (6.2% SS + 1.45% Medicare) still applies in full.
 */
export function calculateOvertimeDeduction(input: OvertimeDeductionInput): OvertimeDeductionResult {
  const fed = getFederalRules(input.taxYear);
  const conformity = getStateConformity(input.stateCode);

  const statutoryCap = input.filingStatus === 'mfj' ? 25000 : input.filingStatus === 'mfs' ? 0 : 12500;
  const magiThreshold = input.filingStatus === 'mfj' ? 300000 : 150000;

  let qualifiedOvertimeHalfPremium = 0;
  let totalOvertimeGrossForFica = 0;

  if (input.inputMode === 'box12_tt') {
    qualifiedOvertimeHalfPremium = Math.max(0, input.amountEntered);
    totalOvertimeGrossForFica = qualifiedOvertimeHalfPremium * 3; // Indicative 1.5x gross equivalent
  } else if (input.inputMode === 'total_1_5x') {
    totalOvertimeGrossForFica = Math.max(0, input.amountEntered);
    qualifiedOvertimeHalfPremium = round2(totalOvertimeGrossForFica / 3);
  } else {
    totalOvertimeGrossForFica = Math.max(0, input.amountEntered);
    qualifiedOvertimeHalfPremium = round2(totalOvertimeGrossForFica / 4);
  }

  const ficaTaxOnOvertime = computeMarginalFicaOnEarnings(
    totalOvertimeGrossForFica,
    input.magi,
    input.filingStatus,
    fed
  );

  if (input.filingStatus === 'mfs') {
    return {
      eligible: false,
      ineligibilityReason:
        'Married Filing Separately (MFS) returns are statutorily ineligible for the OBBBA qualified overtime deduction ($0 allowable).',
      qualifiedOvertimeHalfPremium,
      statutoryCap: 0,
      prePhaseoutDeduction: 0,
      magiThreshold,
      magiExcess: 0,
      phaseoutReductionSteps: 0,
      phaseoutReductionAmount: 0,
      allowableFederalDeduction: 0,
      estimatedFederalTaxSavings: 0,
      estimatedStateTaxSavings: 0,
      estimatedTotalTaxSavings: 0,
      ficaTaxOnOvertime,
      stateConforms: conformity.overtimeDeductionConforms,
      stateConformityNote: conformity.conformitySummary,
    };
  }

  if (!input.isFlsaSection7Eligible) {
    return {
      eligible: false,
      ineligibilityReason:
        'Only FLSA Section 7 required overtime premium compensation qualifies under Notice 2025-69. Exempt salaried bonuses or voluntary shift differentials do not qualify.',
      qualifiedOvertimeHalfPremium,
      statutoryCap,
      prePhaseoutDeduction: 0,
      magiThreshold,
      magiExcess: 0,
      phaseoutReductionSteps: 0,
      phaseoutReductionAmount: 0,
      allowableFederalDeduction: 0,
      estimatedFederalTaxSavings: 0,
      estimatedStateTaxSavings: 0,
      estimatedTotalTaxSavings: 0,
      ficaTaxOnOvertime,
      stateConforms: conformity.overtimeDeductionConforms,
      stateConformityNote: conformity.conformitySummary,
    };
  }

  const prePhaseoutDeduction = round2(Math.min(qualifiedOvertimeHalfPremium, statutoryCap));
  const magiExcess = Math.max(0, input.magi - magiThreshold);
  // Schedule 1-A discrete $1,000 step rounding: $100 reduction per $1,000 (or fraction thereof) over threshold
  const phaseoutReductionSteps = magiExcess > 0 ? Math.ceil(magiExcess / 1000) : 0;
  const phaseoutReductionAmount = phaseoutReductionSteps * 100;
  const allowableFederalDeduction = round2(
    Math.max(0, prePhaseoutDeduction - phaseoutReductionAmount)
  );

  // Compute exact federal & conforming state tax savings using Annual Tax Liability engine
  // Pass prePhaseoutDeduction so calculateAnnualTaxLiability applies MAGI phase-out exactly once.
  const baseAnnual = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: input.taxYear,
      filingStatus: input.filingStatus,
      stateCode: input.stateCode,
      annualSalary: input.magi,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      obbbaOvertimeDeduction: 0,
    })
  );
  const withDeduction = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: input.taxYear,
      filingStatus: input.filingStatus,
      stateCode: input.stateCode,
      annualSalary: input.magi,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      obbbaOvertimeDeduction: prePhaseoutDeduction,
    })
  );

  const estimatedFederalTaxSavings = round2(
    Math.max(0, baseAnnual.federalIncomeTaxAnnual - withDeduction.federalIncomeTaxAnnual)
  );
  const estimatedStateTaxSavings = round2(
    Math.max(0, baseAnnual.stateIncomeTaxAnnual - withDeduction.stateIncomeTaxAnnual)
  );
  const estimatedTotalTaxSavings = round2(estimatedFederalTaxSavings + estimatedStateTaxSavings);

  return {
    eligible: true,
    qualifiedOvertimeHalfPremium,
    statutoryCap,
    prePhaseoutDeduction,
    magiThreshold,
    magiExcess,
    phaseoutReductionSteps,
    phaseoutReductionAmount,
    allowableFederalDeduction,
    estimatedFederalTaxSavings,
    estimatedStateTaxSavings,
    estimatedTotalTaxSavings,
    ficaTaxOnOvertime,
    stateConforms: conformity.overtimeDeductionConforms,
    stateConformityNote: conformity.conformitySummary,
  };
}

export interface TipDeductionInput {
  taxYear: number;
  filingStatus: FilingStatus;
  stateCode: StateCode;
  magi: number;
  reportedVoluntaryTips: number;
  isQualifiedOccupation: boolean;
  isVoluntaryTipsConfirmed: boolean;
  isSelfEmployed: boolean;
  selfEmployedNetBusinessIncome: number;
}

export interface TipDeductionResult {
  eligible: boolean;
  ineligibilityReason?: string;
  statutoryCap: number;
  eligibleTipsAfterBusinessCap: number;
  magiThreshold: number;
  phaseoutReductionAmount: number;
  allowableFederalDeduction: number;
  estimatedFederalTaxSavings: number;
  estimatedStateTaxSavings: number;
  estimatedTotalTaxSavings: number;
  ficaTaxOnTips: number;
  payrollTaxType: 'w2_fica' | 'schedule_se';
  stateConforms: boolean;
  stateConformityNote: string;
}

/**
 * Returns true only when a Tip Deduction result can accurately be carried into the W-2
 * paycheck workbench (Schedule C self-employed earners owe 15.3% × 92.35% Schedule SE tax,
 * not 7.65% W-2 employee FICA, so they must not silently load into the W-2 estimator).
 */
export function canCarryTipsToW2Workbench(
  result: Pick<TipDeductionResult, 'eligible' | 'allowableFederalDeduction' | 'payrollTaxType'>
): boolean {
  return (
    result.eligible &&
    result.allowableFederalDeduction > 0 &&
    result.payrollTaxType === 'w2_fica'
  );
}

/**
 * OBBBA No Tax on Tips Deduction (IRS Final Regulations / Schedule 1-A)
 * - Qualified tipped occupation + voluntary tips only (excludes mandatory service charges/auto-gratuities)
 * - Self-employed deduction cannot exceed net business income
 * - Cap $25,000 (Single/HoH/MFJ); MFS is ineligible ($0)
 * - MAGI phase-out: $100 per $1,000 over $150,000 (Single/HoH) or $300,000 (MFJ)
 * - FICA (W-2) or Schedule SE self-employment tax (Schedule C) still applies in full.
 */
export function calculateTipDeduction(input: TipDeductionInput): TipDeductionResult {
  const fed = getFederalRules(input.taxYear);
  const conformity = getStateConformity(input.stateCode);
  const statutoryCap = input.filingStatus === 'mfs' ? 0 : 25000;
  const magiThreshold = input.filingStatus === 'mfj' ? 300000 : 150000;
  const tips = Math.max(0, input.reportedVoluntaryTips);
  const payrollTaxType: 'w2_fica' | 'schedule_se' = input.isSelfEmployed ? 'schedule_se' : 'w2_fica';
  const ficaTaxOnTips = input.isSelfEmployed
    ? computeMarginalSelfEmploymentTaxOnEarnings(tips, input.magi, input.filingStatus, fed)
    : computeMarginalFicaOnEarnings(tips, input.magi, input.filingStatus, fed);

  if (input.filingStatus === 'mfs') {
    return {
      eligible: false,
      ineligibilityReason:
        'Married Filing Separately (MFS) returns are ineligible for the OBBBA No Tax on Tips deduction ($0 allowable).',
      statutoryCap: 0,
      eligibleTipsAfterBusinessCap: 0,
      magiThreshold,
      phaseoutReductionAmount: 0,
      allowableFederalDeduction: 0,
      estimatedFederalTaxSavings: 0,
      estimatedStateTaxSavings: 0,
      estimatedTotalTaxSavings: 0,
      ficaTaxOnTips,
      payrollTaxType,
      stateConforms: conformity.tipDeductionConforms,
      stateConformityNote: conformity.conformitySummary,
    };
  }

  if (!input.isQualifiedOccupation) {
    return {
      eligible: false,
      ineligibilityReason:
        'Occupation must appear on the IRS Treasury list of occupations customarily and regularly receiving tips.',
      statutoryCap,
      eligibleTipsAfterBusinessCap: 0,
      magiThreshold,
      phaseoutReductionAmount: 0,
      allowableFederalDeduction: 0,
      estimatedFederalTaxSavings: 0,
      estimatedStateTaxSavings: 0,
      estimatedTotalTaxSavings: 0,
      ficaTaxOnTips,
      payrollTaxType,
      stateConforms: conformity.tipDeductionConforms,
      stateConformityNote: conformity.conformitySummary,
    };
  }

  if (!input.isVoluntaryTipsConfirmed) {
    return {
      eligible: false,
      ineligibilityReason:
        'Mandatory service charges (e.g., automatic 18% large-party gratuities) are regular wages and do not qualify as voluntary tips.',
      statutoryCap,
      eligibleTipsAfterBusinessCap: 0,
      magiThreshold,
      phaseoutReductionAmount: 0,
      allowableFederalDeduction: 0,
      estimatedFederalTaxSavings: 0,
      estimatedStateTaxSavings: 0,
      estimatedTotalTaxSavings: 0,
      ficaTaxOnTips,
      payrollTaxType,
      stateConforms: conformity.tipDeductionConforms,
      stateConformityNote: conformity.conformitySummary,
    };
  }

  const businessCappedTips = input.isSelfEmployed
    ? Math.min(tips, Math.max(0, input.selfEmployedNetBusinessIncome))
    : tips;

  const prePhaseout = Math.min(businessCappedTips, statutoryCap);
  const magiExcess = Math.max(0, input.magi - magiThreshold);
  const phaseoutReductionAmount = (magiExcess > 0 ? Math.ceil(magiExcess / 1000) : 0) * 100;
  const allowableFederalDeduction = round2(Math.max(0, prePhaseout - phaseoutReductionAmount));

  const baseAnnual = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: input.taxYear,
      filingStatus: input.filingStatus,
      stateCode: input.stateCode,
      annualSalary: input.magi,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      obbbaTipDeduction: 0,
    })
  );
  const withDeduction = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: input.taxYear,
      filingStatus: input.filingStatus,
      stateCode: input.stateCode,
      annualSalary: input.magi,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      obbbaTipDeduction: prePhaseout,
    })
  );

  const estimatedFederalTaxSavings = round2(
    Math.max(0, baseAnnual.federalIncomeTaxAnnual - withDeduction.federalIncomeTaxAnnual)
  );
  const estimatedStateTaxSavings = round2(
    Math.max(0, baseAnnual.stateIncomeTaxAnnual - withDeduction.stateIncomeTaxAnnual)
  );
  const estimatedTotalTaxSavings = round2(estimatedFederalTaxSavings + estimatedStateTaxSavings);

  return {
    eligible: true,
    statutoryCap,
    eligibleTipsAfterBusinessCap: round2(businessCappedTips),
    magiThreshold,
    phaseoutReductionAmount,
    allowableFederalDeduction,
    estimatedFederalTaxSavings,
    estimatedStateTaxSavings,
    estimatedTotalTaxSavings,
    ficaTaxOnTips,
    payrollTaxType,
    stateConforms: conformity.tipDeductionConforms,
    stateConformityNote: conformity.conformitySummary,
  };
}

export interface BonusWithholdingInput {
  taxYear: number;
  payDate: string;
  stateCode: StateCode;
  localId?: string;
  filingStatus: FilingStatus;
  /** Regular paycheck frequency used by the IRS Pub 15 § 7 Aggregate Method (defaults to biweekly) */
  payFrequency?: PayFrequency;
  regularAnnualSalary: number;
  bonusAmount: number;
  /** Cumulative YTD supplemental wages paid by this employer */
  ytdBonusWages: number;
  ytdEmployerSsTaxableWages: number;
  ytdEmployerMedicareTaxableWages: number;
  /** Optional pre-tax 401(k) deferral percentage applied to this bonus (0–100%, capped at IRS annual limit) */
  bonus401kPercent?: number;
  /** Precondition 1: Is bonus paid/identified separately from regular wages? */
  isSeparatelyStated: boolean;
  /** Precondition 3: Did employer withhold federal income tax from regular wages in current or prior calendar year? */
  hasRegularWageWithholdingInCurrentOrPriorYear: boolean;
}

export interface BonusWithholdingResult {
  flatMethodEligible: boolean;
  recommendedMethod: 'flat' | 'aggregate';
  preconditionAlerts: string[];
  /** Pre-tax 401(k) deferral withheld from the bonus (lowers federal & conforming state tax; FICA unchanged) */
  bonus401kDeferral: number;
  /** Reason the requested 401(k)% deferral was capped, if applicable */
  bonus401kCapReason?: 'irs_limit' | 'net_pay_floor';
  flatFederalWithholding: number;
  flatEffectiveFedRate: number;
  aggregateFederalWithholding: number;
  socialSecurityWithholding: number;
  medicareWithholding: number;
  additionalMedicareWithholding: number;
  /** Marginal annual state + local tax impact (used by Aggregate & year-end reconciliation) */
  stateAndLocalWithholding: number;
  /** State + local withholding applied under the Flat supplemental method (uses statutory state supplemental flat rates where applicable, e.g. CA 10.23%, NY 11.70%, OR 8.00%, CT 6.99%, MN 6.25%, OH 3.50%) */
  flatStateAndLocalWithholding: number;
  stateSupplementalNote?: string;
  mandatoryProgramWithholding: number;
  netBonusFlat: number;
  netBonusAggregate: number;
  annualActualFederalTaxImpact: number;
  expectedRefundOrDueFromFlat: number;
  expectedStateRefundOrDueFromFlat: number;
}

/**
 * Supplemental Wages / Bonus Withholding Calculator (IRS Pub 15 § 7)
 * Enforces ALL THREE mandatory Flat-Rate preconditions:
 * 1. Separately stated payment (`isSeparatelyStated`)
 * 2. Cumulative supplemental wages <= $1M -> 22%; excess over $1M -> mandatory 37%
 * 3. `hasRegularWageWithholdingInCurrentOrPriorYear` must be true for 22% Flat method;
 *    otherwise IRS Pub 15 requires Aggregate method!
 */
export function calculateBonusWithholding(input: BonusWithholdingInput): BonusWithholdingResult {
  const fed = getFederalRules(input.taxYear);
  const bonus = Math.max(0, input.bonusAmount);
  const ytdBonus = Math.max(0, input.ytdBonusWages);
  const preconditionAlerts: string[] = [];

  if (!input.isSeparatelyStated) {
    preconditionAlerts.push(
      'Bonus is combined with regular pay without separate identification — IRS Pub 15 requires the Aggregate method.'
    );
  }
  if (!input.hasRegularWageWithholdingInCurrentOrPriorYear) {
    preconditionAlerts.push(
      'No federal income tax was withheld from regular wages in the current or prior calendar year — IRS Pub 15 prohibits the optional 22% Flat method and requires the Aggregate method.'
    );
  }

  const flatMethodEligible =
    input.isSeparatelyStated && input.hasRegularWageWithholdingInCurrentOrPriorYear;
  const recommendedMethod: 'flat' | 'aggregate' = flatMethodEligible ? 'flat' : 'aggregate';

  // FICA on bonus respecting YTD employer SS/Medicare wages (401k does NOT reduce FICA!)
  const ssTaxable = Math.max(
    0,
    Math.min(bonus, fed.fica.socialSecurityWageCap - Math.max(0, input.ytdEmployerSsTaxableWages))
  );
  const socialSecurityWithholding = round2(ssTaxable * fed.fica.socialSecurityRate);
  const medicareWithholding = round2(bonus * fed.fica.medicareRate);

  const ytdMed = Math.max(0, input.ytdEmployerMedicareTaxableWages);
  const addMedThreshold = fed.fica.additionalMedicareWithholdingThreshold;
  const addMedTaxable = Math.max(
    0,
    Math.max(0, ytdMed + bonus - addMedThreshold) - Math.max(0, ytdMed - addMedThreshold)
  );
  const additionalMedicareWithholding = round2(addMedTaxable * fed.fica.additionalMedicareRate);

  // Mandatory state payroll insurance programs (CA SDI, WA PFML/Cares, NJ FLI/TDI, NY PFL, CO FAMLI, MA PFML, OR PLO, MN PFML, etc.)
  // Always evaluate wage caps strictly against explicit YTD employer wages (including $0 for early-year bonuses),
  // matching how Social Security and Additional Medicare withholding track employer YTD wages.
  const explicitYtdWages = Math.max(
    0,
    input.ytdEmployerSsTaxableWages,
    input.ytdEmployerMedicareTaxableWages
  );
  let mandatoryProgramWithholding = 0;
  if (bonus > 0) {
    const stateRules = getStateRules(input.stateCode, fed.taxYear);
    let ytdAwareMandatory = 0;
    for (const prog of stateRules.mandatoryPrograms) {
      let progCost = 0;
      if (prog.wageCap === null) {
        progCost = bonus * prog.employeeRate;
      } else {
        const remainingRoom = Math.max(0, prog.wageCap - explicitYtdWages);
        progCost = Math.min(bonus, remainingRoom) * prog.employeeRate;
      }
      if (prog.annualMaxWithholding !== undefined) {
        const priorEstWithheld =
          (prog.wageCap !== null ? Math.min(explicitYtdWages, prog.wageCap) : explicitYtdWages) *
          prog.employeeRate;
        const remainingDollarCap = Math.max(0, prog.annualMaxWithholding - priorEstWithheld);
        progCost = Math.min(progCost, remainingDollarCap);
      }
      ytdAwareMandatory = round2(ytdAwareMandatory + round2(progCost));
    }
    mandatoryProgramWithholding = ytdAwareMandatory;
  }

  const ficaAndMandatory = round2(
    socialSecurityWithholding +
      medicareWithholding +
      additionalMedicareWithholding +
      mandatoryProgramWithholding
  );

  const stateConformity = getStateConformity(input.stateCode);
  const threshold1M = fed.supplementalRates.threshold1M;
  const payFrequency: PayFrequency = input.payFrequency ?? 'biweekly';
  const periodsPerYear = getPeriodsPerYear(payFrequency);
  const localOpt = getLocalOptionById(input.localId, input.stateCode);
  const ncFlatRate = getStateRules('NC', fed.taxYear).flatRate ?? 0.0399;
  const ncSupplementalRate = Math.round((ncFlatRate + 0.001) * 10000) / 10000;

  const SIMPLE_STATUTORY_RATES: Partial<
    Record<StateCode, { rate: number; agency: string; extra?: string }>
  > = {
    OR: { rate: 0.08, agency: 'Oregon DOR' },
    CT: { rate: 0.0699, agency: 'Connecticut DRS' },
    MN: { rate: 0.0625, agency: 'Minnesota DOR' },
    SC: { rate: 0.06, agency: 'South Carolina DOR' },
    RI: { rate: 0.0599, agency: 'Rhode Island DOT' },
    NM: { rate: 0.059, agency: 'New Mexico TRD' },
    VA: { rate: 0.0575, agency: 'Virginia Dept. of Taxation' },
    KS: { rate: 0.05, agency: 'Kansas DOR' },
    ME: { rate: 0.05, agency: 'Maine Revenue Services' },
    MT: { rate: 0.05, agency: 'Montana DOR' },
    NE: { rate: 0.05, agency: 'Nebraska DOR' },
    OK: { rate: 0.0475, agency: 'Oklahoma Tax Commission' },
    NC: {
      rate: ncSupplementalRate,
      agency: 'North Carolina DOR',
      extra: ' (statutory flat rate + 0.10%)',
    },
    OH: { rate: 0.035, agency: 'Ohio Dept. of Taxation' },
  };

  // Pre-compute baseline checks independent of bonus 401(k) deferral
  const regularCheck = calculatePayrollWithholding(
    createDefaultPaycheckInput({
      taxYear: input.taxYear,
      payDate: input.payDate,
      stateCode: input.stateCode,
      localId: input.localId,
      filingStatus: input.filingStatus,
      payFrequency,
      annualSalary: input.regularAnnualSalary,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );

  const baseAnnual = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: input.taxYear,
      payDate: input.payDate,
      stateCode: input.stateCode,
      localId: input.localId,
      filingStatus: input.filingStatus,
      annualSalary: Math.max(0, input.regularAnnualSalary) + ytdBonus,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );

  const evaluateForDeferral = (deferral: number) => {
    const taxableFedBonus = round2(Math.max(0, bonus - deferral));
    const taxableStateBonus = stateConformity.traditional401kPreTaxConforms
      ? taxableFedBonus
      : bonus;

    const under1MPortion = Math.max(0, Math.min(taxableFedBonus, threshold1M - ytdBonus));
    const over1MPortion = Math.max(0, taxableFedBonus - under1MPortion);

    const flatFederalWithholding = round2(
      under1MPortion * fed.supplementalRates.flatRateUnder1M +
        over1MPortion * fed.supplementalRates.flatRateOver1M
    );
    const flatEffectiveFedRate = taxableFedBonus > 0 ? flatFederalWithholding / taxableFedBonus : 0;

    // Aggregate method (Pub 15 § 7): add under-$1M taxable bonus portion to one regular paycheck at the
    // selected pay frequency, and strictly enforce mandatory 37% federal withholding on any excess > $1M.
    const aggregateBaseBonus = over1MPortion > 0 ? under1MPortion : taxableFedBonus;
    const combinedCheck =
      aggregateBaseBonus > 0
        ? calculatePayrollWithholding(
            createDefaultPaycheckInput({
              taxYear: input.taxYear,
              payDate: input.payDate,
              stateCode: input.stateCode,
              localId: input.localId,
              filingStatus: input.filingStatus,
              payFrequency,
              annualSalary: input.regularAnnualSalary + aggregateBaseBonus * periodsPerYear,
              section125Annual: 0,
              retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
            })
          )
        : regularCheck;
    const aggregateUnder1MFed = Math.max(
      0,
      combinedCheck.federalIncomeTaxPeriod - regularCheck.federalIncomeTaxPeriod
    );
    const mandatoryOver1MFed = over1MPortion * fed.supplementalRates.flatRateOver1M;
    const aggregateFederalWithholding = round2(aggregateUnder1MFed + mandatoryOver1MFed);

    // Marginal annual state/local/mandatory + actual annual federal tax impact
    // Stack this bonus on top of regularAnnualSalary + prior YTD bonuses so marginal brackets & millionaire surtaxes are exact
    const withBonusAnnual = calculateAnnualTaxLiability(
      createDefaultPaycheckInput({
        taxYear: input.taxYear,
        payDate: input.payDate,
        stateCode: input.stateCode,
        localId: input.localId,
        filingStatus: input.filingStatus,
        annualSalary: Math.max(0, input.regularAnnualSalary) + ytdBonus + bonus,
        section125Annual: 0,
        retirement401k403b: { annualContribution: deferral, ytdAmount: 0 },
      })
    );

    const stateAndLocalWithholding = round2(
      Math.max(
        0,
        withBonusAnnual.stateIncomeTaxAnnual -
          baseAnnual.stateIncomeTaxAnnual +
          (withBonusAnnual.localTaxAnnual - baseAnnual.localTaxAnnual)
      )
    );

    // Statutory State Supplemental Flat Withholding rates (distinct from marginal annual brackets)
    let flatStateAndLocalWithholding = stateAndLocalWithholding;
    let stateSupplementalNote: string | undefined;
    if (bonus > 0) {
      const localDeltaAnnual = round2(
        Math.max(0, withBonusAnnual.localTaxAnnual - baseAnnual.localTaxAnnual)
      );

      if (input.stateCode === 'CA') {
        flatStateAndLocalWithholding = round2(taxableStateBonus * 0.1023);
        stateSupplementalNote =
          'California EDD mandates a 10.23% flat supplemental withholding rate on bonuses and stock options (reconciled against your actual CA bracket at filing).';
      } else if (input.stateCode === 'NY') {
        let nyLocalFlat = 0;
        let localLabel = '';
        if (localOpt.id === 'NY_NYC') {
          nyLocalFlat = round2(taxableStateBonus * 0.0425);
          localLabel = ' + 4.25% NYC supplemental';
        } else if (localOpt.id === 'NY_YONKERS_RES') {
          nyLocalFlat = round2(taxableStateBonus * 0.0195975);
          localLabel = ' + 1.95975% Yonkers Resident supplemental';
        } else if (localOpt.id === 'NY_YONKERS_NONRES') {
          nyLocalFlat = round2(bonus * resolveEffectiveLocalRate(localOpt, input.payDate));
          localLabel = ' + 0.50% Yonkers Non-Resident';
        }
        flatStateAndLocalWithholding = round2(taxableStateBonus * 0.117 + nyLocalFlat);
        stateSupplementalNote = `New York DTF uses an 11.70% statutory supplemental flat rate${localLabel} on separately paid bonuses (excess over actual NY tax is refunded on Form IT-201).`;
      } else if (input.stateCode === 'MD') {
        const countyRate = resolveEffectiveLocalRate(localOpt, input.payDate);
        const mdTotalRate = 0.065 + countyRate;
        flatStateAndLocalWithholding = round2(taxableStateBonus * mdTotalRate);
        stateSupplementalNote = `Maryland Comptroller supplemental withholding (HB 352) combines the 6.50% top state rate + ${(countyRate * 100).toFixed(2)}% ${localOpt.shortLabel} rate (${(mdTotalRate * 100).toFixed(2)}% combined).`;
      } else if (SIMPLE_STATUTORY_RATES[input.stateCode]) {
        const cfg = SIMPLE_STATUTORY_RATES[input.stateCode]!;
        flatStateAndLocalWithholding = round2(taxableStateBonus * cfg.rate + localDeltaAnnual);
        const localSuffix =
          localDeltaAnnual > 0 ? ` + ${localOpt.shortLabel} local tax` : '';
        stateSupplementalNote = `${cfg.agency} publishes a ${(cfg.rate * 100).toFixed(2)}% flat supplemental withholding rate${cfg.extra ?? ''}${localSuffix} on separately paid bonuses (reconciled against actual state tax at filing).`;
      }
    }

    const annualActualFederalTaxImpact = round2(
      Math.max(0, withBonusAnnual.federalIncomeTaxAnnual - baseAnnual.federalIncomeTaxAnnual)
    );
    const flatTotalOutflow = round2(
      deferral + flatFederalWithholding + flatStateAndLocalWithholding + ficaAndMandatory
    );
    const aggTotalOutflow = round2(
      deferral + aggregateFederalWithholding + stateAndLocalWithholding + ficaAndMandatory
    );

    return {
      under1MPortion,
      over1MPortion,
      flatFederalWithholding,
      flatEffectiveFedRate,
      aggregateFederalWithholding,
      stateAndLocalWithholding,
      flatStateAndLocalWithholding,
      stateSupplementalNote,
      annualActualFederalTaxImpact,
      flatTotalOutflow,
      aggTotalOutflow,
    };
  };

  // Cap bonus 401(k) deferral by (1) IRS annual elective limit and (2) net-pay floor after mandatory FICA & tax withholding
  const bonus401kPct = Math.min(100, Math.max(0, Number(input.bonus401kPercent ?? 0) || 0));
  const rawRequested401k =
    bonus > 0 && bonus401kPct > 0 ? round2(bonus * (bonus401kPct / 100)) : 0;
  const irsCapped401k = round2(Math.min(rawRequested401k, fed.retirementLimits.limit401k403b));
  const maxAfterFica = round2(Math.max(0, bonus - ficaAndMandatory));
  let bonus401kDeferral = round2(Math.min(irsCapped401k, maxAfterFica));

  let chosen = evaluateForDeferral(bonus401kDeferral);
  if (
    bonus401kDeferral > 0 &&
    (chosen.flatTotalOutflow > bonus + 0.001 || chosen.aggTotalOutflow > bonus + 0.001)
  ) {
    let loCents = 0;
    let hiCents = Math.round(bonus401kDeferral * 100);
    let bestEval = evaluateForDeferral(0);
    while (loCents < hiCents) {
      const midCents = Math.floor((loCents + hiCents + 1) / 2);
      const cand = evaluateForDeferral(midCents / 100);
      if (cand.flatTotalOutflow <= bonus + 0.001 && cand.aggTotalOutflow <= bonus + 0.001) {
        loCents = midCents;
        bestEval = cand;
      } else {
        hiCents = midCents - 1;
      }
    }
    bonus401kDeferral = round2(loCents / 100);
    chosen = loCents > 0 ? bestEval : evaluateForDeferral(0);
  }

  let bonus401kCapReason: 'irs_limit' | 'net_pay_floor' | undefined;
  if (rawRequested401k - bonus401kDeferral > 0.01) {
    bonus401kCapReason =
      bonus401kDeferral < irsCapped401k - 0.01 ? 'net_pay_floor' : 'irs_limit';
  }

  if (chosen.over1MPortion > 0) {
    preconditionAlerts.push(
      `Cumulative YTD supplemental wages exceed $1,000,000 — IRS requires mandatory 37% withholding on the $${chosen.over1MPortion.toLocaleString()} excess.`
    );
  }

  if (!flatMethodEligible && chosen.over1MPortion > 0 && chosen.under1MPortion > 0) {
    preconditionAlerts.push(
      `Because 22% Flat preconditions are not met, the $${chosen.under1MPortion.toLocaleString()} portion under $1,000,000 must use the Aggregate method while the $${chosen.over1MPortion.toLocaleString()} excess remains subject to mandatory 37% withholding.`
    );
  }

  const netBonusFlat = round2(
    Math.max(
      0,
      bonus -
        bonus401kDeferral -
        chosen.flatFederalWithholding -
        chosen.flatStateAndLocalWithholding -
        ficaAndMandatory
    )
  );
  const netBonusAggregate = round2(
    Math.max(
      0,
      bonus -
        bonus401kDeferral -
        chosen.aggregateFederalWithholding -
        chosen.stateAndLocalWithholding -
        ficaAndMandatory
    )
  );
  const expectedRefundOrDueFromFlat = round2(
    chosen.flatFederalWithholding - chosen.annualActualFederalTaxImpact
  );
  const expectedStateRefundOrDueFromFlat = round2(
    chosen.flatStateAndLocalWithholding - chosen.stateAndLocalWithholding
  );

  return {
    flatMethodEligible,
    recommendedMethod,
    preconditionAlerts,
    bonus401kDeferral,
    bonus401kCapReason,
    flatFederalWithholding: chosen.flatFederalWithholding,
    flatEffectiveFedRate: chosen.flatEffectiveFedRate,
    aggregateFederalWithholding: chosen.aggregateFederalWithholding,
    socialSecurityWithholding,
    medicareWithholding,
    additionalMedicareWithholding,
    stateAndLocalWithholding: chosen.stateAndLocalWithholding,
    flatStateAndLocalWithholding: chosen.flatStateAndLocalWithholding,
    stateSupplementalNote: chosen.stateSupplementalNote,
    mandatoryProgramWithholding,
    netBonusFlat,
    netBonusAggregate,
    annualActualFederalTaxImpact: chosen.annualActualFederalTaxImpact,
    expectedRefundOrDueFromFlat,
    expectedStateRefundOrDueFromFlat,
  };
}
