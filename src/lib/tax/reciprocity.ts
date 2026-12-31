import type { StateCode } from './types';

export interface ReciprocityAgreement {
  /** State where the employee physically works (grants non-resident withholding exemption) */
  workState: StateCode;
  /** States whose residents are exempt from workState income tax withholding */
  exemptResidenceStates: StateCode[] | 'ALL';
  /** Official non-resident exemption certificate form filed with employer */
  exemptionForm: string;
  /** Statutory nuance (e.g., local city taxes excluded from state reciprocity) */
  note: string;
  source_url: string;
}

/**
 * Complete US Interstate Income Tax Reciprocity Registry (16 official jurisdictions:
 * AZ, DC, IL, IN, IA, KY, MD, MI, MN, MT, NJ, ND, OH, PA, VA, WV, WI — 17 entries incl. DC).
 *
 * Key legal rule: Reciprocity is directional by work state. For example:
 * - DC exempts commuters from ALL states under the DC Home Rule Act (Form D-4A).
 * - AZ exempts non-resident commuters from CA, IN, OR, VA (Form WEC), even though CA/OR do not reciprocate back.
 * - PA–NJ reciprocity exempts PA 3.07% state tax, but NOT Philadelphia Non-Resident Wage Tax.
 */
export const STATE_RECIPROCITY_AGREEMENTS: ReciprocityAgreement[] = [
  {
    workState: 'DC',
    exemptResidenceStates: 'ALL',
    exemptionForm: 'Form D-4A',
    note: 'Under the DC Home Rule Act, Washington, D.C. does not tax non-resident commuters from any US state. Commuters pay income tax strictly to their residence state (e.g., MD or VA).',
    source_url: 'https://otr.cfo.dc.gov/page/individual-income-tax-filing-faqs',
  },
  {
    workState: 'MD',
    exemptResidenceStates: ['DC', 'PA', 'VA', 'WV'],
    exemptionForm: 'Form MW507',
    note: 'Maryland exempts commuters residing in DC, PA, VA, or WV from MD state and county withholding upon filing Form MW507.',
    source_url: 'https://www.marylandtaxes.gov/individual/income/filing/index.php',
  },
  {
    workState: 'VA',
    exemptResidenceStates: ['DC', 'KY', 'MD', 'PA', 'WV'],
    exemptionForm: 'Form VA-4',
    note: 'Virginia exempts daily commuters from DC, KY, MD, PA, and WV from VA withholding upon filing Form VA-4.',
    source_url: 'https://www.tax.virginia.gov/reciprocity',
  },
  {
    workState: 'PA',
    exemptResidenceStates: ['IN', 'MD', 'NJ', 'OH', 'VA', 'WV'],
    exemptionForm: 'Form REV-419',
    note: 'Pennsylvania reciprocity exempts PA 3.07% state income tax for IN, MD, NJ, OH, VA, and WV residents, but does NOT exempt Philadelphia Non-Resident Wage Tax.',
    source_url: 'https://www.pa.gov/agencies/revenue/resources/tax-types-and-information/personal-income-tax/reciprocity.html',
  },
  {
    workState: 'NJ',
    exemptResidenceStates: ['PA'],
    exemptionForm: 'Form NJ-165',
    note: 'New Jersey exempts Pennsylvania residents working in NJ from NJ Gross Income Tax withholding via Form NJ-165. NJ FLI/TDI payroll situs still follows NJ employment.',
    source_url: 'https://www.nj.gov/treasury/taxation/njit25.shtml',
  },
  {
    workState: 'OH',
    exemptResidenceStates: ['IN', 'KY', 'MI', 'PA', 'WV'],
    exemptionForm: 'Form IT-4NR',
    note: 'Ohio reciprocity exempts OH state income tax for IN, KY, MI, PA, and WV residents, but does NOT exempt Ohio municipal city income taxes (e.g., Columbus, Cleveland, Cincinnati).',
    source_url: 'https://tax.ohio.gov/individual/get-a-form/tax-forms',
  },
  {
    workState: 'IN',
    exemptResidenceStates: ['KY', 'MI', 'OH', 'PA', 'WI'],
    exemptionForm: 'Form WH-47',
    note: 'Indiana reciprocity exempts IN state income tax for KY, MI, OH, PA, and WI residents; county tax rules may still apply based on principal place of business.',
    source_url: 'https://www.in.gov/dor/i-am-a/individual/reciprocity/',
  },
  {
    workState: 'KY',
    exemptResidenceStates: ['IL', 'IN', 'MI', 'OH', 'VA', 'WV', 'WI'],
    exemptionForm: 'Form 42A809',
    note: 'Kentucky exempts IL, IN, MI, OH, VA, WV, and WI commuters from KY state income tax (local occupational taxes such as Louisville/Lexington are separate).',
    source_url: 'https://revenue.ky.gov/Individual/Pages/default.aspx',
  },
  {
    workState: 'MI',
    exemptResidenceStates: ['IL', 'IN', 'KY', 'MN', 'OH', 'WI'],
    exemptionForm: 'Form MI-W4',
    note: 'Michigan exempts IL, IN, KY, MN, OH, and WI residents from MI state income tax; Detroit non-resident city tax (1.20%) is not covered by state reciprocity.',
    source_url: 'https://www.michigan.gov/taxes/iit/reciprocity',
  },
  {
    workState: 'IL',
    exemptResidenceStates: ['IA', 'KY', 'MI', 'WI'],
    exemptionForm: 'Form IL-W-5-NR',
    note: 'Illinois exempts IA, KY, MI, and WI residents from IL 4.95% withholding via Form IL-W-5-NR.',
    source_url: 'https://tax.illinois.gov/individuals/filingrequirements.html',
  },
  {
    workState: 'IA',
    exemptResidenceStates: ['IL'],
    exemptionForm: 'Form 44-016',
    note: 'Iowa exempts Illinois residents working in Iowa from IA 3.80% withholding upon filing Form 44-016.',
    source_url: 'https://revenue.iowa.gov/taxes/tax-guidance/individual-income-tax/iowa-illinois-reciprocal-agreement',
  },
  {
    workState: 'WI',
    exemptResidenceStates: ['IL', 'IN', 'KY', 'MI'],
    exemptionForm: 'Form W-220',
    note: 'Wisconsin exempts IL, IN, KY, and MI residents from WI state withholding via Form W-220.',
    source_url: 'https://www.revenue.wi.gov/Pages/FAQS/pcs-reciprocity.aspx',
  },
  {
    workState: 'MN',
    exemptResidenceStates: ['MI', 'ND'],
    exemptionForm: 'Form MWR',
    note: 'Minnesota exempts Michigan and North Dakota residents from MN state income tax via Form MWR (MN Paid Leave payroll situs still applies to MN employment).',
    source_url: 'https://www.revenue.state.mn.us/reciprocity',
  },
  {
    workState: 'ND',
    exemptResidenceStates: ['MN', 'MT'],
    exemptionForm: 'Form NDW-R',
    note: 'North Dakota exempts Minnesota and Montana residents from ND state income tax via Form NDW-R.',
    source_url: 'https://www.tax.nd.gov/individual/reciprocity',
  },
  {
    workState: 'MT',
    exemptResidenceStates: ['ND'],
    exemptionForm: 'Form MW-4',
    note: 'Montana exempts North Dakota residents from MT state withholding upon filing Form MW-4.',
    source_url: 'https://mtrevenue.gov/taxes/individual-income-tax/',
  },
  {
    workState: 'WV',
    exemptResidenceStates: ['KY', 'MD', 'OH', 'PA', 'VA'],
    exemptionForm: 'Form WV/IT-104',
    note: 'West Virginia exempts KY, MD, OH, PA, and VA commuters from WV income tax via Form WV/IT-104.',
    source_url: 'https://tax.wv.gov/Individuals/Pages/Individuals.aspx',
  },
  {
    workState: 'AZ',
    exemptResidenceStates: ['CA', 'IN', 'OR', 'VA'],
    exemptionForm: 'Form WEC',
    note: 'Arizona grants withholding exemption (Form WEC) to CA, IN, OR, and VA residents working in AZ; AZ residents working in CA/OR/VA claim a resident tax credit on their AZ return.',
    source_url: 'https://azdor.gov/individual-income-tax-information',
  },
];

