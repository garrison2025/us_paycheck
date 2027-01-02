import { getLocalOptionsForState } from '../tax/locals';
import type { PaycheckEngineResult, PaycheckInput } from '../tax/types';
import { round2 } from './helpers';

export type ConfidenceLevel = 'High' | 'Medium' | 'Low';

export interface DiagnosticCause {
  id: string;
  label: string;
  confidence: ConfidenceLevel;
  explanation: string;
  estimatedImpactHint?: string;
}

export interface ItemizedVarianceItem {
  id: 'federal' | 'state_local' | 'fica';
  label: string;
  actual: number;
  expected: number;
  delta: number;
  status: 'match' | 'higher_withheld' | 'lower_withheld';
}

export interface VerificationInput {
  actualNetPayPeriod: number;
  expectedResult: PaycheckEngineResult;
  paycheckInput: PaycheckInput;
  /** Optional per-period actual tax amounts from the user's real pay stub for line-by-line reconciliation */
  actualFederalTaxPeriod?: number;
  actualStateLocalTaxPeriod?: number;
  actualFicaTaxPeriod?: number;
  /** Completeness checklist flags provided by user */
  confirmedW4Details: boolean;
  confirmedPreTaxTypes: boolean;
  confirmedYtdWages: boolean;
  includesBonusOrCommission: boolean;
  isMultiStateOrReciprocity: boolean;
}

export interface VerificationDiagnosticResult {
  actualNetPayPeriod: number;
  expectedNetPayPeriod: number;
  deltaAmount: number;
  deltaPercent: number;
  /** Unified neutral status label — NEVER claims "Employer Error" on incomplete inputs */
  statusLabel: 'Within Rounding Tolerance' | 'Variance Pending Verification';
  completenessPercent: number;
  missingInputs: string[];
  ruleCoverage: 'Full Single-State Coverage' | 'Multi-State Reciprocity / Credit Mode';
  summaryStatement: string;
  itemizedVariances: ItemizedVarianceItem[];
  candidateCauses: DiagnosticCause[];
}

/**
 * Paycheck Verification Diagnostic Engine (Spec Section 2.1 & T18)
 * - Explicitly ABOLISHES fixed $25 anomaly thresholds.
 * - Evaluates deltaAmount + deltaPercent + input completeness + rule coverage + optional itemized deltas + ranked causes with confidence.
 * - Always uses neutral "Variance Pending Verification" copy instead of blaming employer error.
 */
