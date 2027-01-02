export type RuleStatus = 'verified' | 'pending';

export interface TaxRuleMetadata {
  taxYear: number;
  effective_date: string;
  source_url: string;
  source_label: string;
  status: RuleStatus;
}

export type SupportedTaxYear = 2026 | 2027;
export type FilingStatus = 'single' | 'mfj' | 'mfs' | 'hoh';
export type PayFrequency = 'weekly' | 'biweekly' | 'semimonthly' | 'monthly' | 'annual';
export type PayMode = 'salary' | 'hourly';
export type EngineMode = 'withholding' | 'annual';

export type StateCode =
  | 'AL'
  | 'AK'
  | 'AZ'
  | 'AR'
  | 'CA'
  | 'CO'
  | 'CT'
  | 'DE'
  | 'DC'
  | 'FL'
  | 'GA'
  | 'HI'
  | 'ID'
  | 'IL'
  | 'IN'
  | 'IA'
  | 'KS'
  | 'KY'
  | 'LA'
  | 'ME'
  | 'MD'
  | 'MA'
  | 'MI'
  | 'MN'
  | 'MS'
  | 'MO'
  | 'MT'
  | 'NE'
  | 'NV'
  | 'NH'
  | 'NJ'
  | 'NM'
  | 'NY'
  | 'NC'
  | 'ND'
  | 'OH'
  | 'OK'
  | 'OR'
  | 'PA'
  | 'RI'
  | 'SC'
  | 'SD'
  | 'TN'
  | 'TX'
  | 'UT'
  | 'VT'
  | 'VA'
  | 'WA'
  | 'WV'
  | 'WI'
  | 'WY';

export interface TaxBracket {
  min: number;
  max: number | null;
  rate: number;
}

export interface FederalTaxRules extends TaxRuleMetadata {
  taxYear: SupportedTaxYear;
  standardDeduction: Record<FilingStatus, number>;
  childTaxCredit: {
    maxAmount: number;
    refundableMax: number;
  };
  fica: {
    socialSecurityRate: number;
    socialSecurityWageCap: number;
    medicareRate: number;
    additionalMedicareRate: number;
    additionalMedicareWithholdingThreshold: number;
    additionalMedicareAnnualThreshold: Record<FilingStatus, number>;
  };
  retirementLimits: {
    limit401k403b: number;
    catchup50Plus: number;
    superCatchup60To63: number;
    dcCombinedLimit: number;
    mandatoryRothCatchupPriorFicaThreshold: number;
    limit457bSeparate: number;
    iraLimit: number;
    iraCatchup: number;
  };
  supplementalRates: {
    flatRateUnder1M: number;
    flatRateOver1M: number;
    threshold1M: number;
  };
  hsaLimits: {
    selfOnly: number;
    family: number;
    catchup55Plus: number;
  };
  brackets: Record<FilingStatus, TaxBracket[]>;
}

export interface MandatoryPayrollProgram {
  id: string;
  name: string;
  shortLabel: string;
  /** Total statutory rate (e.g. WA PFML 1.13% in 2026 / 1.20% in 2027) */
  totalRate: number;
  /** Employee-paid rate deducted from employee paycheck */
  employeeRate: number;
  wageCap: number | null;
  annualMaxWithholding?: number;
  description: string;
  effective_date: string;
  source_url: string;
}

export type StateTier = 'A' | 'B' | 'C';

export interface StateTaxRules extends TaxRuleMetadata {
  code: StateCode;
  slug: string;
  name: string;
  tier: StateTier;
  taxType: 'none' | 'flat' | 'progressive';
  flatRate?: number;
  standardDeduction: Record<FilingStatus, number>;
  personalExemption?: Record<FilingStatus, number>;
  personalExemptionCredit?: Record<FilingStatus, number>;
  brackets?: Record<FilingStatus, TaxBracket[]>;
  surtax?: {
    threshold: number;
    rate: number;
    label: string;
  };
  mandatoryPrograms: MandatoryPayrollProgram[];
  neighborStates: StateCode[];
  primaryKeyword: string;
  seoTitle?: string;
  seoDescription?: string;
  explicitPayStubCopy?: boolean;
  summaryNote: string;
  defaultLocalId: string;
}