/**
 * States enforcing "Convenience of the Employer" sourcing rules for out-of-state remote employees
 * assigned to an in-state office (plus CT/NJ retaliatory rules).
 */
export const CONVENIENCE_RULE_WORK_STATES: ReadonlySet<StateCode> = new Set<StateCode>([
  'NY',
  'DE',
  'NE',
  'PA',
  'CT',
]);

/**
 * The 9 US states with no personal income tax on W-2 wages.
 * Cross-state commuters involving these states do not file income tax returns
 * or claim interstate resident tax credits in the zero-tax jurisdiction.
 */
export const NO_INCOME_TAX_STATES: ReadonlySet<StateCode> = new Set<StateCode>([
  'AK',
  'FL',
  'NH',
  'NV',
  'SD',
  'TN',
  'TX',
  'WA',
  'WY',
]);

export type CrossStateMode =
  | 'single_state'
  | 'reciprocity'
  | 'dual_state_credit'
  | 'single_taxing_state'
  | 'no_state_income_tax';

export interface CrossStateRuleEvaluation {
  isSameState: boolean;
  hasReciprocity: boolean;
  workStateHasNoIncomeTax: boolean;
  residenceStateHasNoIncomeTax: boolean;
  reciprocityForm?: string;
  reciprocityNote?: string;
  convenienceRuleApplies: boolean;
  convenienceNote?: string;
  /** Legacy compatibility field: Phase 2 supports full multi-state calculation */
  inScope: boolean;
  mode: CrossStateMode;
  title: string;
  summary: string;
}

