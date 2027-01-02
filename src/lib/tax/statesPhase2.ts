import type { StateTaxRules, SupportedTaxYear } from './types';

export type Phase2StateCode =
  | 'AK'
  | 'AL'
  | 'AR'
  | 'CT'
  | 'DC'
  | 'DE'
  | 'HI'
  | 'IA'
  | 'ID'
  | 'KS'
  | 'KY'
  | 'LA'
  | 'ME'
  | 'MI'
  | 'MN'
  | 'MS'
  | 'MT'
  | 'ND'
  | 'NE'
  | 'NH'
  | 'NM'
  | 'OH'
  | 'OK'
  | 'OR'
  | 'RI'
  | 'SC'
  | 'SD'
  | 'TN'
  | 'UT'
  | 'VT'
  | 'WI'
  | 'WV'
  | 'WY';

/**
 * Builds verified 2026 & 2027 tax rules for the remaining 32 US states + Washington, D.C.
 * (completing full 50-state + DC coverage alongside the 18 Phase-1 core states).
 */
export function buildPhase2StatesForYear(
  taxYear: SupportedTaxYear
): Record<Phase2StateCode, StateTaxRules> {
  const ssCap = taxYear === 2027 ? 192300 : 184500;
  const fedStdSingle = taxYear === 2027 ? 16600 : 16100;
  const fedStdMfj = taxYear === 2027 ? 33200 : 32200;
  const fedStdHoh = taxYear === 2027 ? 24925 : 24150;

  // Scheduled statutory 2026 -> 2027 rate transitions
  const msRate = taxYear === 2027 ? 0.0375 : 0.04;
  const neTopRate = taxYear === 2027 ? 0.0399 : 0.0455;
  const miExemption = taxYear === 2027 ? 6100 : 5900;
  const mnStdSingle = taxYear === 2027 ? 15350 : 14950;
  const mnStdMfj = taxYear === 2027 ? 30700 : 29900;
  const mnStdHoh = taxYear === 2027 ? 23050 : 22500;
  const riTdiCap = taxYear === 2027 ? 92000 : 89200;

  return {
    // --- TIER A: 0% STATE PERSONAL INCOME TAX (5 new -> 9 total) ---
    AK: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://tax.alaska.gov/',
      source_label: 'Alaska Department of Revenue – Tax Division',
      status: 'verified',
      code: 'AK',
      slug: 'alaska',
      name: 'Alaska',
      tier: 'A',
      taxType: 'none',
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      mandatoryPrograms: [{
        id: 'AK_UI', name: 'Alaska employee unemployment insurance', shortLabel: 'AK SUI',
        employeeRate: 0.005, totalRate: 0.005, wageCap: taxYear === 2027 ? 56900 : 54200,
        description: 'Employee portion on covered wages up to the annual Alaska wage base.',
        effective_date: `${taxYear}-01-01`,
        source_url: `https://labor.alaska.gov/estax/${taxYear}-experience-rates.html`,
      }],
      neighborStates: ['WA', 'OR', 'CA', 'TX'],
      primaryKeyword: 'Alaska Paycheck Calculator',
      seoTitle: 'Alaska Paycheck Calculator (2026–2027) – 0% AK Income Tax',
      seoDescription:
        'Calculate 2026 & 2027 Alaska salary and hourly take-home pay with 0% AK state income tax, no local wage tax, IRS Pub 15-T withholding, and FICA caps.',
      summaryNote:
        'Alaska imposes 0% state personal income tax and no local municipal wage taxes, but covered wages are subject to employee unemployment insurance.',
      defaultLocalId: 'AK_NONE',
    },
    NH: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://www.revenue.nh.gov/',
      source_label: 'New Hampshire Department of Revenue Administration',
      status: 'verified',
      code: 'NH',
      slug: 'new-hampshire',
      name: 'New Hampshire',
      tier: 'A',
      taxType: 'none',
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      mandatoryPrograms: [],
      neighborStates: ['MA', 'ME', 'VT', 'NY'],
      primaryKeyword: 'New Hampshire Paycheck Calculator',
      seoTitle: 'New Hampshire Paycheck Calculator (2026–2027) – 0% NH Tax',
      seoDescription:
        'Calculate 2026 & 2027 New Hampshire salary and hourly take-home pay with 0% NH wage tax, no local income tax, IRS Pub 15-T withholding, and pay stub checks.',
      summaryNote:
        'New Hampshire levies 0% tax on W-2 wages and repealed its Interest & Dividends Tax beginning 2025, making NH a true 0% personal income tax state in 2026–2027.',
      defaultLocalId: 'NH_NONE',
    },
    SD: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://dor.sd.gov/',
      source_label: 'South Dakota Department of Revenue',
      status: 'verified',
      code: 'SD',
      slug: 'south-dakota',
      name: 'South Dakota',
      tier: 'A',
      taxType: 'none',
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      mandatoryPrograms: [],
      neighborStates: ['ND', 'MN', 'IA', 'NE'],
      primaryKeyword: 'South Dakota Paycheck Calculator',
      seoTitle: 'South Dakota Paycheck Calculator (2026–2027) – 0% SD Tax',
      seoDescription:
        'Calculate 2026 & 2027 South Dakota salary and hourly take-home pay with 0% SD state income tax, no local wage taxes, IRS Pub 15-T withholding, and FICA.',
      summaryNote:
        'South Dakota imposes 0% state personal income tax, no municipal wage taxes, and no mandatory state disability payroll deductions.',
      defaultLocalId: 'SD_NONE',
    },
    TN: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://www.tn.gov/revenue.html',
      source_label: 'Tennessee Department of Revenue',
      status: 'verified',
      code: 'TN',
      slug: 'tennessee',
      name: 'Tennessee',
      tier: 'A',
      taxType: 'none',
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      mandatoryPrograms: [],
      neighborStates: ['GA', 'NC', 'KY', 'VA'],
      primaryKeyword: 'Tennessee Paycheck Calculator',
      seoTitle: 'Tennessee Paycheck Calculator (2026–2027) – 0% TN Income Tax',
      seoDescription:
        'Calculate 2026 & 2027 Tennessee salary and hourly take-home pay with 0% TN state income tax, no local wage taxes, IRS Pub 15-T withholding, and pay stub checks.',
      summaryNote:
        'Tennessee levies 0% state personal income tax on wages and salaries, with no local city wage taxes or mandatory state disability deductions.',
      defaultLocalId: 'TN_NONE',
    },
    WY: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://revenue.wyo.gov/',
      source_label: 'Wyoming Department of Revenue',
      status: 'verified',
      code: 'WY',
      slug: 'wyoming',
      name: 'Wyoming',
      tier: 'A',
      taxType: 'none',
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      mandatoryPrograms: [],
      neighborStates: ['CO', 'MT', 'SD', 'UT'],
      primaryKeyword: 'Wyoming Paycheck Calculator',
      seoTitle: 'Wyoming Paycheck Calculator (2026–2027) – 0% WY Income Tax',
      seoDescription:
        'Calculate 2026 & 2027 Wyoming salary and hourly take-home pay with 0% WY state income tax, no local wage tax, IRS Pub 15-T withholding, and FICA caps.',
      summaryNote:
        'Wyoming imposes 0% personal income tax at both state and local levels, leaving only federal income tax and FICA payroll taxes on W-2 paychecks.',
      defaultLocalId: 'WY_NONE',
    },

    // --- TIER B: FLAT INCOME TAX STATES (7 new -> 14 total) ---
    ID: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://tax.idaho.gov/taxes/income-tax/individual-income/',
      source_label: 'Idaho State Tax Commission',
      status: 'verified',
      code: 'ID',
      slug: 'idaho',
      name: 'Idaho',
      tier: 'B',
      taxType: 'flat',
      flatRate: 0.053,
      standardDeduction: {
        single: fedStdSingle,
        mfs: fedStdSingle,
        mfj: fedStdMfj,
        hoh: fedStdHoh,
      },
      mandatoryPrograms: [],
      neighborStates: ['WA', 'OR', 'UT', 'MT'],
      primaryKeyword: 'Idaho Paycheck Calculator',
      seoTitle: 'Idaho Paycheck Calculator (2026–2027) – 5.30% Flat ID Tax',
      seoDescription:
        'Calculate 2026 & 2027 Idaho salary and hourly take-home pay with ID’s 5.30% flat income tax, federal-aligned standard deductions, IRS Pub 15-T, and FICA caps.',
      summaryNote:
        'Idaho levies a flat 5.30% individual income tax rate (enacted under H.B. 40) with federal-aligned standard deductions and no city wage taxes.',
      defaultLocalId: 'ID_NONE',
    },
    IA: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://revenue.iowa.gov/taxes/tax-guidance/individual-income-tax',
      source_label: 'Iowa Department of Revenue',
      status: 'verified',
      code: 'IA',
      slug: 'iowa',
      name: 'Iowa',
      tier: 'B',
      taxType: 'flat',
      flatRate: 0.038,
      standardDeduction: {
        single: fedStdSingle,
        mfs: fedStdSingle,
        mfj: fedStdMfj,
        hoh: fedStdHoh,
      },
      mandatoryPrograms: [],
      neighborStates: ['IL', 'MN', 'MO', 'NE'],
      primaryKeyword: 'Iowa Paycheck Calculator',
      seoTitle: 'Iowa Paycheck Calculator (2026–2027) – 3.80% Flat IA Tax',
      seoDescription:
        'Calculate 2026 & 2027 Iowa salary and hourly take-home pay with IA’s 3.80% flat tax rate, Illinois reciprocity rules, IRS Pub 15-T withholding, and FICA.',
      summaryNote:
        'Iowa completed its transition to a flat 3.80% personal income tax rate (S.F. 2442) anchored to federal taxable income, with an active IL–IA commuter reciprocity treaty.',
      defaultLocalId: 'IA_NONE',
    },
    KY: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://revenue.ky.gov/Individual/Pages/default.aspx',
      source_label:
        taxYear === 2027
          ? 'Kentucky Department of Revenue (2027 Withholding Formula)'
          : 'Kentucky Department of Revenue',
      status: 'verified',
      code: 'KY',
      slug: 'kentucky',
      name: 'Kentucky',
      tier: 'B',
      taxType: 'flat',
      flatRate: 0.035,
      standardDeduction:
        taxYear === 2027
          ? { single: 3470, mfs: 3470, mfj: 6940, hoh: 3470 }
          : { single: 3360, mfs: 3360, mfj: 6720, hoh: 3360 },
      mandatoryPrograms: [],
      neighborStates: ['IN', 'OH', 'TN', 'VA'],
      primaryKeyword: 'Kentucky Paycheck Calculator',
      seoTitle: 'Kentucky Paycheck Calculator (2026–2027) – 3.50% KY & Local',
      seoDescription:
        'Calculate 2026 & 2027 Kentucky salary and hourly take-home pay with KY’s 3.50% flat state tax, Louisville & Lexington occupational taxes, and IRS Pub 15-T.',
      summaryNote:
        taxYear === 2027
          ? 'Kentucky retains its 3.50% flat individual income tax for 2027 (HB 1 revenue trigger not met) with an inflation-adjusted $3,470 Single / $6,940 MFJ standard deduction, plus Louisville (2.20%) and Lexington (2.25%) occupational taxes.'
          : 'Kentucky reduced its flat individual income tax from 4.00% to 3.50% effective Jan 1, 2026 ($3,360/$6,720 std deduction), paired with local occupational taxes in Louisville (2.20%) and Lexington (2.25%).',
      defaultLocalId: 'KY_NONE',
    },
    LA: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://revenue.louisiana.gov/',
      source_label: 'Louisiana Department of Revenue (Act 11)',
      status: 'verified',
      code: 'LA',
      slug: 'louisiana',
      name: 'Louisiana',
      tier: 'B',
      taxType: 'flat',
      flatRate: 0.03,
      standardDeduction: { single: 12500, mfs: 12500, mfj: 25000, hoh: 12500 },
      mandatoryPrograms: [],
      neighborStates: ['TX', 'AR', 'MS', 'AL'],
      primaryKeyword: 'Louisiana Paycheck Calculator',
      seoTitle: 'Louisiana Paycheck Calculator (2026–2027) – 3.00% Flat LA Tax',
      seoDescription:
        'Calculate 2026 & 2027 Louisiana salary and hourly take-home pay with LA’s 3.00% flat income tax, $12.5K/$25K standard deduction, IRS Pub 15-T, and FICA.',
      summaryNote:
        'Under Act 11, Louisiana replaced its progressive brackets with a flat 3.00% individual income tax and a $12,500 Single / $25,000 MFJ standard deduction.',
      defaultLocalId: 'LA_NONE',
    },
    MI: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://www.michigan.gov/taxes/iit',
      source_label: 'Michigan Department of Treasury',
      status: 'verified',
      code: 'MI',
      slug: 'michigan',
      name: 'Michigan',
      tier: 'B',
      taxType: 'flat',
      flatRate: 0.0425,
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      personalExemption: {
        single: miExemption,
        mfs: miExemption,
        mfj: miExemption * 2,
        hoh: miExemption,
      },
      mandatoryPrograms: [],
      neighborStates: ['OH', 'IN', 'IL', 'WI'],
      primaryKeyword: 'Michigan Paycheck Calculator',
      seoTitle: 'Michigan Paycheck Calculator (2026–2027) – 4.25% MI & Detroit',
      seoDescription:
        'Calculate 2026 & 2027 Michigan salary and hourly take-home pay with MI’s 4.25% flat tax, Detroit (2.40%/1.20%) & Grand Rapids city tax, and IRS Pub 15-T.',
      summaryNote: `Michigan imposes a flat 4.25% state tax with a $${miExemption.toLocaleString()} personal exemption (${taxYear}), plus optional city wage taxes in Detroit (2.40% Res / 1.20% Non-Res) and Grand Rapids.`,
      defaultLocalId: 'MI_NONE',
    },
    MS: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://www.dor.ms.gov/individual',
      source_label: 'Mississippi Department of Revenue',
      status: 'verified',
      code: 'MS',
      slug: 'mississippi',
      name: 'Mississippi',
      tier: 'B',
      taxType: 'flat',
      flatRate: msRate,
      standardDeduction: { single: 2300, mfs: 2300, mfj: 4600, hoh: 3400 },
      // Combines statutory personal exemption ($6K Single / $12K MFJ) + $10,000 0% statutory zero bracket
      personalExemption: { single: 16000, mfs: 16000, mfj: 22000, hoh: 18000 },
      mandatoryPrograms: [],
      neighborStates: ['AL', 'LA', 'TN', 'AR'],
      primaryKeyword: 'Mississippi Paycheck Calculator',
      seoTitle: 'Mississippi Paycheck Calculator (2026–2027) – 4.0% / 3.75% MS',
      seoDescription:
        'Calculate 2026 & 2027 Mississippi salary and hourly take-home pay with MS’s 4.00%/3.75% flat tax above $10K, standard deduction, IRS Pub 15-T, and FICA.',
      summaryNote: `Mississippi taxes income above the $10,000 zero bracket at a flat ${(msRate * 100).toFixed(2)}% in ${taxYear} (4.00% in 2026, stepping down to 3.75% in 2027) with no local city wage tax.`,
      defaultLocalId: 'MS_NONE',
    },
    UT: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://incometax.utah.gov/',
      source_label: 'Utah State Tax Commission (S.B. 60 & Pub 14)',
      status: 'verified',
      code: 'UT',
      slug: 'utah',
      name: 'Utah',
      tier: 'B',
      taxType: 'flat',
      flatRate: 0.0445,
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      // Utah taxpayer credit equals 6% of federal standard deduction (simplified non-phased baseline)
      personalExemptionCredit: {
        single: Math.round(fedStdSingle * 0.06),
        mfs: Math.round(fedStdSingle * 0.06),
        mfj: Math.round(fedStdMfj * 0.06),
        hoh: Math.round(fedStdHoh * 0.06),
      },
      mandatoryPrograms: [],
      neighborStates: ['CO', 'AZ', 'NV', 'ID'],
      primaryKeyword: 'Utah Paycheck Calculator',
      seoTitle: 'Utah Paycheck Calculator (2026–2027) – 4.45% Flat UT Tax',
      seoDescription:
        'Calculate 2026 & 2027 Utah salary and hourly take-home pay with UT’s 4.45% flat income tax (S.B. 60), Utah taxpayer credit, IRS Pub 15-T, and FICA.',
      summaryNote:
        'Under S.B. 60 (retroactive to Jan 1, 2026 and continuing in 2027), Utah levies a flat 4.45% income tax offset by the Utah Taxpayer Tax Credit (6% of federal standard deduction, subject to statutory phase-out) with no local wage taxes.',
      defaultLocalId: 'UT_NONE',
    },

    // --- TIER C: PROGRESSIVE, LOCAL & MANDATORY LEAVE JURISDICTIONS (21 new -> 28 total) ---
    AL: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://www.revenue.alabama.gov/individual-corporate/',
      source_label: 'Alabama Department of Revenue',
      status: 'verified',
      code: 'AL',
      slug: 'alabama',
      name: 'Alabama',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: { single: 3000, mfs: 1500, mfj: 8500, hoh: 5200 },
      personalExemption: { single: 1500, mfs: 1500, mfj: 3000, hoh: 3000 },
      brackets: {
        single: [
          { min: 0, max: 500, rate: 0.02 },
          { min: 500, max: 3000, rate: 0.04 },
          { min: 3000, max: null, rate: 0.05 },
        ],
        mfs: [
          { min: 0, max: 500, rate: 0.02 },
          { min: 500, max: 3000, rate: 0.04 },
          { min: 3000, max: null, rate: 0.05 },
        ],
        mfj: [
          { min: 0, max: 1000, rate: 0.02 },
          { min: 1000, max: 6000, rate: 0.04 },
          { min: 6000, max: null, rate: 0.05 },
        ],
        hoh: [
          { min: 0, max: 500, rate: 0.02 },
          { min: 500, max: 3000, rate: 0.04 },
          { min: 3000, max: null, rate: 0.05 },
        ],
      },
      mandatoryPrograms: [],
      neighborStates: ['GA', 'FL', 'TN', 'MS'],
      primaryKeyword: 'Alabama Paycheck Calculator',
      seoTitle: 'Alabama Paycheck Calculator (2026–2027) – AL & Birmingham Tax',
      seoDescription:
        'Calculate 2026 & 2027 Alabama salary and hourly take-home pay with AL brackets (2%–5%), Birmingham 1% occupational tax, IRS Pub 15-T, and pay stub checks.',
      summaryNote:
        'Alabama uses three progressive brackets (2%, 4%, and 5% above $3,000 Single / $6,000 MFJ) plus optional municipal occupational taxes such as Birmingham (1.00%).',
      defaultLocalId: 'AL_NONE',
    },
    AR: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://www.dfa.arkansas.gov/income-tax/individual-income-tax/',
      source_label: 'Arkansas Dept. of Finance and Administration',
      status: 'verified',
      code: 'AR',
      slug: 'arkansas',
      name: 'Arkansas',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: { single: 2410, mfs: 2410, mfj: 4820, hoh: 2410 },
      brackets: {
        single: [
          { min: 0, max: 4500, rate: 0.02 },
          { min: 4500, max: null, rate: 0.039 },
        ],
        mfs: [
          { min: 0, max: 4500, rate: 0.02 },
          { min: 4500, max: null, rate: 0.039 },
        ],
        mfj: [
          { min: 0, max: 4500, rate: 0.02 },
          { min: 4500, max: null, rate: 0.039 },
        ],
        hoh: [
          { min: 0, max: 4500, rate: 0.02 },
          { min: 4500, max: null, rate: 0.039 },
        ],
      },
      mandatoryPrograms: [],
      neighborStates: ['TX', 'MO', 'TN', 'LA'],
      primaryKeyword: 'Arkansas Paycheck Calculator',
      seoTitle: 'Arkansas Paycheck Calculator (2026–2027) – 3.90% Top AR Rate',
      seoDescription:
        'Calculate 2026 & 2027 Arkansas salary and hourly take-home pay with AR’s 2.00%–3.90% brackets, standard deduction, IRS Pub 15-T withholding, and FICA caps.',
      summaryNote:
        'Arkansas simplified its individual income tax to two tiers (2.00% up to $4,500 and 3.90% top marginal rate) with no local city payroll income taxes.',
      defaultLocalId: 'AR_NONE',
    },
    CT: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://portal.ct.gov/DRS/Withholding/Withholding-Forms',
      source_label: 'Connecticut DRS & CT Paid Leave Authority',
      status: 'verified',
      code: 'CT',
      slug: 'connecticut',
      name: 'Connecticut',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      brackets: {
        single: [
          { min: 0, max: 10000, rate: 0.02 },
          { min: 10000, max: 50000, rate: 0.045 },
          { min: 50000, max: 100000, rate: 0.055 },
          { min: 100000, max: 200000, rate: 0.06 },
          { min: 200000, max: 250000, rate: 0.065 },
          { min: 250000, max: 500000, rate: 0.069 },
          { min: 500000, max: null, rate: 0.0699 },
        ],
        mfs: [
          { min: 0, max: 10000, rate: 0.02 },
          { min: 10000, max: 50000, rate: 0.045 },
          { min: 50000, max: 100000, rate: 0.055 },
          { min: 100000, max: 200000, rate: 0.06 },
          { min: 200000, max: 250000, rate: 0.065 },
          { min: 250000, max: 500000, rate: 0.069 },
          { min: 500000, max: null, rate: 0.0699 },
        ],
        mfj: [
          { min: 0, max: 20000, rate: 0.02 },
          { min: 20000, max: 100000, rate: 0.045 },
          { min: 100000, max: 200000, rate: 0.055 },
          { min: 200000, max: 400000, rate: 0.06 },
          { min: 400000, max: 500000, rate: 0.065 },
          { min: 500000, max: 1000000, rate: 0.069 },
          { min: 1000000, max: null, rate: 0.0699 },
        ],
        hoh: [
          { min: 0, max: 16000, rate: 0.02 },
          { min: 16000, max: 80000, rate: 0.045 },
          { min: 80000, max: 160000, rate: 0.055 },
          { min: 160000, max: 320000, rate: 0.06 },
          { min: 320000, max: 400000, rate: 0.065 },
          { min: 400000, max: 800000, rate: 0.069 },
          { min: 800000, max: null, rate: 0.0699 },
        ],
      },
      mandatoryPrograms: [
        {
          id: 'CT_PL',
          name: 'Connecticut Paid Leave (CTPL)',
          shortLabel: 'CT Paid Leave',
          totalRate: 0.005,
          employeeRate: 0.005,
          wageCap: ssCap,
          description: `0.50% employee-funded payroll deduction capped at the ${taxYear} SSA wage base ($${ssCap.toLocaleString()}).`,
          effective_date: `${taxYear}-01-01`,
          source_url: 'https://www.ctpaidleave.org/',
        },
      ],
      neighborStates: ['NY', 'MA', 'RI', 'NJ'],
      primaryKeyword: 'Connecticut Paycheck Calculator',
      seoTitle: 'Connecticut Paycheck Calculator (2026–2027) – CT Tax & CTPL',
      seoDescription:
        'Calculate 2026 & 2027 Connecticut salary and hourly take-home pay with CT’s 7 tax brackets (2%–6.99%), 0.50% CT Paid Leave cap, and IRS Pub 15-T withholding.',
      summaryNote: `Connecticut stacks 7 progressive income tax brackets (2.00%–6.99%) with mandatory 0.50% Connecticut Paid Leave (capped at $${ssCap.toLocaleString()}) and no local city income tax.`,
      defaultLocalId: 'CT_NONE',
    },
    DC: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://otr.cfo.dc.gov/page/individual-income-tax-filing-faqs',
      source_label: 'DC Office of Tax and Revenue (OTR)',
      status: 'verified',
      code: 'DC',
      slug: 'district-of-columbia',
      name: 'District of Columbia',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: {
        single: fedStdSingle,
        mfs: fedStdSingle,
        mfj: fedStdMfj,
        hoh: fedStdHoh,
      },
      brackets: {
        single: [
          { min: 0, max: 10000, rate: 0.04 },
          { min: 10000, max: 40000, rate: 0.06 },
          { min: 40000, max: 60000, rate: 0.065 },
          { min: 60000, max: 250000, rate: 0.085 },
          { min: 250000, max: 500000, rate: 0.0925 },
          { min: 500000, max: 1000000, rate: 0.0975 },
          { min: 1000000, max: null, rate: 0.1075 },
        ],
        mfs: [
          { min: 0, max: 10000, rate: 0.04 },
          { min: 10000, max: 40000, rate: 0.06 },
          { min: 40000, max: 60000, rate: 0.065 },
          { min: 60000, max: 250000, rate: 0.085 },
          { min: 250000, max: 500000, rate: 0.0925 },
          { min: 500000, max: 1000000, rate: 0.0975 },
          { min: 1000000, max: null, rate: 0.1075 },
        ],
        mfj: [
          { min: 0, max: 10000, rate: 0.04 },
          { min: 10000, max: 40000, rate: 0.06 },
          { min: 40000, max: 60000, rate: 0.065 },
          { min: 60000, max: 250000, rate: 0.085 },
          { min: 250000, max: 500000, rate: 0.0925 },
          { min: 500000, max: 1000000, rate: 0.0975 },
          { min: 1000000, max: null, rate: 0.1075 },
        ],
        hoh: [
          { min: 0, max: 10000, rate: 0.04 },
          { min: 10000, max: 40000, rate: 0.06 },
          { min: 40000, max: 60000, rate: 0.065 },
          { min: 60000, max: 250000, rate: 0.085 },
          { min: 250000, max: 500000, rate: 0.0925 },
          { min: 500000, max: 1000000, rate: 0.0975 },
          { min: 1000000, max: null, rate: 0.1075 },
        ],
      },
      mandatoryPrograms: [],
      neighborStates: ['MD', 'VA', 'PA', 'DE'],
      primaryKeyword: 'Washington DC Paycheck Calculator',
      seoTitle: 'DC Paycheck Calculator (2026–2027) – Washington DC Salary',
      seoDescription:
        'Calculate 2026 & 2027 Washington DC salary and hourly take-home pay with DC brackets (4%–10.75%), MD/VA commuter reciprocity (Form D-4A), and IRS Pub 15-T.',
      summaryNote:
        'Washington, D.C. uses 7 progressive brackets (4.00%–10.75%) for DC residents. Under the DC Home Rule Act, non-resident commuters from MD, VA, and all other states are exempt (Form D-4A).',
      defaultLocalId: 'DC_NONE',
    },
    DE: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://revenue.delaware.gov/',
      source_label: 'Delaware Division of Revenue & DE Paid Leave',
      status: 'verified',
      code: 'DE',
      slug: 'delaware',
      name: 'Delaware',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: { single: 3250, mfs: 3250, mfj: 6500, hoh: 3250 },
      personalExemptionCredit: { single: 110, mfs: 110, mfj: 220, hoh: 110 },
      brackets: {
        single: [
          { min: 0, max: 2000, rate: 0.0 },
          { min: 2000, max: 5000, rate: 0.022 },
          { min: 5000, max: 10000, rate: 0.039 },
          { min: 10000, max: 20000, rate: 0.048 },
          { min: 20000, max: 25000, rate: 0.052 },
          { min: 25000, max: 60000, rate: 0.0555 },
          { min: 60000, max: null, rate: 0.066 },
        ],
        mfs: [
          { min: 0, max: 2000, rate: 0.0 },
          { min: 2000, max: 5000, rate: 0.022 },
          { min: 5000, max: 10000, rate: 0.039 },
          { min: 10000, max: 20000, rate: 0.048 },
          { min: 20000, max: 25000, rate: 0.052 },
          { min: 25000, max: 60000, rate: 0.0555 },
          { min: 60000, max: null, rate: 0.066 },
        ],
        mfj: [
          { min: 0, max: 2000, rate: 0.0 },
          { min: 2000, max: 5000, rate: 0.022 },
          { min: 5000, max: 10000, rate: 0.039 },
          { min: 10000, max: 20000, rate: 0.048 },
          { min: 20000, max: 25000, rate: 0.052 },
          { min: 25000, max: 60000, rate: 0.0555 },
          { min: 60000, max: null, rate: 0.066 },
        ],
        hoh: [
          { min: 0, max: 2000, rate: 0.0 },
          { min: 2000, max: 5000, rate: 0.022 },
          { min: 5000, max: 10000, rate: 0.039 },
          { min: 10000, max: 20000, rate: 0.048 },
          { min: 20000, max: 25000, rate: 0.052 },
          { min: 25000, max: 60000, rate: 0.0555 },
          { min: 60000, max: null, rate: 0.066 },
        ],
      },
      mandatoryPrograms: [
        {
          id: 'DE_PFML',
          name: 'Delaware Paid Leave (Healthy Delaware Families Act)',
          shortLabel: 'DE PFML',
          totalRate: 0.008,
          employeeRate: 0.004,
          wageCap: ssCap,
          description: `0.80% total rate (50% employee share = 0.40%) capped at the ${taxYear} SSA wage base ($${ssCap.toLocaleString()}).`,
          effective_date: `${taxYear}-01-01`,
          source_url: 'https://labor.delaware.gov/delaware-paid-leave-is-coming/',
        },
      ],
      neighborStates: ['PA', 'MD', 'NJ', 'DC'],
      primaryKeyword: 'Delaware Paycheck Calculator',
      seoTitle: 'Delaware Paycheck Calculator (2026–2027) – DE, PFML & City',
      seoDescription:
        'Calculate 2026 & 2027 Delaware salary and hourly take-home pay with DE brackets (2.2%–6.6%), 0.40% DE Paid Leave, Wilmington 1.25% tax, and IRS Pub 15-T.',
      summaryNote: `Delaware combines progressive brackets (up to 6.60% above $60,000), mandatory Delaware Paid Leave (0.40% employee share up to $${ssCap.toLocaleString()}), and optional Wilmington 1.25% city wage tax.`,
      defaultLocalId: 'DE_NONE',
    },
    HI: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://tax.hawaii.gov/',
      source_label: 'Hawaii Dept. of Taxation & DLIR',
      status: 'verified',
      code: 'HI',
      slug: 'hawaii',
      name: 'Hawaii',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: { single: 4400, mfs: 4400, mfj: 8800, hoh: 6424 },
      personalExemption: { single: 1144, mfs: 1144, mfj: 2288, hoh: 1144 },
      brackets: {
        single: [
          { min: 0, max: 9600, rate: 0.014 },
          { min: 9600, max: 14400, rate: 0.032 },
          { min: 14400, max: 19200, rate: 0.055 },
          { min: 19200, max: 24000, rate: 0.064 },
          { min: 24000, max: 36000, rate: 0.068 },
          { min: 36000, max: 48000, rate: 0.072 },
          { min: 48000, max: 125000, rate: 0.076 },
          { min: 125000, max: 175000, rate: 0.079 },
          { min: 175000, max: 225000, rate: 0.0825 },
          { min: 225000, max: 275000, rate: 0.09 },
          { min: 275000, max: 325000, rate: 0.1 },
          { min: 325000, max: null, rate: 0.11 },
        ],
        mfs: [
          { min: 0, max: 9600, rate: 0.014 },
          { min: 9600, max: 14400, rate: 0.032 },
          { min: 14400, max: 19200, rate: 0.055 },
          { min: 19200, max: 24000, rate: 0.064 },
          { min: 24000, max: 36000, rate: 0.068 },
          { min: 36000, max: 48000, rate: 0.072 },
          { min: 48000, max: 125000, rate: 0.076 },
          { min: 125000, max: 175000, rate: 0.079 },
          { min: 175000, max: 225000, rate: 0.0825 },
          { min: 225000, max: 275000, rate: 0.09 },
          { min: 275000, max: 325000, rate: 0.1 },
          { min: 325000, max: null, rate: 0.11 },
        ],
        mfj: [
          { min: 0, max: 19200, rate: 0.014 },
          { min: 19200, max: 28800, rate: 0.032 },
          { min: 28800, max: 38400, rate: 0.055 },
          { min: 38400, max: 48000, rate: 0.064 },
          { min: 48000, max: 72000, rate: 0.068 },
          { min: 72000, max: 96000, rate: 0.072 },
          { min: 96000, max: 250000, rate: 0.076 },
          { min: 250000, max: 350000, rate: 0.079 },
          { min: 350000, max: 450000, rate: 0.0825 },
          { min: 450000, max: 550000, rate: 0.09 },
          { min: 550000, max: 650000, rate: 0.1 },
          { min: 650000, max: null, rate: 0.11 },
        ],
        hoh: [
          { min: 0, max: 14400, rate: 0.014 },
          { min: 14400, max: 21600, rate: 0.032 },
          { min: 21600, max: 28800, rate: 0.055 },
          { min: 28800, max: 36000, rate: 0.064 },
          { min: 36000, max: 54000, rate: 0.068 },
          { min: 54000, max: 72000, rate: 0.072 },
          { min: 72000, max: 187500, rate: 0.076 },
          { min: 187500, max: 262500, rate: 0.079 },
          { min: 262500, max: 337500, rate: 0.0825 },
          { min: 337500, max: 412500, rate: 0.09 },
          { min: 412500, max: 487500, rate: 0.1 },
          { min: 487500, max: null, rate: 0.11 },
        ],
      },
      mandatoryPrograms: [
        {
          id: 'HI_TDI',
          name: 'Hawaii Temporary Disability Insurance (TDI)',
          shortLabel: 'HI TDI',
          totalRate: 0.005,
          employeeRate: 0.005,
          wageCap: 75400,
          annualMaxWithholding: 377,
          description: 'Up to 0.50% employee TDI share capped at ~$7.25/week ($377/yr statutory maximum).',
          effective_date: `${taxYear}-01-01`,
          source_url: 'https://labor.hawaii.gov/dcd/home/about-tdi/',
        },
      ],
      neighborStates: ['CA', 'WA', 'OR', 'AK'],
      primaryKeyword: 'Hawaii Paycheck Calculator',
      seoTitle: 'Hawaii Paycheck Calculator (2026–2027) – HI Brackets & TDI',
      seoDescription:
        'Calculate 2026 & 2027 Hawaii salary and hourly take-home pay with HI’s updated Act 46 brackets (1.4%–11%), HI TDI cap, IRS Pub 15-T withholding, and FICA.',
      summaryNote:
        'Hawaii applies 12 progressive brackets (1.40%–11.00%, expanded under Act 46) plus capped Hawaii Temporary Disability Insurance (HI TDI up to 0.50% / $377 max).',
      defaultLocalId: 'HI_NONE',
    },
    KS: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://www.ksrevenue.gov/perstaxtypes.html',
      source_label: 'Kansas Department of Revenue (S.B. 1)',
      status: 'verified',
      code: 'KS',
      slug: 'kansas',
      name: 'Kansas',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: { single: 3605, mfs: 3605, mfj: 8240, hoh: 6180 },
      personalExemption: { single: 9160, mfs: 9160, mfj: 18320, hoh: 9160 },
      brackets: {
        single: [
          { min: 0, max: 23000, rate: 0.052 },
          { min: 23000, max: null, rate: 0.0558 },
        ],
        mfs: [
          { min: 0, max: 23000, rate: 0.052 },
          { min: 23000, max: null, rate: 0.0558 },
        ],
        mfj: [
          { min: 0, max: 46000, rate: 0.052 },
          { min: 46000, max: null, rate: 0.0558 },
        ],
        hoh: [
          { min: 0, max: 23000, rate: 0.052 },
          { min: 23000, max: null, rate: 0.0558 },
        ],
      },
      mandatoryPrograms: [],
      neighborStates: ['MO', 'CO', 'OK', 'NE'],
      primaryKeyword: 'Kansas Paycheck Calculator',
      seoTitle: 'Kansas Paycheck Calculator (2026–2027) – 5.20% / 5.58% KS',
      seoDescription:
        'Calculate 2026 & 2027 Kansas salary and hourly take-home pay with KS’s two-tier S.B. 1 brackets (5.20%–5.58%), $9,160 exemption, IRS Pub 15-T, and FICA.',
      summaryNote:
        'Under S.B. 1, Kansas uses two progressive income tax brackets (5.20% and 5.58%) with an expanded $9,160 Single / $18,320 MFJ personal exemption and no city wage tax.',
      defaultLocalId: 'KS_NONE',
    },
    ME: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://www.maine.gov/revenue/taxes/income-estate-tax/individual-income-tax-1040me',
      source_label: 'Maine Revenue Services & ME Dept. of Labor',
      status: 'verified',
      code: 'ME',
      slug: 'maine',
      name: 'Maine',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: {
        single: fedStdSingle,
        mfs: fedStdSingle,
        mfj: fedStdMfj,
        hoh: fedStdHoh,
      },
      personalExemption: { single: 5150, mfs: 5150, mfj: 10300, hoh: 5150 },
      brackets: {
        single: [
          { min: 0, max: 26800, rate: 0.058 },
          { min: 26800, max: 63450, rate: 0.0675 },
          { min: 63450, max: null, rate: 0.0715 },
        ],
        mfs: [
          { min: 0, max: 26800, rate: 0.058 },
          { min: 26800, max: 63450, rate: 0.0675 },
          { min: 63450, max: null, rate: 0.0715 },
        ],
        mfj: [
          { min: 0, max: 53600, rate: 0.058 },
          { min: 53600, max: 126900, rate: 0.0675 },
          { min: 126900, max: null, rate: 0.0715 },
        ],
        hoh: [
          { min: 0, max: 40200, rate: 0.058 },
          { min: 40200, max: 95150, rate: 0.0675 },
          { min: 95150, max: null, rate: 0.0715 },
        ],
      },
      mandatoryPrograms: [
        {
          id: 'ME_PFML',
          name: 'Maine Paid Family & Medical Leave (PFML)',
          shortLabel: 'ME PFML',
          totalRate: 0.01,
          employeeRate: 0.005,
          wageCap: ssCap,
          description: `1.00% total statutory rate (max 0.50% employee share) capped at the ${taxYear} SSA wage base ($${ssCap.toLocaleString()}).`,
          effective_date: `${taxYear}-01-01`,
          source_url: 'https://www.maine.gov/paidleave/',
        },
      ],
      neighborStates: ['NH', 'MA', 'VT', 'NY'],
      primaryKeyword: 'Maine Paycheck Calculator',
      seoTitle: 'Maine Paycheck Calculator (2026–2027) – ME Tax & 0.5% PFML',
      seoDescription:
        'Calculate 2026 & 2027 Maine salary and hourly take-home pay with ME brackets (5.80%–7.15%), mandatory 0.50% Maine PFML cap, IRS Pub 15-T, and pay stub checks.',
      summaryNote: `Maine levies three progressive brackets (5.80%–7.15%) alongside mandatory Maine PFML employee payroll deductions (0.50% up to $${ssCap.toLocaleString()}).`,
      defaultLocalId: 'ME_NONE',
    },
    MN: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://www.revenue.state.mn.us/minnesota-income-tax-rates-and-brackets',
      source_label: 'Minnesota Dept. of Revenue & DEED Paid Leave',
      status: 'verified',
      code: 'MN',
      slug: 'minnesota',
      name: 'Minnesota',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: {
        single: mnStdSingle,
        mfs: mnStdSingle,
        mfj: mnStdMfj,
        hoh: mnStdHoh,
      },
      brackets: {
        single: [
          { min: 0, max: 32570, rate: 0.0535 },
          { min: 32570, max: 106990, rate: 0.068 },
          { min: 106990, max: 198630, rate: 0.0785 },
          { min: 198630, max: null, rate: 0.0985 },
        ],
        mfs: [
          { min: 0, max: 23810, rate: 0.0535 },
          { min: 23810, max: 94555, rate: 0.068 },
          { min: 94555, max: 165205, rate: 0.0785 },
          { min: 165205, max: null, rate: 0.0985 },
        ],
        mfj: [
          { min: 0, max: 47620, rate: 0.0535 },
          { min: 47620, max: 189110, rate: 0.068 },
          { min: 189110, max: 330410, rate: 0.0785 },
          { min: 330410, max: null, rate: 0.0985 },
        ],
        hoh: [
          { min: 0, max: 40100, rate: 0.0535 },
          { min: 40100, max: 160960, rate: 0.068 },
          { min: 160960, max: 264050, rate: 0.0785 },
          { min: 264050, max: null, rate: 0.0985 },
        ],
      },
      mandatoryPrograms: [
        {
          id: 'MN_PFML',
          name: 'Minnesota Paid Leave (PFML)',
          shortLabel: 'MN Paid Leave',
          totalRate: 0.0088,
          employeeRate: 0.0044,
          wageCap: ssCap,
          description: `0.88% total rate effective Jan 1, 2026 (employee share up to 0.44%) capped at the ${taxYear} SSA wage base ($${ssCap.toLocaleString()}).`,
          effective_date: `${taxYear}-01-01`,
          source_url: 'https://paidleave.mn.gov/',
        },
      ],
      neighborStates: ['WI', 'IA', 'ND', 'SD'],
      primaryKeyword: 'Minnesota Paycheck Calculator',
      seoTitle: 'Minnesota Paycheck Calculator (2026–2027) – MN Tax & PFML',
      seoDescription:
        'Calculate 2026 & 2027 Minnesota salary and hourly take-home pay with MN brackets (5.35%–9.85%), 0.44% MN Paid Leave, ND/MI reciprocity, and IRS Pub 15-T.',
      summaryNote: `Minnesota uses 4 progressive brackets (5.35%–9.85%) plus Minnesota Paid Leave (0.44% employee share effective Jan 1, 2026 up to $${ssCap.toLocaleString()}), with ND and MI reciprocity.`,
      defaultLocalId: 'MN_NONE',
    },
    MT: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://revenue.mt.gov/',
      source_label: 'Montana Department of Revenue',
      status: 'verified',
      code: 'MT',
      slug: 'montana',
      name: 'Montana',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: {
        single: fedStdSingle,
        mfs: fedStdSingle,
        mfj: fedStdMfj,
        hoh: fedStdHoh,
      },
      brackets: {
        single: [
          { min: 0, max: 21100, rate: 0.047 },
          { min: 21100, max: null, rate: 0.059 },
        ],
        mfs: [
          { min: 0, max: 21100, rate: 0.047 },
          { min: 21100, max: null, rate: 0.059 },
        ],
        mfj: [
          { min: 0, max: 42200, rate: 0.047 },
          { min: 42200, max: null, rate: 0.059 },
        ],
        hoh: [
          { min: 0, max: 31650, rate: 0.047 },
          { min: 31650, max: null, rate: 0.059 },
        ],
      },
      mandatoryPrograms: [],
      neighborStates: ['ID', 'WY', 'ND', 'SD'],
      primaryKeyword: 'Montana Paycheck Calculator',
      seoTitle: 'Montana Paycheck Calculator (2026–2027) – 4.70% / 5.90% MT',
      seoDescription:
        'Calculate 2026 & 2027 Montana salary and hourly take-home pay with MT’s 4.70%–5.90% brackets, federal-aligned standard deduction, ND reciprocity, and Pub 15-T.',
      summaryNote:
        'Montana anchors to federal taxable income with two simplified brackets (4.70% and 5.90%), no local city wage tax, and a commuter reciprocity agreement with North Dakota.',
      defaultLocalId: 'MT_NONE',
    },
    NE: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://revenue.nebraska.gov/individuals',
      source_label: 'Nebraska Department of Revenue (LB 754 & Circular EN)',
      status: 'verified',
      code: 'NE',
      slug: 'nebraska',
      name: 'Nebraska',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction:
        taxYear === 2027
          ? { single: 9100, mfs: 9100, mfj: 18200, hoh: 13400 }
          : { single: 8850, mfs: 8850, mfj: 17700, hoh: 13000 },
      personalExemptionCredit:
        taxYear === 2027
          ? { single: 181, mfs: 181, mfj: 362, hoh: 181 }
          : { single: 176, mfs: 176, mfj: 352, hoh: 176 },
      brackets:
        taxYear === 2027
          ? {
              single: [
                { min: 0, max: 4260, rate: 0.0246 },
                { min: 4260, max: 25570, rate: 0.0351 },
                { min: 25570, max: null, rate: 0.0399 },
              ],
              mfs: [
                { min: 0, max: 4260, rate: 0.0246 },
                { min: 4260, max: 25570, rate: 0.0351 },
                { min: 25570, max: null, rate: 0.0399 },
              ],
              mfj: [
                { min: 0, max: 8520, rate: 0.0246 },
                { min: 8520, max: 51150, rate: 0.0351 },
                { min: 51150, max: null, rate: 0.0399 },
              ],
              hoh: [
                { min: 0, max: 7960, rate: 0.0246 },
                { min: 7960, max: 40910, rate: 0.0351 },
                { min: 40910, max: null, rate: 0.0399 },
              ],
            }
          : {
              single: [
                { min: 0, max: 4030, rate: 0.0246 },
                { min: 4030, max: 24120, rate: 0.0351 },
                { min: 24120, max: null, rate: neTopRate },
              ],
              mfs: [
                { min: 0, max: 4030, rate: 0.0246 },
                { min: 4030, max: 24120, rate: 0.0351 },
                { min: 24120, max: null, rate: neTopRate },
              ],
              mfj: [
                { min: 0, max: 8040, rate: 0.0246 },
                { min: 8040, max: 48250, rate: 0.0351 },
                { min: 48250, max: null, rate: neTopRate },
              ],
              hoh: [
                { min: 0, max: 7520, rate: 0.0246 },
                { min: 7520, max: 38610, rate: 0.0351 },
                { min: 38610, max: null, rate: neTopRate },
              ],
            },
      mandatoryPrograms: [],
      neighborStates: ['IA', 'KS', 'CO', 'SD'],
      primaryKeyword: 'Nebraska Paycheck Calculator',
      seoTitle: 'Nebraska Paycheck Calculator (2026–2027) – 4.55% / 3.99% NE',
      seoDescription:
        'Calculate 2026 & 2027 Nebraska salary and hourly take-home pay with LB 754 top-rate cuts (4.55% in 2026 to 3.99% in 2027), IRS Pub 15-T, and FICA caps.',
      summaryNote:
        taxYear === 2027
          ? 'Under LB 754 and 2027 Circular EN, Nebraska’s top bracket drops to 3.99% (above $25,570 Single / $51,150 MFJ), with a $9,100/$18,200 standard deduction and $181 personal exemption credit.'
          : 'Under LB 754, Nebraska’s top bracket is 4.55% in 2026 (stepping down to 3.99% in 2027) with an $8,850/$17,700 standard deduction and $176 personal exemption credit.',
      defaultLocalId: 'NE_NONE',
    },
    NM: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://www.tax.newmexico.gov/individuals/personal-income-tax-information-overview/',
      source_label: 'New Mexico Taxation and Revenue Department',
      status: 'verified',
      code: 'NM',
      slug: 'new-mexico',
      name: 'New Mexico',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: {
        single: fedStdSingle,
        mfs: fedStdSingle,
        mfj: fedStdMfj,
        hoh: fedStdHoh,
      },
      brackets: {
        single: [
          { min: 0, max: 5500, rate: 0.015 },
          { min: 5500, max: 16500, rate: 0.032 },
          { min: 16500, max: 33500, rate: 0.043 },
          { min: 33500, max: 66500, rate: 0.047 },
          { min: 66500, max: 210000, rate: 0.049 },
          { min: 210000, max: null, rate: 0.059 },
        ],
        mfs: [
          { min: 0, max: 4000, rate: 0.015 },
          { min: 4000, max: 12500, rate: 0.032 },
          { min: 12500, max: 25000, rate: 0.043 },
          { min: 25000, max: 50000, rate: 0.047 },
          { min: 50000, max: 157500, rate: 0.049 },
          { min: 157500, max: null, rate: 0.059 },
        ],
        mfj: [
          { min: 0, max: 8000, rate: 0.015 },
          { min: 8000, max: 25000, rate: 0.032 },
          { min: 25000, max: 50000, rate: 0.043 },
          { min: 50000, max: 100000, rate: 0.047 },
          { min: 100000, max: 315000, rate: 0.049 },
          { min: 315000, max: null, rate: 0.059 },
        ],
        hoh: [
          { min: 0, max: 8000, rate: 0.015 },
          { min: 8000, max: 25000, rate: 0.032 },
          { min: 25000, max: 50000, rate: 0.043 },
          { min: 50000, max: 100000, rate: 0.047 },
          { min: 100000, max: 315000, rate: 0.049 },
          { min: 315000, max: null, rate: 0.059 },
        ],
      },
      mandatoryPrograms: [],
      neighborStates: ['AZ', 'CO', 'TX', 'OK'],
      primaryKeyword: 'New Mexico Paycheck Calculator',
      seoTitle: 'New Mexico Paycheck Calculator (2026–2027) – 1.5%–5.9% NM',
      seoDescription:
        'Calculate 2026 & 2027 New Mexico salary and hourly take-home pay with NM’s updated 6 brackets (1.50%–5.90%), federal-aligned standard deduction, and Pub 15-T.',
      summaryNote:
        'New Mexico applies 6 restructured progressive brackets (1.50%–5.90%, enacted via H.B. 252) with federal-aligned standard deductions and no city wage tax.',
      defaultLocalId: 'NM_NONE',
    },
    ND: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://www.tax.nd.gov/individual',
      source_label: 'North Dakota Office of State Tax Commissioner',
      status: 'verified',
      code: 'ND',
      slug: 'north-dakota',
      name: 'North Dakota',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: {
        single: fedStdSingle,
        mfs: fedStdSingle,
        mfj: fedStdMfj,
        hoh: fedStdHoh,
      },
      brackets: {
        single: [
          { min: 0, max: 48475, rate: 0.0 },
          { min: 48475, max: 244825, rate: 0.0195 },
          { min: 244825, max: null, rate: 0.025 },
        ],
        mfs: [
          { min: 0, max: 40487, rate: 0.0 },
          { min: 40487, max: 148075, rate: 0.0195 },
          { min: 148075, max: null, rate: 0.025 },
        ],
        mfj: [
          { min: 0, max: 80975, rate: 0.0 },
          { min: 80975, max: 296150, rate: 0.0195 },
          { min: 296150, max: null, rate: 0.025 },
        ],
        hoh: [
          { min: 0, max: 64950, rate: 0.0 },
          { min: 64950, max: 270500, rate: 0.0195 },
          { min: 270500, max: null, rate: 0.025 },
        ],
      },
      mandatoryPrograms: [],
      neighborStates: ['MN', 'MT', 'SD', 'WY'],
      primaryKeyword: 'North Dakota Paycheck Calculator',
      seoTitle: 'North Dakota Paycheck Calculator (2026–2027) – 0%–2.5% ND',
      seoDescription:
        'Calculate 2026 & 2027 North Dakota salary and hourly take-home pay with ND’s 0%–2.50% brackets, MN/MT reciprocity agreements, IRS Pub 15-T, and FICA caps.',
      summaryNote:
        'North Dakota exempts the first $48,475 Single / $80,975 MFJ of taxable income at 0%, then taxes above at just 1.95% and 2.50%, with MN and MT reciprocity treaties.',
      defaultLocalId: 'ND_NONE',
    },
    OH: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://tax.ohio.gov/',
      source_label: 'Ohio Department of Taxation (H.B. 96)',
      status: 'verified',
      code: 'OH',
      slug: 'ohio',
      name: 'Ohio',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      personalExemption: { single: 2400, mfs: 2400, mfj: 4800, hoh: 2400 },
      brackets: {
        single: [
          { min: 0, max: 26050, rate: 0.0 },
          { min: 26050, max: null, rate: 0.0275 },
        ],
        mfs: [
          { min: 0, max: 26050, rate: 0.0 },
          { min: 26050, max: null, rate: 0.0275 },
        ],
        mfj: [
          { min: 0, max: 26050, rate: 0.0 },
          { min: 26050, max: null, rate: 0.0275 },
        ],
        hoh: [
          { min: 0, max: 26050, rate: 0.0 },
          { min: 26050, max: null, rate: 0.0275 },
        ],
      },
      mandatoryPrograms: [],
      neighborStates: ['PA', 'MI', 'IN', 'KY'],
      primaryKeyword: 'Ohio Paycheck Calculator',
      seoTitle: 'Ohio Paycheck Calculator (2026–2027) – 2.75% OH & City Tax',
      seoDescription:
        'Calculate 2026 & 2027 Ohio salary and hourly take-home pay with OH’s 2.75% flat rate over $26,050, Columbus/Cleveland/Cincinnati municipal taxes, and Pub 15-T.',
      summaryNote:
        'Ohio levies 0% state tax up to $26,050 and a flat 2.75% above $26,050 (2026–2027), plus local municipal wage taxes in Columbus (2.50%), Cleveland (2.50%), and Cincinnati (1.80%).',
      defaultLocalId: 'OH_NONE',
    },
    OK: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://oklahoma.gov/tax/individuals.html',
      source_label: 'Oklahoma Tax Commission (H.B. 2764)',
      status: 'verified',
      code: 'OK',
      slug: 'oklahoma',
      name: 'Oklahoma',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: { single: 6350, mfs: 6350, mfj: 12700, hoh: 9350 },
      personalExemption: { single: 1000, mfs: 1000, mfj: 2000, hoh: 1000 },
      brackets: {
        single: [
          { min: 0, max: 2500, rate: 0.0025 },
          { min: 2500, max: 7200, rate: 0.025 },
          { min: 7200, max: null, rate: 0.045 },
        ],
        mfs: [
          { min: 0, max: 2500, rate: 0.0025 },
          { min: 2500, max: 7200, rate: 0.025 },
          { min: 7200, max: null, rate: 0.045 },
        ],
        mfj: [
          { min: 0, max: 5000, rate: 0.0025 },
          { min: 5000, max: 14400, rate: 0.025 },
          { min: 14400, max: null, rate: 0.045 },
        ],
        hoh: [
          { min: 0, max: 5000, rate: 0.0025 },
          { min: 5000, max: 14400, rate: 0.025 },
          { min: 14400, max: null, rate: 0.045 },
        ],
      },
      mandatoryPrograms: [],
      neighborStates: ['TX', 'KS', 'AR', 'MO'],
      primaryKeyword: 'Oklahoma Paycheck Calculator',
      seoTitle: 'Oklahoma Paycheck Calculator (2026–2027) – 4.50% Top OK Rate',
      seoDescription:
        'Calculate 2026 & 2027 Oklahoma salary and hourly take-home pay with OK’s reduced H.B. 2764 brackets (0.25%–4.50%), standard deduction, IRS Pub 15-T, and FICA.',
      summaryNote:
        'Under H.B. 2764 effective Jan 1, 2026, Oklahoma consolidated its brackets and lowered its top individual income tax rate from 4.75% to 4.50% with no local city wage tax.',
      defaultLocalId: 'OK_NONE',
    },
    OR: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://www.oregon.gov/dor/programs/individuals/pages/default.aspx',
      source_label:
        taxYear === 2027
          ? 'Oregon DOR (2027 Pub 150-206-436) & Paid Leave Oregon'
          : 'Oregon Dept. of Revenue & Paid Leave Oregon',
      status: 'verified',
      code: 'OR',
      slug: 'oregon',
      name: 'Oregon',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction:
        taxYear === 2027
          ? { single: 2910, mfs: 2910, mfj: 5820, hoh: 4700 }
          : { single: 2835, mfs: 2835, mfj: 5670, hoh: 4560 },
      personalExemptionCredit:
        taxYear === 2027
          ? { single: 263, mfs: 263, mfj: 526, hoh: 263 }
          : { single: 256, mfs: 256, mfj: 512, hoh: 256 },
      brackets:
        taxYear === 2027
          ? {
              single: [
                { min: 0, max: 4550, rate: 0.0475 },
                { min: 4550, max: 11400, rate: 0.0675 },
                { min: 11400, max: 125000, rate: 0.0875 },
                { min: 125000, max: null, rate: 0.099 },
              ],
              mfs: [
                { min: 0, max: 4550, rate: 0.0475 },
                { min: 4550, max: 11400, rate: 0.0675 },
                { min: 11400, max: 125000, rate: 0.0875 },
                { min: 125000, max: null, rate: 0.099 },
              ],
              mfj: [
                { min: 0, max: 9100, rate: 0.0475 },
                { min: 9100, max: 22800, rate: 0.0675 },
                { min: 22800, max: 250000, rate: 0.0875 },
                { min: 250000, max: null, rate: 0.099 },
              ],
              hoh: [
                { min: 0, max: 9100, rate: 0.0475 },
                { min: 9100, max: 22800, rate: 0.0675 },
                { min: 22800, max: 250000, rate: 0.0875 },
                { min: 250000, max: null, rate: 0.099 },
              ],
            }
          : {
              single: [
                { min: 0, max: 4400, rate: 0.0475 },
                { min: 4400, max: 11050, rate: 0.0675 },
                { min: 11050, max: 125000, rate: 0.0875 },
                { min: 125000, max: null, rate: 0.099 },
              ],
              mfs: [
                { min: 0, max: 4400, rate: 0.0475 },
                { min: 4400, max: 11050, rate: 0.0675 },
                { min: 11050, max: 125000, rate: 0.0875 },
                { min: 125000, max: null, rate: 0.099 },
              ],
              mfj: [
                { min: 0, max: 8800, rate: 0.0475 },
                { min: 8800, max: 22100, rate: 0.0675 },
                { min: 22100, max: 250000, rate: 0.0875 },
                { min: 250000, max: null, rate: 0.099 },
              ],
              hoh: [
                { min: 0, max: 8800, rate: 0.0475 },
                { min: 8800, max: 22100, rate: 0.0675 },
                { min: 22100, max: 250000, rate: 0.0875 },
                { min: 250000, max: null, rate: 0.099 },
              ],
            },
      mandatoryPrograms: [
        {
          id: 'OR_PLO',
          name: 'Paid Leave Oregon (PLO)',
          shortLabel: 'Paid Leave OR',
          totalRate: 0.01,
          employeeRate: 0.006,
          wageCap: ssCap,
          description: `1.00% total rate (60% employee share = 0.60%) capped at the ${taxYear} SSA wage base ($${ssCap.toLocaleString()}).`,
          effective_date: `${taxYear}-01-01`,
          source_url: 'https://paidleave.oregon.gov/',
        },
        {
          id: 'OR_STT',
          name: 'Oregon Statewide Transit Tax (STT)',
          shortLabel: 'OR Transit',
          totalRate: 0.001,
          employeeRate: 0.001,
          wageCap: null,
          description: '0.10% mandatory employee payroll transit tax on all Oregon wages with no wage cap.',
          effective_date: `${taxYear}-01-01`,
          source_url: 'https://www.oregon.gov/dor/programs/businesses/pages/statewide-transit-tax.aspx',
        },
      ],
      neighborStates: ['WA', 'CA', 'ID', 'NV'],
      primaryKeyword: 'Oregon Paycheck Calculator',
      seoTitle: 'Oregon Paycheck Calculator (2026–2027) – OR Tax, PLO & Transit',
      seoDescription:
        'Calculate 2026 & 2027 Oregon salary and hourly take-home pay with OR brackets (4.75%–9.90%), 0.60% Paid Leave Oregon, 0.10% OR Transit Tax, and Portland local.',
      summaryNote:
        taxYear === 2027
          ? 'Per 2027 Oregon DOR Pub 150-206-436, Oregon stacks indexed brackets (4.75%–9.90%; $2,910/$5,820 std deduction; $263 exemption credit), Paid Leave Oregon (0.60% up to $192,300), and 0.10% uncapped Statewide Transit Tax, plus Portland Metro SHS/PFA (PFA 0.8% hike delayed to 2028).'
          : `Oregon stacks progressive brackets (4.75%–9.90%), Paid Leave Oregon (0.60% employee share up to $${ssCap.toLocaleString()}), and 0.10% uncapped Statewide Transit Tax, plus Portland Metro high-earner local taxes.`,
      defaultLocalId: 'OR_NONE',
    },
    RI: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://tax.ri.gov/tax-sections/personal-income-tax',
      source_label: 'Rhode Island Division of Taxation & DLT',
      status: 'verified',
      code: 'RI',
      slug: 'rhode-island',
      name: 'Rhode Island',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: { single: 10900, mfs: 10900, mfj: 21800, hoh: 16350 },
      personalExemption: { single: 5100, mfs: 5100, mfj: 10200, hoh: 5100 },
      brackets: {
        single: [
          { min: 0, max: 79900, rate: 0.0375 },
          { min: 79900, max: 181650, rate: 0.0475 },
          { min: 181650, max: null, rate: 0.0599 },
        ],
        mfs: [
          { min: 0, max: 79900, rate: 0.0375 },
          { min: 79900, max: 181650, rate: 0.0475 },
          { min: 181650, max: null, rate: 0.0599 },
        ],
        mfj: [
          { min: 0, max: 79900, rate: 0.0375 },
          { min: 79900, max: 181650, rate: 0.0475 },
          { min: 181650, max: null, rate: 0.0599 },
        ],
        hoh: [
          { min: 0, max: 79900, rate: 0.0375 },
          { min: 79900, max: 181650, rate: 0.0475 },
          { min: 181650, max: null, rate: 0.0599 },
        ],
      },
      mandatoryPrograms: [
        {
          id: 'RI_TDI',
          name: 'Rhode Island Temporary Disability & Caregiver Insurance (TDI/TCI)',
          shortLabel: 'RI TDI/TCI',
          totalRate: 0.013,
          employeeRate: 0.013,
          wageCap: riTdiCap,
          description: `1.30% employee-paid TDI/TCI deduction capped at $${riTdiCap.toLocaleString()} taxable wages (${taxYear}).`,
          effective_date: `${taxYear}-01-01`,
          source_url: 'https://dlt.ri.gov/individuals/temporary-disability-caregiver-insurance',
        },
      ],
      neighborStates: ['MA', 'CT', 'NY', 'NH'],
      primaryKeyword: 'Rhode Island Paycheck Calculator',
      seoTitle: 'Rhode Island Paycheck Calculator (2026–2027) – RI Tax & TDI',
      seoDescription:
        'Calculate 2026 & 2027 Rhode Island salary and hourly take-home pay with RI brackets (3.75%–5.99%), 1.30% RI TDI/TCI cap, IRS Pub 15-T, and pay stub checks.',
      summaryNote: `Rhode Island combines 3 progressive income tax brackets (3.75%–5.99%) with mandatory 1.30% RI TDI/TCI payroll deductions capped at $${riTdiCap.toLocaleString()} in ${taxYear}.`,
      defaultLocalId: 'RI_NONE',
    },
    SC: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://dor.sc.gov/tax/individual-income',
      source_label: 'South Carolina Department of Revenue',
      status: 'verified',
      code: 'SC',
      slug: 'south-carolina',
      name: 'South Carolina',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: {
        single: fedStdSingle,
        mfs: fedStdSingle,
        mfj: fedStdMfj,
        hoh: fedStdHoh,
      },
      brackets: {
        single: [
          { min: 0, max: 3560, rate: 0.0 },
          { min: 3560, max: 17830, rate: 0.03 },
          { min: 17830, max: null, rate: 0.06 },
        ],
        mfs: [
          { min: 0, max: 3560, rate: 0.0 },
          { min: 3560, max: 17830, rate: 0.03 },
          { min: 17830, max: null, rate: 0.06 },
        ],
        mfj: [
          { min: 0, max: 3560, rate: 0.0 },
          { min: 3560, max: 17830, rate: 0.03 },
          { min: 17830, max: null, rate: 0.06 },
        ],
        hoh: [
          { min: 0, max: 3560, rate: 0.0 },
          { min: 3560, max: 17830, rate: 0.03 },
          { min: 17830, max: null, rate: 0.06 },
        ],
      },
      mandatoryPrograms: [],
      neighborStates: ['NC', 'GA', 'FL', 'VA'],
      primaryKeyword: 'South Carolina Paycheck Calculator',
      seoTitle: 'South Carolina Paycheck Calculator (2026–2027) – 0%–6.0% SC',
      seoDescription:
        'Calculate 2026 & 2027 South Carolina salary and hourly take-home pay with SC’s 0%–6.00% brackets, federal-aligned standard deduction, IRS Pub 15-T, and FICA.',
      summaryNote:
        'South Carolina taxes federal taxable income across three brackets (0%, 3.00%, and 6.00% top rate above $17,830) with no city or county wage taxes.',
      defaultLocalId: 'SC_NONE',
    },
    VT: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://tax.vermont.gov/business/withholding',
      source_label: 'Vermont Department of Taxes',
      status: 'verified',
      code: 'VT',
      slug: 'vermont',
      name: 'Vermont',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: { single: 7400, mfs: 7400, mfj: 14800, hoh: 11100 },
      personalExemption: { single: 5100, mfs: 5100, mfj: 10200, hoh: 5100 },
      brackets: {
        single: [
          { min: 0, max: 47900, rate: 0.0335 },
          { min: 47900, max: 116000, rate: 0.066 },
          { min: 116000, max: 242000, rate: 0.076 },
          { min: 242000, max: null, rate: 0.0875 },
        ],
        mfs: [
          { min: 0, max: 39975, rate: 0.0335 },
          { min: 39975, max: 96450, rate: 0.066 },
          { min: 96450, max: 147100, rate: 0.076 },
          { min: 147100, max: null, rate: 0.0875 },
        ],
        mfj: [
          { min: 0, max: 79950, rate: 0.0335 },
          { min: 79950, max: 192900, rate: 0.066 },
          { min: 192900, max: 294200, rate: 0.076 },
          { min: 294200, max: null, rate: 0.0875 },
        ],
        hoh: [
          { min: 0, max: 64150, rate: 0.0335 },
          { min: 64150, max: 165900, rate: 0.066 },
          { min: 165900, max: 268100, rate: 0.076 },
          { min: 268100, max: null, rate: 0.0875 },
        ],
      },
      mandatoryPrograms: [],
      neighborStates: ['NH', 'MA', 'NY', 'ME'],
      primaryKeyword: 'Vermont Paycheck Calculator',
      seoTitle: 'Vermont Paycheck Calculator (2026–2027) – 3.35%–8.75% VT',
      seoDescription:
        'Calculate 2026 & 2027 Vermont salary and hourly take-home pay with VT’s 4 progressive brackets (3.35%–8.75%), standard deduction, IRS Pub 15-T, and FICA.',
      summaryNote:
        'Vermont uses 4 progressive brackets (3.35%–8.75%) paired with Vermont standard deductions and personal exemptions, with no municipal city wage taxes.',
      defaultLocalId: 'VT_NONE',
    },
    WV: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://tax.wv.gov/Individuals/Pages/Individuals.aspx',
      source_label: 'West Virginia Tax Division',
      status: 'verified',
      code: 'WV',
      slug: 'west-virginia',
      name: 'West Virginia',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      personalExemption: { single: 2000, mfs: 2000, mfj: 4000, hoh: 2000 },
      brackets: {
        single: [
          { min: 0, max: 10000, rate: 0.0222 },
          { min: 10000, max: 25000, rate: 0.0296 },
          { min: 25000, max: 40000, rate: 0.0333 },
          { min: 40000, max: 60000, rate: 0.0444 },
          { min: 60000, max: null, rate: 0.0482 },
        ],
        mfs: [
          { min: 0, max: 5000, rate: 0.0222 },
          { min: 5000, max: 12500, rate: 0.0296 },
          { min: 12500, max: 20000, rate: 0.0333 },
          { min: 20000, max: 30000, rate: 0.0444 },
          { min: 30000, max: null, rate: 0.0482 },
        ],
        mfj: [
          { min: 0, max: 10000, rate: 0.0222 },
          { min: 10000, max: 25000, rate: 0.0296 },
          { min: 25000, max: 40000, rate: 0.0333 },
          { min: 40000, max: 60000, rate: 0.0444 },
          { min: 60000, max: null, rate: 0.0482 },
        ],
        hoh: [
          { min: 0, max: 10000, rate: 0.0222 },
          { min: 10000, max: 25000, rate: 0.0296 },
          { min: 25000, max: 40000, rate: 0.0333 },
          { min: 40000, max: 60000, rate: 0.0444 },
          { min: 60000, max: null, rate: 0.0482 },
        ],
      },
      mandatoryPrograms: [],
      neighborStates: ['VA', 'MD', 'PA', 'OH'],
      primaryKeyword: 'West Virginia Paycheck Calculator',
      seoTitle: 'West Virginia Paycheck Calculator (2026–2027) – 2.22%–4.82%',
      seoDescription:
        'Calculate 2026 & 2027 West Virginia salary and hourly take-home pay with WV’s reduced 2.22%–4.82% brackets, 5-state reciprocity (PA/VA/MD/OH/KY), and Pub 15-T.',
      summaryNote:
        'West Virginia reduced its 5 progressive brackets to 2.22%–4.82% and maintains commuter reciprocity agreements with KY, MD, OH, PA, and VA (Form WV/IT-104).',
      defaultLocalId: 'WV_NONE',
    },
    WI: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://www.revenue.wi.gov/',
      source_label: 'Wisconsin Department of Revenue',
      status: 'verified',
      code: 'WI',
      slug: 'wisconsin',
      name: 'Wisconsin',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: { single: 13560, mfs: 11930, mfj: 25110, hoh: 17510 },
      personalExemption: { single: 700, mfs: 700, mfj: 1400, hoh: 700 },
      brackets: {
        single: [
          { min: 0, max: 14680, rate: 0.035 },
          { min: 14680, max: 29370, rate: 0.044 },
          { min: 29370, max: 323290, rate: 0.053 },
          { min: 323290, max: null, rate: 0.0765 },
        ],
        mfs: [
          { min: 0, max: 9790, rate: 0.035 },
          { min: 9790, max: 19580, rate: 0.044 },
          { min: 19580, max: 215530, rate: 0.053 },
          { min: 215530, max: null, rate: 0.0765 },
        ],
        mfj: [
          { min: 0, max: 19580, rate: 0.035 },
          { min: 19580, max: 39150, rate: 0.044 },
          { min: 39150, max: 431060, rate: 0.053 },
          { min: 431060, max: null, rate: 0.0765 },
        ],
        hoh: [
          { min: 0, max: 14680, rate: 0.035 },
          { min: 14680, max: 29370, rate: 0.044 },
          { min: 29370, max: 323290, rate: 0.053 },
          { min: 323290, max: null, rate: 0.0765 },
        ],
      },
      mandatoryPrograms: [],
      neighborStates: ['IL', 'MN', 'IA', 'MI'],
      primaryKeyword: 'Wisconsin Paycheck Calculator',
      seoTitle: 'Wisconsin Paycheck Calculator (2026–2027) – 3.5%–7.65% WI',
      seoDescription:
        'Calculate 2026 & 2027 Wisconsin salary and hourly take-home pay with WI’s 4 brackets (3.50%–7.65%), IL/IN/KY/MI reciprocity (Form W-220), and IRS Pub 15-T.',
      summaryNote:
        'Wisconsin levies 4 progressive brackets (3.50%–7.65%) with no municipal city income tax and active commuter reciprocity agreements with IL, IN, KY, and MI.',
      defaultLocalId: 'WI_NONE',
    },
  };
}