export function diagnosePaycheckVariance(
  params: VerificationInput
): VerificationDiagnosticResult {
  const {
    actualNetPayPeriod,
    expectedResult,
    paycheckInput,
    actualFederalTaxPeriod,
    actualStateLocalTaxPeriod,
    actualFicaTaxPeriod,
    confirmedW4Details,
    confirmedPreTaxTypes,
    confirmedYtdWages,
    includesBonusOrCommission,
    isMultiStateOrReciprocity,
  } = params;

  const expected = expectedResult.netPayPeriod;
  const actual = round2(actualNetPayPeriod);
  const deltaAmount = round2(actual - expected);
  const deltaPercent = expected > 0 ? round2((deltaAmount / expected) * 100) : 0;

  // Input completeness calculation
  const missingInputs: string[] = [];
  if (!confirmedW4Details) missingInputs.push('Exact Form W-4 Steps 2–4 settings');
  if (!confirmedPreTaxTypes) missingInputs.push('Section 125 (health/HSA) vs. 401(k) classification');
  if (!confirmedYtdWages) missingInputs.push('Current-employer YTD Social Security & Medicare wages');

  const localOpts = getLocalOptionsForState(paycheckInput.stateCode);
  const hasLocalJurisdictions = localOpts.some((o) => o.type !== 'none');
  const localSelected = Boolean(paycheckInput.localId && !paycheckInput.localId.endsWith('_NONE'));

  const checksTotal = 4;
  let checksMet = 1; // Pay date & state always set
  if (confirmedW4Details) checksMet++;
  if (confirmedPreTaxTypes) checksMet++;
  if (confirmedYtdWages) checksMet++;
  const completenessPercent = Math.round((checksMet / checksTotal) * 100);

  const hasConfiguredCrossState = Boolean(
    paycheckInput.workStateCode && paycheckInput.workStateCode !== paycheckInput.stateCode
  );
  const effectiveMultiState = isMultiStateOrReciprocity || hasConfiguredCrossState;

  const ruleCoverage: VerificationDiagnosticResult['ruleCoverage'] = effectiveMultiState
    ? 'Multi-State Reciprocity / Credit Mode'
    : 'Full Single-State Coverage';

  // Optional line-item stub reconciliation (Federal / State+Local+Insurance / FICA)
  const itemizedVariances: ItemizedVarianceItem[] = [];
  const lineCauses: DiagnosticCause[] = [];

  const evaluateLine = (
    id: ItemizedVarianceItem['id'],
    label: string,
    actualVal: number | undefined,
    expectedVal: number,
    higherHint: string,
    lowerHint: string
  ) => {
    if (typeof actualVal !== 'number' || !Number.isFinite(actualVal) || actualVal < 0) return;
    const act = round2(actualVal);
    const exp = round2(expectedVal);
    const delta = round2(act - exp);
    const status: ItemizedVarianceItem['status'] =
      Math.abs(delta) <= 1.5 ? 'match' : delta > 0 ? 'higher_withheld' : 'lower_withheld';
    itemizedVariances.push({ id, label, actual: act, expected: exp, delta, status });
    if (status !== 'match') {
      const sign = delta > 0 ? '+' : '-';
      lineCauses.push({
        id: `line_${id}`,
        label: `${label} Line Variance (${sign}$${Math.abs(delta).toFixed(2)}/check)`,
        confidence: 'High',
        explanation: delta > 0 ? higherHint : lowerHint,
        estimatedImpactHint: `Stub withheld $${act.toFixed(2)} vs. expected $${exp.toFixed(2)} (${sign}$${Math.abs(delta).toFixed(2)}).`,
      });
    }
  };

  evaluateLine(
    'federal',
    'Federal Income Tax',
    actualFederalTaxPeriod,
    expectedResult.federalIncomeTaxPeriod,
    'Actual federal withholding exceeds the Pub 15-T estimate. Common drivers include W-4 Step 2(c) Multiple Jobs checked, Step 4(c) extra withholding, Step 4(a) other income, or supplemental/bonus annualization.',
    'Actual federal withholding is lower than the Pub 15-T estimate. Common drivers include W-4 Step 3 dependent credits, Step 4(b) deductions, additional pre-tax 401(k)/HSA/Section 125 deductions, or Married Filing Jointly status on file.'
  );
  evaluateLine(
    'state_local',
    `${paycheckInput.stateCode} State, Local & Insurance`,
    actualStateLocalTaxPeriod,
    round2(
      expectedResult.stateIncomeTaxPeriod +
        expectedResult.localTaxPeriod +
        expectedResult.mandatoryProgramsPeriod
    ),
    'Actual state/local withholding exceeds the estimate. Check state withholding form elections (e.g., DE 4, IT-2104, NJ-W4, MW507), local city/county tax situs, PA 401(k) or CA/NJ HSA add-backs, or mandatory SDI/PFML rates.',
    'Actual state/local withholding is lower than expected. Check state personal allowances/exemptions, active reciprocity exemption forms, or mid-year SDI/PFML/FLI wage-cap completion.'
  );
  evaluateLine(
    'fica',
    'FICA (Social Security + Medicare)',
    actualFicaTaxPeriod,
    round2(
      expectedResult.socialSecurityPeriod +
        expectedResult.medicarePeriod +
        expectedResult.additionalMedicarePeriod
    ),
    `Actual FICA exceeds the estimate. Verify whether health/HSA deductions are post-tax (not Section 125), whether YTD wages passed $200,000 (+0.9% Additional Medicare), or whether group-term life imputed income is included.`,
    `Actual FICA is lower than expected. Common drivers include pre-tax Section 125 medical/dental/FSA/HSA deductions reducing FICA wages, or current-employer YTD wages crossing the $${expectedResult.taxYear === 2027 ? '192,300' : '184,500'} Social Security cap.`
  );

  const absDelta = Math.abs(deltaAmount);
  const absPct = Math.abs(deltaPercent);

  const hasItemizedMismatch = itemizedVariances.some((v) => v.status !== 'match');
  const isRoundingMatch = absDelta <= 1.5 && absPct <= 0.15 && !hasItemizedMismatch;
  const statusLabel: VerificationDiagnosticResult['statusLabel'] = isRoundingMatch
    ? 'Within Rounding Tolerance'
    : 'Variance Pending Verification';

  const candidateCauses: DiagnosticCause[] = [...lineCauses];

  if (
    effectiveMultiState &&
    (!isRoundingMatch || (isMultiStateOrReciprocity && !hasConfiguredCrossState))
  ) {
    candidateCauses.push({
      id: 'multi_state',
      label: 'Cross-State Withholding / Reciprocity Allocation',
      confidence: 'High',
      explanation: hasConfiguredCrossState
        ? `Cross-state modeling (${paycheckInput.stateCode} residence → ${paycheckInput.workStateCode} work state) is active. Remaining variance often reflects whether payroll has your reciprocity exemption certificate on file, non-resident work-city tax withholding, or employer-specific multi-state allocation.`
        : 'Work state and residence state differ. Set your Work State inside Advanced W-4 & Cross-State (or Compare Offers) to model exact interstate reciprocity exemptions, dual-state resident tax credits, and work-state PFML/TDI situs.',
    });
  }

  if (includesBonusOrCommission) {
    candidateCauses.push({
      id: 'supplemental_wages',
      label: 'Supplemental Wages (Bonus / Commission) Withholding',
      confidence: 'High',
      explanation:
        'Bonuses or commissions paid in the same period are often withheld at the 22% federal flat supplemental rate (or combined via the Aggregate method), creating a temporary withholding spike.',
    });
  }

  if (!isRoundingMatch && hasLocalJurisdictions && !localSelected && deltaAmount < 0) {
    candidateCauses.push({
      id: 'local_tax_omitted',
      label: 'Unchecked Local / City / County Tax',
      confidence: 'High',
      explanation: `${paycheckInput.stateCode} contains local wage or county taxes (e.g., NYC, Yonkers, Philadelphia, MD/IN counties, or KC/St. Louis). Your actual net pay is lower than expected, which frequently reflects local tax withholding omitted from the estimate.`,
    });
  }

  if (!isRoundingMatch && !confirmedW4Details) {
    candidateCauses.push({
      id: 'w4_settings',
      label: 'Form W-4 Extra Withholding or Step 2 / Step 3 Mismatch',
      confidence: absPct >= 1.0 ? 'High' : 'Medium',
      explanation:
        'Unentered W-4 Step 2 (Multiple Jobs checkbox), Step 3 dependent credits, or Step 4(c) extra withholding per paycheck commonly explains variances of 1%–8%.',
    });
  }

  if (!isRoundingMatch && !confirmedPreTaxTypes) {
    const sec125FicaDiff = round2((expectedResult.preTax401kAnnual / expectedResult.periodsPerYear) * 0.0765);
    candidateCauses.push({
      id: 'sec125_vs_401k',
      label: 'Section 125 Pre-Tax Benefits vs. 401(k) FICA Treatment',
      confidence: 'Medium',
      explanation:
        'Medical, dental, vision, HSA, and FSA deductions under Section 125 reduce both income tax AND 7.65% FICA, whereas traditional 401(k)/457(b) deferrals remain subject to FICA. Also verify post-tax deductions (Roth 401(k), life insurance, union dues, parking).',
      estimatedImpactHint:
        sec125FicaDiff > 0 ? `FICA difference alone can shift a check by ~$${sec125FicaDiff.toFixed(2)}` : undefined,
    });
  }

  if (!isRoundingMatch && (expectedResult.grossAnnual >= 165000 || !confirmedYtdWages)) {
    candidateCauses.push({
      id: 'ytd_fica_caps',
      label: 'Mid-Year Social Security or Additional Medicare Cap Crossing',
      confidence: expectedResult.grossAnnual >= 180000 ? 'High' : 'Low',
      explanation: `Once current-employer YTD FICA wages pass $${expectedResult.taxYear === 2027 ? '192,300' : '184,500'}, the 6.2% Social Security deduction stops (raising net pay). Passing $200,000 triggers +0.9% Additional Medicare withholding regardless of filing status.`,
    });
  }

  if (!isRoundingMatch && candidateCauses.length === 0) {
    candidateCauses.push({
      id: 'payroll_rounding_or_posttax',
      label: 'After-Tax Deductions, Imputed Income, or Payroll Rounding Table',
      confidence: 'Medium',
      explanation:
        'Small residual differences often stem from group-term life imputed income (> $50K coverage), Roth 401(k) elections, transit benefits, or wage-bracket vs. percentage Pub 15-T payroll software tables.',
    });
  }

  const direction = deltaAmount < 0 ? 'lower' : 'higher';
  const summaryStatement = isRoundingMatch
    ? `Your actual take-home pay ($${actual.toFixed(2)}) matches the Pub 15-T estimate ($${expected.toFixed(2)}) within standard payroll rounding tolerance (${deltaAmount >= 0 ? '+' : ''}$${deltaAmount.toFixed(2)} / ${deltaPercent >= 0 ? '+' : ''}${deltaPercent.toFixed(2)}%).`
    : hasItemizedMismatch && absDelta <= 1.5 && absPct <= 0.15
      ? `Variance Pending Verification: Net take-home pay ($${actual.toFixed(2)}) is within rounding tolerance of the estimate ($${expected.toFixed(2)}), but one or more itemized tax lines differ from the Pub 15-T breakdown. Review the line-item variance below before assuming a payroll error.`
      : `Variance Pending Verification: Actual take-home pay is $${Math.abs(deltaAmount).toFixed(2)} (${Math.abs(deltaPercent).toFixed(2)}%) ${direction} than the current estimate. Input completeness is ${completenessPercent}%; review the ranked items below before assuming a payroll error.`;

  return {
    actualNetPayPeriod: actual,
    expectedNetPayPeriod: expected,
    deltaAmount,
    deltaPercent,
    statusLabel,
    completenessPercent,
    missingInputs,
    ruleCoverage,
    summaryStatement,
    itemizedVariances,
    candidateCauses,
  };
}