/**
 * Resolves the exact statutory reciprocity, zero-tax state, or dual-state credit rule
 * for any (workState, residenceState) pair across all 50 US states + DC.
 */
export function evaluateReciprocityRule(
  workState: StateCode,
  residenceState: StateCode,
  isRelocating = false
): CrossStateRuleEvaluation {
  const workStateHasNoIncomeTax = NO_INCOME_TAX_STATES.has(workState);
  const residenceStateHasNoIncomeTax = NO_INCOME_TAX_STATES.has(residenceState);

  if (workState === residenceState || isRelocating) {
    const effective = isRelocating ? workState : residenceState;
    return {
      isSameState: true,
      hasReciprocity: false,
      workStateHasNoIncomeTax: NO_INCOME_TAX_STATES.has(effective),
      residenceStateHasNoIncomeTax: NO_INCOME_TAX_STATES.has(effective),
      convenienceRuleApplies: false,
      inScope: true,
      mode: 'single_state',
      title: 'Single-State Residency',
      summary: `Taxed under ${effective} resident rules.`,
    };
  }

  const agreement = STATE_RECIPROCITY_AGREEMENTS.find((a) => a.workState === workState);
  const hasReciprocity = Boolean(
    agreement &&
      (agreement.exemptResidenceStates === 'ALL' ||
        agreement.exemptResidenceStates.includes(residenceState))
  );

  if (hasReciprocity && agreement) {
    const noResTaxSuffix = residenceStateHasNoIncomeTax
      ? ` Because ${residenceState} has no personal state income tax, combined state income tax is $0.`
      : '';
    return {
      isSameState: false,
      hasReciprocity: true,
      workStateHasNoIncomeTax,
      residenceStateHasNoIncomeTax,
      reciprocityForm: agreement.exemptionForm,
      reciprocityNote: agreement.note,
      convenienceRuleApplies: false,
      inScope: true,
      mode: 'reciprocity',
      title: `${workState}–${residenceState} Reciprocity Active (${agreement.exemptionForm})`,
      summary: `State income tax is owed ONLY to ${residenceState} (residence state) upon filing ${agreement.exemptionForm} with your ${workState} employer.${noResTaxSuffix} Mandatory state payroll insurance (if any) still follows ${workState} employment situs.`,
    };
  }

  if (workStateHasNoIncomeTax && residenceStateHasNoIncomeTax) {
    return {
      isSameState: false,
      hasReciprocity: false,
      workStateHasNoIncomeTax: true,
      residenceStateHasNoIncomeTax: true,
      convenienceRuleApplies: false,
      inScope: true,
      mode: 'no_state_income_tax',
      title: `No State Income Tax (${workState} Work / ${residenceState} Home)`,
      summary: `Neither ${workState} nor ${residenceState} levies a personal state income tax on W-2 wages. No state income tax return or interstate credit is required; mandatory state payroll insurance (if any) still follows ${workState} employment situs.`,
      reciprocityNote: `Neither ${workState} nor ${residenceState} imposes a state personal income tax; only ${workState} workplace payroll insurance programs (if applicable) apply.`,
    };
  }

  if (workStateHasNoIncomeTax && !residenceStateHasNoIncomeTax) {
    return {
      isSameState: false,
      hasReciprocity: false,
      workStateHasNoIncomeTax: true,
      residenceStateHasNoIncomeTax: false,
      convenienceRuleApplies: false,
      inScope: true,
      mode: 'single_taxing_state',
      title: `${residenceState} Residence Tax Only (${workState} Has No Income Tax)`,
      summary: `${workState} levies no personal state income tax, so you do not file a ${workState} non-resident return or claim an interstate tax credit. Wages are taxed only by ${residenceState} (residence state), while mandatory state payroll insurance (if any) follows ${workState} employment situs.`,
      reciprocityNote: `${workState} imposes no state income tax; report all wages on your ${residenceState} resident return (no ${workState} non-resident return or interstate credit applies).`,
    };
  }

  const convenienceRuleApplies = CONVENIENCE_RULE_WORK_STATES.has(workState);

  if (!workStateHasNoIncomeTax && residenceStateHasNoIncomeTax) {
    const convenienceNote = convenienceRuleApplies
      ? `${workState} applies a "Convenience of the Employer" sourcing rule — remote workers assigned to a ${workState} office generally owe ${workState} non-resident tax, and because ${residenceState} has no personal income tax, there is no ${residenceState} resident credit to offset it.`
      : undefined;

    return {
      isSameState: false,
      hasReciprocity: false,
      workStateHasNoIncomeTax: false,
      residenceStateHasNoIncomeTax: true,
      convenienceRuleApplies,
      convenienceNote,
      inScope: true,
      mode: 'single_taxing_state',
      title: `${workState} Non-Resident Tax Only (${residenceState} Has No Income Tax)`,
      summary: `${residenceState} levies no personal state income tax, so no ${residenceState} income tax return or resident tax credit applies. Wages sourced to ${workState} are taxed solely under ${workState} non-resident rules, and mandatory payroll insurance follows ${workState} employment situs.`,
      reciprocityNote:
        convenienceNote ??
        `File a non-resident return in ${workState} for ${workState}-sourced wages. Because ${residenceState} has no personal state income tax, no ${residenceState} resident return or credit is required.`,
    };
  }

  const convenienceNote = convenienceRuleApplies
    ? `${workState} applies a "Convenience of the Employer" sourcing rule — remote workers assigned to a ${workState} office generally owe ${workState} non-resident tax and claim a resident credit in ${residenceState}.`
    : undefined;

  return {
    isSameState: false,
    hasReciprocity: false,
    workStateHasNoIncomeTax: false,
    residenceStateHasNoIncomeTax: false,
    convenienceRuleApplies,
    convenienceNote,
    inScope: true,
    mode: 'dual_state_credit',
    title: `Dual-State Filing & Resident Tax Credit (${workState} Work / ${residenceState} Home)`,
    summary: `No reciprocity agreement between ${workState} and ${residenceState}. Wages are taxed first by ${workState} (non-resident), and ${residenceState} grants a resident tax credit up to your ${residenceState} tax on the same wages (combined state income tax equals the higher of the two states).`,
    reciprocityNote:
      convenienceNote ??
      `File a non-resident return in ${workState} and claim the Resident Credit for Taxes Paid to Another State on your ${residenceState} return.`,
  };
}

/**
 * Returns all reciprocity partner states for a given jurisdiction (both when working there
 * and when living there and commuting out).
 */
export function getReciprocityPartnersForState(stateCode: StateCode): {
  exemptsResidentsOf: StateCode[] | 'ALL';
  workForm?: string;
  workNote?: string;
  residentsExemptWhenWorkingIn: Array<{ workState: StateCode; form: string }>;
} {
  const asWork = STATE_RECIPROCITY_AGREEMENTS.find((a) => a.workState === stateCode);
  const residentsExemptWhenWorkingIn = STATE_RECIPROCITY_AGREEMENTS.filter(
    (a) =>
      a.workState !== stateCode &&
      (a.exemptResidenceStates === 'ALL' || a.exemptResidenceStates.includes(stateCode))
  ).map((a) => ({ workState: a.workState, form: a.exemptionForm }));

  return {
    exemptsResidentsOf: asWork ? asWork.exemptResidenceStates : [],
    workForm: asWork?.exemptionForm,
    workNote: asWork?.note,
    residentsExemptWhenWorkingIn,
  };
}