export interface LocalTaxOption {
  id: string;
  stateCode: StateCode;
  label: string;
  shortLabel: string;
  type: 'none' | 'flat_gross' | 'flat_taxable' | 'progressive_nyc' | 'surcharge_of_state' | 'pa_eit_lst';
  /** Flat rate if not date-versioned */
  rate?: number;
  /** Optional annual flat Local Services Tax (e.g. PA LST $52/yr) */
  annualFlatTax?: number;
  /** Date-versioned rates (e.g. Philadelphia 2026-07-01 transition) */
  versionedRates?: Array<{
    effective_date: string;
    rate: number;
    note: string;
  }>;
  /** Optional progressive brackets (e.g. NYC) */
  brackets?: Record<FilingStatus, TaxBracket[]>;
  effective_date: string;
  source_url: string;
  status: RuleStatus;
  note: string;
}

export interface StateConformityRule {
  stateCode: StateCode;
  overtimeDeductionConforms: boolean;
  tipDeductionConforms: boolean;
  traditional401kPreTaxConforms: boolean;
  section125PreTaxConforms: boolean;
  hsaPreTaxConforms: boolean;
  conformitySummary: string;
  statutoryNote: string;
}

export interface RetirementPoolInput {
  annualContribution: number;
  ytdAmount: number;
  ageBracket?: 'under50' | 'age50to59' | 'age60to63' | 'age64plus';
  /** SECURE 2.0 § 603: route catch-up above base elective limit to after-tax Roth when prior-year FICA exceeds threshold */
  mandatoryRothCatchup?: boolean;
}

export interface W4Input {
  step2MultipleJobs: boolean;
  step3DependentsCredit: number;
  step4aOtherIncome: number;
  step4bDeductions: number;
  step4cExtraWithholdingPerPeriod: number;
}

export interface YtdInput {
  remainingPayPeriods?: number;
  /** Exact single-check FICA mode (used by Verify Stub so Check #1 at YTD=$0 isn't annualized-averaged) */
  singleCheckFicaMode?: boolean;
  ytdEmployerSsTaxableWages: number;
  ytdEmployerMedicareTaxableWages: number;
  ytdEmployerSsWithheld: number;
  ytdEmployerMedicareWithheld: number;
  ytdAllEmployersGrossTaxableIncome: number;
  ytdFedWithheld: number;
  ytdStateWithheld: number;
  ytdBonusWages: number;
}

export interface PaycheckInput {
  taxYear: number;
  payDate: string; // YYYY-MM-DD
  stateCode: StateCode;
  /** Optional distinct work state for cross-state commuter / reciprocity modeling (stateCode = residence state) */
  workStateCode?: StateCode;
  localId?: string;
  /** Optional work-state municipal/non-resident local tax ID when workStateCode !== stateCode */
  workLocalId?: string;
  filingStatus: FilingStatus;
  payFrequency: PayFrequency;
  payMode: PayMode;
  annualSalary: number;
  hourlyRate: number;
  hoursPerWeek: number;
  overtimeHoursPerWeek?: number;
  overtimeMultiplier?: 1.5 | 2.0;
  /** Pre-tax Section 125 (Medical/Dental/Vision/FSA) annual amount — lowers Income Tax AND FICA */
  section125Annual: number;
  /** Pre-tax payroll HSA annual contribution — lowers Federal & FICA, added back for CA/NJ state tax */
  hsaAnnual?: number;
  /** HSA HDHP coverage tier for IRS annual contribution limit checks */
  hsaCoverage?: 'self' | 'family';
  /** Independent 401(k)/403(b)/TSP pool */
  retirement401k403b: RetirementPoolInput;
  /** Independent 457(b) pool (never merged with 401k/403b limit) */
  retirement457b: RetirementPoolInput;
  /** Post-tax Roth 401(k) or other after-tax deductions annual */
  postTaxDeductionsAnnual: number;
  w4: W4Input;
  ytd: YtdInput;
  /** Optional OBBBA qualified overtime/tips deductions applied in Annual Engine */
  obbbaOvertimeDeduction?: number;
  obbbaTipDeduction?: number;
}

export interface MandatoryProgramBreakdown {
  id: string;
  name: string;
  shortLabel: string;
  totalRate: number;
  employeeRate: number;
  periodAmount: number;
  annualAmount: number;
}

export interface PaycheckEngineResult {
  engine: EngineMode;
  taxYear: SupportedTaxYear;
  payDate: string;
  periodsPerYear: number;
  grossAnnual: number;
  grossPeriod: number;
  preTaxSection125Period: number;
  preTaxSection125Annual: number;
  preTaxHsaPeriod: number;
  preTaxHsaAnnual: number;
  hsaLimitWarning?: string;
  preTax401kPeriod: number;
  preTax401kAnnual: number;
  preTax457bPeriod: number;
  preTax457bAnnual: number;
  /** SECURE 2.0 § 603 mandatory Roth (after-tax) catch-up portion included inside postTaxPeriod/postTaxAnnual */
  mandatoryRothCatchupPeriod?: number;
  mandatoryRothCatchupAnnual?: number;
  retirementLimitWarnings: string[];
  postTaxPeriod: number;
  postTaxAnnual: number;
  federalIncomeTaxPeriod: number;
  federalIncomeTaxAnnual: number;
  socialSecurityPeriod: number;
  socialSecurityAnnual: number;
  medicarePeriod: number;
  medicareAnnual: number;
  additionalMedicarePeriod: number;
  additionalMedicareAnnual: number;
  stateIncomeTaxPeriod: number;
  stateIncomeTaxAnnual: number;
  localTaxPeriod: number;
  localTaxAnnual: number;
  localRateApplied: number;
  localLabelApplied: string;
  mandatoryPrograms: MandatoryProgramBreakdown[];
  mandatoryProgramsPeriod: number;
  mandatoryProgramsAnnual: number;
  totalTaxesPeriod: number;
  totalTaxesAnnual: number;
  netPayPeriod: number;
  netPayAnnual: number;
  effectiveTaxRate: number;
  marginalFederalRate: number;
  allowableObbbaDeductionAnnual?: number;
  conformityNotes: string[];
  ytdReconciliation?: {
    projectedExcessSsCredit: number;
    estimatedFedRefundOrDue: number;
    estimatedStateRefundOrDue: number;
    hasFedWithholdingData: boolean;
    hasStateWithholdingData: boolean;
  };
  ytdFicaAudit?: {
    projectedTotalSsWithheld: number;
    statutoryAnnualSsMax: number;
    remainingSsTaxRoom: number;
    projectedTotalMedicareWithheld: number;
  };
  crossStateSummary?: {
    mode: 'reciprocity' | 'dual_state_credit' | 'single_taxing_state' | 'no_state_income_tax';
    workStateCode: StateCode;
    residenceStateCode: StateCode;
    workStateHasNoIncomeTax?: boolean;
    residenceStateHasNoIncomeTax?: boolean;
    reciprocityForm?: string;
    workStateIncomeTaxAnnual: number;
    residenceStateTaxBeforeCreditAnnual: number;
    residentTaxCreditAnnual: number;
    residenceStateNetTaxAnnual: number;
    combinedStateIncomeTaxAnnual: number;
    mandatoryProgramsSitus: StateCode;
    convenienceRuleApplies: boolean;
    workLocalTaxAnnual?: number;
    workLocalLabelApplied?: string;
    summaryNote: string;
  };
}
