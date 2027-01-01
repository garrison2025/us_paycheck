import { buildPhase2StatesForYear } from './statesPhase2';
import type { StateCode, StateTaxRules, SupportedTaxYear } from './types';

function buildStatesForYear(taxYear: SupportedTaxYear): Record<StateCode, StateTaxRules> {
  const ssCap = taxYear === 2027 ? 192300 : 184500;
  const waPfmlTotal = taxYear === 2027 ? 0.012 : 0.0113;
  // WA ESD employee share ratio (WA ESD annual employee split)
  const waPfmlEmployee = Number((waPfmlTotal * (taxYear === 2027 ? 0.707 : 0.7143)).toFixed(6));
  const inRate = taxYear === 2027 ? 0.029 : 0.0295;
  const moTopRate = 0.047;
  const moStep = taxYear === 2027 ? 1392 : 1313;
  const moBrackets = [
    { min: 0, max: moStep, rate: 0.0 },
    { min: moStep, max: moStep * 2, rate: 0.02 },
    { min: moStep * 2, max: moStep * 3, rate: 0.025 },
    { min: moStep * 3, max: moStep * 4, rate: 0.03 },
    { min: moStep * 4, max: moStep * 5, rate: 0.035 },
    { min: moStep * 5, max: moStep * 6, rate: 0.04 },
    { min: moStep * 6, max: moStep * 7, rate: 0.045 },
    { min: moStep * 7, max: null, rate: moTopRate },
  ];
  const maSurtaxThreshold = taxYear === 2027 ? 1143700 : 1107750;
  const fedStdSingle = taxYear === 2027 ? 16600 : 16100;
  const fedStdMfj = taxYear === 2027 ? 33200 : 32200;
  const fedStdHoh = taxYear === 2027 ? 24925 : 24150;

  return {
    TX: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://comptroller.texas.gov/taxes/',
      source_label: 'Texas Comptroller of Public Accounts',
      status: 'verified',
      code: 'TX',
      slug: 'texas',
      name: 'Texas',
      tier: 'A',
      taxType: 'none',
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      mandatoryPrograms: [],
      neighborStates: ['CO', 'AZ', 'MO', 'FL'],
      primaryKeyword: 'Texas Paycheck Calculator',
      seoTitle: 'Texas Paycheck Calculator (2026–2027) – Salary & Hourly TX',
      seoDescription:
        'Calculate 2026 & 2027 Texas salary and hourly take-home pay with 0% TX income tax, IRS Pub 15-T withholding, FICA caps, 401(k) deferrals, and pay stub checks.',
      summaryNote: 'Texas levies 0% state personal income tax and has no local city wage taxes or mandatory state disability payroll deductions.',
      defaultLocalId: 'TX_NONE',
    },
    FL: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://floridarevenue.com/taxes/',
      source_label: 'Florida Department of Revenue',
      status: 'verified',
      code: 'FL',
      slug: 'florida',
      name: 'Florida',
      tier: 'A',
      taxType: 'none',
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      mandatoryPrograms: [],
      neighborStates: ['GA', 'NC', 'TX', 'NV'],
      primaryKeyword: 'Florida Paycheck Calculator',
      seoTitle: 'Florida Paycheck Calculator (2026–2027) – Salary & Hourly FL',
      seoDescription:
        'Calculate 2026 & 2027 Florida salary and hourly take-home pay with 0% FL state income tax, IRS Pub 15-T withholding, FICA caps, and pay stub verification.',
      summaryNote: 'Florida prohibits state personal income tax under its constitution, leaving only Federal Income Tax and FICA on W-2 paychecks.',
      defaultLocalId: 'FL_NONE',
    },
    NV: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://tax.nv.gov/',
      source_label: 'Nevada Department of Taxation',
      status: 'verified',
      code: 'NV',
      slug: 'nevada',
      name: 'Nevada',
      tier: 'A',
      taxType: 'none',
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      mandatoryPrograms: [],
      neighborStates: ['CA', 'AZ', 'WA', 'TX'],
      primaryKeyword: 'Nevada Paycheck Calculator',
      seoTitle: 'Nevada Paycheck Calculator (2026–2027) – Salary & Hourly NV',
      seoDescription:
        'Calculate 2026 & 2027 Nevada salary and hourly take-home pay with 0% NV state income tax, no local wage tax, IRS Pub 15-T withholding, and pay stub checks.',
      summaryNote: 'Nevada imposes no personal state income tax and no local municipal wage taxes on employee paychecks.',
      defaultLocalId: 'NV_NONE',
    },
    WA: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://paidleave.wa.gov/estimate-your-paid-leave-payments/',
      source_label: 'Washington ESD Paid Leave & WA Cares Fund',
      status: 'verified',
      code: 'WA',
      slug: 'washington',
      name: 'Washington',
      tier: 'A',
      taxType: 'none',
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      mandatoryPrograms: [
        {
          id: 'WA_CARES',
          name: 'WA Cares Long-Term Care Fund',
          shortLabel: 'WA Cares',
          totalRate: 0.0058,
          employeeRate: 0.0058,
          wageCap: null,
          description: '0.58% employee-paid payroll assessment on all WA wages with no wage cap.',
          effective_date: `${taxYear}-01-01`,
          source_url: 'https://wacaresfund.wa.gov/',
        },
        {
          id: 'WA_PFML',
          name: 'WA Paid Family & Medical Leave (PFML)',
          shortLabel: 'WA PFML',
          totalRate: waPfmlTotal,
          employeeRate: waPfmlEmployee,
          wageCap: ssCap,
          description: `${taxYear} total statutory rate ${(waPfmlTotal * 100).toFixed(2)}% (employee share ${(waPfmlEmployee * 100).toFixed(3)}%) capped at the SSA wage base ($${ssCap.toLocaleString()}).`,
          effective_date: `${taxYear}-01-01`,
          source_url: 'https://paidleave.wa.gov/estimate-your-paid-leave-payments/',
        },
      ],
      neighborStates: ['CA', 'NV', 'CO', 'TX'],
      primaryKeyword: 'Washington Paycheck Calculator',
      seoTitle: 'Washington Paycheck Calculator (2026–2027) – WA PFML & Cares',
      seoDescription:
        'Estimate 2026 & 2027 Washington salary and hourly take-home pay with 0% WA income tax, WA Cares (0.58%), WA PFML employee share, and IRS Pub 15-T withholding.',
      summaryNote: `Washington has 0% state income tax, but W-2 paychecks include mandatory WA Cares (0.58% uncapped) and WA PFML (${taxYear} total rate ${(waPfmlTotal * 100).toFixed(2)}% capped at $${ssCap.toLocaleString()}).`,
      defaultLocalId: 'WA_NONE',
    },
    IL: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://tax.illinois.gov/',
      source_label: 'Illinois Department of Revenue',
      status: 'verified',
      code: 'IL',
      slug: 'illinois',
      name: 'Illinois',
      tier: 'B',
      taxType: 'flat',
      flatRate: 0.0495,
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      personalExemption: {
        single: taxYear === 2027 ? 3025 : 2925,
        mfs: taxYear === 2027 ? 3025 : 2925,
        mfj: taxYear === 2027 ? 6050 : 5850,
        hoh: taxYear === 2027 ? 3025 : 2925,
      },
      mandatoryPrograms: [],
      neighborStates: ['IN', 'MO', 'PA', 'GA'],
      primaryKeyword: 'Illinois Paycheck Calculator & Estimator',
      seoTitle: 'Illinois Paycheck Calculator | Paycheck Estimator Illinois (2026)',
      seoDescription:
        'Calculate 2026 & 2027 Illinois salary and hourly take-home pay with 4.95% flat IL tax, personal exemptions, IRS Pub 15-T withholding, and pay stub checks.',
      summaryNote: 'Illinois applies a flat 4.95% individual income tax rate with a personal exemption allowance and no city-level payroll income taxes.',
      defaultLocalId: 'IL_NONE',
    },
    PA: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://www.phila.gov/services/payments-assistance-taxes/taxes/business-taxes/business-taxes-by-type/wage-tax-employers/',
      source_label: 'PA Dept. of Revenue & City of Philadelphia',
      status: 'verified',
      code: 'PA',
      slug: 'pennsylvania',
      name: 'Pennsylvania',
      tier: 'B',
      taxType: 'flat',
      flatRate: 0.0307,
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      mandatoryPrograms: [{
        id: 'PA_UC', name: 'Pennsylvania employee unemployment compensation',
        shortLabel: 'PA UC', totalRate: 0.0007, employeeRate: 0.0007, wageCap: null,
        description: 'Employee share on covered gross wages, without the employer wage cap.',
        effective_date: `${taxYear}-01-01`,
        source_url: 'https://www.pa.gov/agencies/dli/resources/for-employers-and-educators/how-to-file/uc-tax/yearly-tax-highlights',
      }],
      neighborStates: ['NJ', 'NY', 'MD', 'VA'],
      primaryKeyword: 'PA Paycheck Calculator (Pennsylvania & Philadelphia)',
      seoTitle: 'PA Paycheck Calculator – Pennsylvania & Philadelphia (2026–2027)',
      seoDescription:
        'Calculate 2026 & 2027 PA salary and hourly take-home pay with 3.07% Pennsylvania flat tax, July 1, 2026 Philadelphia Wage Tax rates, EIT/LST, and Pub 15-T.',
      summaryNote:
        taxYear === 2027
          ? 'Pennsylvania levies a flat 3.07% state tax (employee 401(k) deferrals remain PA-taxable) plus 0.07% employee UC. Philadelphia Wage Tax is 3.735% resident / 3.425% non-resident (verified through 2027-06-30); other municipalities levy EIT/LST.'
          : 'Pennsylvania levies a flat 3.07% state tax (employee 401(k) deferrals remain PA-taxable). Philadelphia Wage Tax adjusts on July 1, 2026 to 3.735% resident / 3.425% non-resident; other municipalities levy EIT/LST.',
      defaultLocalId: taxYear === 2027 ? 'PA_PHILA_RES' : 'PA_NONE',
    },
    NC: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: taxYear === 2027 ? 'https://www.ncdor.gov/income-tax-withholding-tables-and-instructions-employers/open' : 'https://www.ncdor.gov/taxes-forms/individual-income-tax',
      source_label: 'North Carolina Department of Revenue',
      status: 'verified',
      code: 'NC',
      slug: 'north-carolina',
      name: 'North Carolina',
      tier: 'B',
      taxType: 'flat',
      flatRate: taxYear === 2027 ? 0.0349 : 0.0399,
      standardDeduction: { single: 12750, mfs: 12750, mfj: 25500, hoh: 19125 },
      mandatoryPrograms: [],
      neighborStates: ['VA', 'GA', 'FL', 'MD'],
      primaryKeyword: 'NC Paycheck Calculator (North Carolina)',
      seoTitle: 'NC Paycheck Calculator – North Carolina Salary & Hourly 2026',
      seoDescription:
        'Calculate 2026 & 2027 North Carolina salary and hourly take-home pay with NC’s 3.99% flat tax rate, standard deduction, IRS Pub 15-T, and pay stub checks.',
      summaryNote: taxYear === 2027 ? '2027 NC payroll uses the 3.59% NC-4 annualized method with zero allowances. Annual income tax uses 3.49%.' : 'North Carolina reduced its flat individual income tax rate from 4.25% to 3.99% effective January 1, 2026, paired with a $12,750 Single / $25,500 MFJ standard deduction.',
      defaultLocalId: 'NC_NONE',
    },
    GA: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url:
        taxYear === 2027
          ? 'https://dor.georgia.gov/document/document/2027-employers-tax-guide/download'
          : 'https://dor.georgia.gov/taxes/important-tax-updates',
      source_label:
        taxYear === 2027
          ? 'Georgia DOR 2027 Employer’s Tax Guide'
          : 'Georgia Department of Revenue (H.B. 463)',
      status: 'verified',
      code: 'GA',
      slug: 'georgia',
      name: 'Georgia',
      tier: 'B',
      taxType: 'flat',
      flatRate: 0.0499,
      standardDeduction: { single: 15000, mfs: 15000, mfj: 30000, hoh: 15000 },
      mandatoryPrograms: [],
      neighborStates: ['FL', 'NC', 'VA', 'TX'],
      primaryKeyword: 'Georgia Paycheck Calculator & Estimator (GA)',
      seoTitle: 'Georgia Paycheck Calculator & Paycheck Estimator GA (2026–2027)',
      seoDescription:
        'Estimate 2026 & 2027 Georgia salary and hourly take-home pay with H.B. 463 4.99% flat GA tax, $15K/$30K deductions, Pub 15-T withholding, and OBBBA checks.',
      summaryNote:
        taxYear === 2027
          ? 'Per the official 2027 Georgia Employer’s Tax Guide, Georgia withholds at a flat 4.99% rate ($15,000 Single / $30,000 MFJ standard deduction). Note any further H.B. 463 reduction depends on statutory revenue triggers.'
          : 'Under H.B. 463 retroactive to Jan 1, 2026, Georgia lowered its flat tax rate from 5.19% to 4.99% ($15,000 Single / $30,000 MFJ standard deduction). Georgia does not automatically conform to federal OBBBA overtime/tips deductions.',
      defaultLocalId: 'GA_NONE',
    },
    IN: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://www.in.gov/dor/tax-forms/withholding-tax-forms/',
      source_label: 'Indiana Department of Revenue',
      status: 'verified',
      code: 'IN',
      slug: 'indiana',
      name: 'Indiana',
      tier: 'B',
      taxType: 'flat',
      flatRate: inRate,
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      personalExemption: { single: 1000, mfs: 1000, mfj: 2000, hoh: 1000 },
      mandatoryPrograms: [],
      neighborStates: ['IL', 'MO', 'PA', 'VA'],
      primaryKeyword: 'Indiana Paycheck Calculator',
      seoTitle: 'Indiana Paycheck Calculator (2026–2027) – IN State & County Tax',
      seoDescription:
        'Calculate 2026 & 2027 Indiana salary and hourly take-home pay with 2.95%/2.90% flat IN tax, county income tax rates (Marion, Lake, Hamilton), and IRS Pub 15-T.',
      summaryNote: `Indiana levies a ${(inRate * 100).toFixed(2)}% flat state rate in ${taxYear} (2.95% in 2026, scheduled 2.90% in 2027) plus county income tax rates that can update every January 1 and October 1.`,
      defaultLocalId: 'IN_MARION',
    },
    CO: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url:
        taxYear === 2027
          ? 'https://tax.colorado.gov/sites/default/files/2026-11/DR_1098_2027.pdf'
          : 'https://tax.colorado.gov/',
      source_label: 'Colorado Dept. of Revenue & FAMLI Division',
      status: 'verified',
      code: 'CO',
      slug: 'colorado',
      name: 'Colorado',
      tier: taxYear === 2027 ? 'C' : 'B',
      taxType: taxYear === 2027 ? 'progressive' : 'flat',
      ...(taxYear === 2027
        ? {
            brackets: {
              single: [
                { min: 0, max: 25000, rate: 0.037 },
                { min: 25000, max: 100000, rate: 0.042 },
                { min: 100000, max: 500000, rate: 0.044 },
                { min: 500000, max: 750000, rate: 0.074 },
                { min: 750000, max: 1000000, rate: 0.079 },
                { min: 1000000, max: null, rate: 0.084 },
              ],
              mfs: [
                { min: 0, max: 25000, rate: 0.037 },
                { min: 25000, max: 100000, rate: 0.042 },
                { min: 100000, max: 500000, rate: 0.044 },
                { min: 500000, max: 750000, rate: 0.074 },
                { min: 750000, max: 1000000, rate: 0.079 },
                { min: 1000000, max: null, rate: 0.084 },
              ],
              mfj: [
                { min: 0, max: 25000, rate: 0.037 },
                { min: 25000, max: 100000, rate: 0.042 },
                { min: 100000, max: 500000, rate: 0.044 },
                { min: 500000, max: 750000, rate: 0.074 },
                { min: 750000, max: 1000000, rate: 0.079 },
                { min: 1000000, max: null, rate: 0.084 },
              ],
              hoh: [
                { min: 0, max: 25000, rate: 0.037 },
                { min: 25000, max: 100000, rate: 0.042 },
                { min: 100000, max: 500000, rate: 0.044 },
                { min: 500000, max: 750000, rate: 0.074 },
                { min: 750000, max: 1000000, rate: 0.079 },
                { min: 1000000, max: null, rate: 0.084 },
              ],
            },
          }
        : { flatRate: 0.044 }),
      standardDeduction: {
        single: fedStdSingle,
        mfs: fedStdSingle,
        mfj: fedStdMfj,
        hoh: fedStdHoh,
      },
      mandatoryPrograms: [
        {
          id: 'CO_FAMLI',
          name: 'Colorado FAMLI Paid Leave',
          shortLabel: 'CO FAMLI',
          totalRate: taxYear === 2027 ? 0.0086 : 0.0088,
          employeeRate: taxYear === 2027 ? 0.0043 : 0.0044,
          wageCap: ssCap,
          annualMaxWithholding: taxYear === 2027 ? 826.89 : 811.8,
          description:
            taxYear === 2027
              ? '2027 total rate 0.86% split 50/50 (employee share 0.43%) capped at the SSA wage base ($192,300; max $826.89/yr).'
              : `2026 total rate 0.88% split 50/50 (employee share 0.44%) capped at the SSA wage base ($${ssCap.toLocaleString()}).`,
          effective_date: `${taxYear}-01-01`,
          source_url: 'https://famli.colorado.gov/',
        },
      ],
      neighborStates: ['AZ', 'TX', 'MO', 'NV'],
      primaryKeyword: 'Colorado Paycheck Calculator',
      seoTitle:
        taxYear === 2027
          ? 'Colorado Paycheck Calculator 2027 – 3.7%–8.4% & FAMLI'
          : 'Colorado Paycheck Calculator 2026 – 4.4% Flat & FAMLI',
      seoDescription:
        taxYear === 2027
          ? 'Estimate 2027 Colorado salary and hourly take-home pay with Amendment 87 progressive brackets (3.7%–8.4%), 0.43% CO FAMLI, and IRS Pub 15-T.'
          : 'Estimate 2026 Colorado salary and hourly take-home pay with 4.40% flat CO tax, 0.44% CO FAMLI paid leave, IRS Pub 15-T withholding, and OBBBA conformity.',
      summaryNote:
        taxYear === 2027
          ? 'Effective Jan 1, 2027 (Amendment 87), Colorado shifts from a 4.40% flat tax to 6 progressive brackets (3.70%–8.40%) anchored to federal taxable income, plus CO FAMLI (0.86% total / 0.43% employee share up to $192,300).'
          : `Colorado imposes a 4.40% flat state income tax anchored to federal taxable income plus CO FAMLI payroll deductions (0.88% total / 0.44% employee share up to $${ssCap.toLocaleString()}).`,
      defaultLocalId: 'CO_NONE',
    },
    AZ: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://azdor.gov/individual-income-tax-information',
      source_label: 'Arizona Department of Revenue',
      status: 'verified',
      code: 'AZ',
      slug: 'arizona',
      name: 'Arizona',
      tier: 'B',
      taxType: 'flat',
      flatRate: 0.025,
      standardDeduction: {
        single: fedStdSingle,
        mfs: fedStdSingle,
        mfj: fedStdMfj,
        hoh: fedStdHoh,
      },
      mandatoryPrograms: [],
      neighborStates: ['CA', 'NV', 'CO', 'TX'],
      primaryKeyword: 'Arizona Paycheck Calculator',
      seoTitle: 'Arizona Paycheck Calculator (2026–2027) – 2.5% Flat AZ Tax',
      seoDescription:
        'Calculate 2026 & 2027 Arizona salary and hourly take-home pay with AZ’s 2.50% flat income tax, federal-aligned standard deductions, FICA caps, and IRS Pub 15-T.',
      summaryNote: 'Arizona maintains one of the lowest flat state income tax rates in the US at 2.50%, aligned with the federal standard deduction and free of local city wage taxes.',
      defaultLocalId: 'AZ_NONE',
    },
    CA: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url:
        taxYear === 2027
          ? 'https://edd.ca.gov/siteassets/files/pdf_pub_ctr/27methb.pdf'
          : 'https://edd.ca.gov/en/payroll_taxes/rates_and_withholding/',
      source_label:
        taxYear === 2027
          ? 'California EDD 2027 Method B (27methb.pdf) & FTB'
          : 'California FTB & EDD Payroll Taxes',
      status: 'verified',
      code: 'CA',
      slug: 'california',
      name: 'California',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: { single: 5900, mfs: 5900, mfj: 11800, hoh: 11800 },
      personalExemptionCredit: { single: 158, mfs: 158, mfj: 316, hoh: 158 },
      brackets: {
        single: [
          { min: 0, max: 11456, rate: 0.01 },
          { min: 11456, max: 27157, rate: 0.02 },
          { min: 27157, max: 42861, rate: 0.04 },
          { min: 42861, max: 59498, rate: 0.06 },
          { min: 59498, max: 75197, rate: 0.08 },
          { min: 75197, max: 384109, rate: 0.093 },
          { min: 384109, max: 460927, rate: 0.103 },
          { min: 460927, max: 768213, rate: 0.113 },
          { min: 768213, max: 1000000, rate: 0.123 },
          { min: 1000000, max: null, rate: 0.133 },
        ],
        mfs: [
          { min: 0, max: 11456, rate: 0.01 },
          { min: 11456, max: 27157, rate: 0.02 },
          { min: 27157, max: 42861, rate: 0.04 },
          { min: 42861, max: 59498, rate: 0.06 },
          { min: 59498, max: 75197, rate: 0.08 },
          { min: 75197, max: 384109, rate: 0.093 },
          { min: 384109, max: 460927, rate: 0.103 },
          { min: 460927, max: 768213, rate: 0.113 },
          { min: 768213, max: 1000000, rate: 0.123 },
          { min: 1000000, max: null, rate: 0.133 },
        ],
        mfj: [
          { min: 0, max: 22912, rate: 0.01 },
          { min: 22912, max: 54314, rate: 0.02 },
          { min: 54314, max: 85722, rate: 0.04 },
          { min: 85722, max: 118996, rate: 0.06 },
          { min: 118996, max: 150394, rate: 0.08 },
          { min: 150394, max: 768218, rate: 0.093 },
          { min: 768218, max: 921854, rate: 0.103 },
          { min: 921854, max: 1000000, rate: 0.113 },
          { min: 1000000, max: 1536426, rate: 0.123 },
          { min: 1536426, max: null, rate: 0.133 },
        ],
        hoh: [
          { min: 0, max: 22927, rate: 0.01 },
          { min: 22927, max: 54316, rate: 0.02 },
          { min: 54316, max: 70018, rate: 0.04 },
          { min: 70018, max: 86655, rate: 0.06 },
          { min: 86655, max: 102354, rate: 0.08 },
          { min: 102354, max: 522387, rate: 0.093 },
          { min: 522387, max: 626864, rate: 0.103 },
          { min: 626864, max: 1000000, rate: 0.113 },
          { min: 1000000, max: 1044771, rate: 0.123 },
          { min: 1044771, max: null, rate: 0.133 },
        ],
      },
      mandatoryPrograms: [
        {
          id: 'CA_SDI',
          name: 'California State Disability Insurance (SDI)',
          shortLabel: 'CA SDI',
          totalRate: taxYear === 2027 ? 0.014 : 0.013,
          employeeRate: taxYear === 2027 ? 0.014 : 0.013,
          wageCap: null,
          description: `${taxYear === 2027 ? '1.40' : '1.30'}% mandatory employee withholding applied to all California wages with NO wage cap.`,
          effective_date: `${taxYear}-01-01`,
          source_url: 'https://edd.ca.gov/en/payroll_taxes/rates_and_withholding/',
        },
      ],
      neighborStates: ['NV', 'AZ', 'WA', 'TX'],
      primaryKeyword: 'California Paycheck Calculator',
      seoTitle: 'California Paycheck Calculator (2026–2027) – Salary & Hourly',
      seoDescription:
        'Calculate 2026 & 2027 California salary and hourly take-home pay with CA tax brackets, uncapped CA SDI (1.30%/1.40%), IRS Pub 15-T, and pay stub checks.',
      summaryNote:
        taxYear === 2027
          ? '2027 uses official California EDD Method B (27methb.pdf) withholding brackets ($5,900/$11,800 std deduction, $158/$316 exemption credit) plus uncapped 1.40% CA SDI. Final 2027 FTB Form 540 inflation indexing publishes autumn 2027.'
          : 'California combines 2026 FTB indexed brackets (1% to 13.3%, $5,900/$11,800 std deduction) with uncapped 1.30% CA SDI payroll withholding.',
      defaultLocalId: 'CA_NONE',
    },
    NY: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://www.tax.ny.gov/bus/wt/wtidx.htm',
      source_label:
        taxYear === 2027
          ? 'NY Dept. of Taxation (NYS-50-T-NYS 1/27) & NY PFL'
          : 'NY Dept. of Taxation & Finance',
      status: 'verified',
      code: 'NY',
      slug: 'new-york',
      name: 'New York',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: { single: 8000, mfs: 8000, mfj: 16050, hoh: 11200 },
      brackets: {
        single: [
          { min: 0, max: 8500, rate: taxYear === 2027 ? 0.038 : 0.04 },
          { min: 8500, max: 11700, rate: taxYear === 2027 ? 0.043 : 0.045 },
          { min: 11700, max: 13900, rate: taxYear === 2027 ? 0.0505 : 0.0525 },
          { min: 13900, max: 80650, rate: taxYear === 2027 ? 0.053 : 0.055 },
          { min: 80650, max: 215400, rate: taxYear === 2027 ? 0.058 : 0.06 },
          { min: 215400, max: 1077550, rate: 0.0685 },
          { min: 1077550, max: 5000000, rate: 0.0965 },
          { min: 5000000, max: 25000000, rate: 0.103 },
          { min: 25000000, max: null, rate: 0.109 },
        ],
        mfs: [
          { min: 0, max: 8500, rate: taxYear === 2027 ? 0.038 : 0.04 },
          { min: 8500, max: 11700, rate: taxYear === 2027 ? 0.043 : 0.045 },
          { min: 11700, max: 13900, rate: taxYear === 2027 ? 0.0505 : 0.0525 },
          { min: 13900, max: 80650, rate: taxYear === 2027 ? 0.053 : 0.055 },
          { min: 80650, max: 215400, rate: taxYear === 2027 ? 0.058 : 0.06 },
          { min: 215400, max: 1077550, rate: 0.0685 },
          { min: 1077550, max: 5000000, rate: 0.0965 },
          { min: 5000000, max: 25000000, rate: 0.103 },
          { min: 25000000, max: null, rate: 0.109 },
        ],
        mfj: [
          { min: 0, max: 17150, rate: taxYear === 2027 ? 0.038 : 0.04 },
          { min: 17150, max: 23600, rate: taxYear === 2027 ? 0.043 : 0.045 },
          { min: 23600, max: 27900, rate: taxYear === 2027 ? 0.0505 : 0.0525 },
          { min: 27900, max: 161550, rate: taxYear === 2027 ? 0.053 : 0.055 },
          { min: 161550, max: 323200, rate: taxYear === 2027 ? 0.058 : 0.06 },
          { min: 323200, max: 2155350, rate: 0.0685 },
          { min: 2155350, max: 5000000, rate: 0.0965 },
          { min: 5000000, max: 25000000, rate: 0.103 },
          { min: 25000000, max: null, rate: 0.109 },
        ],
        hoh: [
          { min: 0, max: 12800, rate: taxYear === 2027 ? 0.038 : 0.04 },
          { min: 12800, max: 17650, rate: taxYear === 2027 ? 0.043 : 0.045 },
          { min: 17650, max: 20900, rate: taxYear === 2027 ? 0.0505 : 0.0525 },
          { min: 20900, max: 107650, rate: taxYear === 2027 ? 0.053 : 0.055 },
          { min: 107650, max: 269300, rate: taxYear === 2027 ? 0.058 : 0.06 },
          { min: 269300, max: 1616450, rate: 0.0685 },
          { min: 1616450, max: 5000000, rate: 0.0965 },
          { min: 5000000, max: 25000000, rate: 0.103 },
          { min: 25000000, max: null, rate: 0.109 },
        ],
      },
      mandatoryPrograms: [
        {
          id: 'NY_PFL',
          name: 'NY Paid Family Leave (PFL)',
          shortLabel: 'NY PFL',
          totalRate: taxYear === 2027 ? 0.00452 : 0.00388,
          employeeRate: taxYear === 2027 ? 0.00452 : 0.00388,
          wageCap: taxYear === 2027 ? 99957 : 91374,
          annualMaxWithholding: taxYear === 2027 ? 451.81 : 354.53,
          description:
            taxYear === 2027
              ? '0.452% employee payroll deduction capped at the 2027 NY statewide average weekly wage ceiling ($99,957; max $451.81/yr).'
              : '0.388% employee payroll deduction capped at the 2026 NY statewide average weekly wage ceiling ($91,374; max $354.53/yr).',
          effective_date: `${taxYear}-01-01`,
          source_url: 'https://paidfamilyleave.ny.gov/',
        },
      ],
      neighborStates: ['NJ', 'PA', 'MA', 'MD'],
      primaryKeyword: 'NYC Paycheck & NY Pay Stub Calculator',
      seoTitle: 'NYC Paycheck Calculator & Pay Stub Calculator NY (2026–2027)',
      seoDescription:
        'New York paycheck calculator for 2026 & 2027 salary and hourly take-home pay: NY state brackets, NYC & Yonkers local tax, NY PFL, and pay stub verification.',
      explicitPayStubCopy: true,
      summaryNote:
        taxYear === 2027
          ? 'Per NYS-50-T-NYS (1/27), NY lowered its bottom five brackets for 2027 (3.80%–10.90%), paired with 2027 NY PFL (0.452%, $451.81 cap), NYC resident tax, and Yonkers local rates.'
          : 'New York paychecks stack progressive state brackets (4.00%–10.90%), 2026 NY Paid Family Leave (0.388%, $354.53 cap), and local NYC resident income tax or Yonkers local tax.',
      defaultLocalId: 'NY_NYC',
    },
    NJ: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://www.nj.gov/treasury/taxation/',
      source_label: 'NJ Division of Taxation & Dept. of Labor',
      status: 'verified',
      code: 'NJ',
      slug: 'new-jersey',
      name: 'New Jersey',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      personalExemption: { single: 1000, mfs: 1000, mfj: 2000, hoh: 1000 },
      brackets: {
        single: [
          { min: 0, max: 20000, rate: 0.014 },
          { min: 20000, max: 35000, rate: 0.0175 },
          { min: 35000, max: 40000, rate: 0.035 },
          { min: 40000, max: 75000, rate: 0.05525 },
          { min: 75000, max: 500000, rate: 0.0637 },
          { min: 500000, max: 1000000, rate: 0.0897 },
          { min: 1000000, max: null, rate: 0.1075 },
        ],
        mfs: [
          { min: 0, max: 20000, rate: 0.014 },
          { min: 20000, max: 35000, rate: 0.0175 },
          { min: 35000, max: 40000, rate: 0.035 },
          { min: 40000, max: 75000, rate: 0.05525 },
          { min: 75000, max: 500000, rate: 0.0637 },
          { min: 500000, max: 1000000, rate: 0.0897 },
          { min: 1000000, max: null, rate: 0.1075 },
        ],
        mfj: [
          { min: 0, max: 20000, rate: 0.014 },
          { min: 20000, max: 50000, rate: 0.0175 },
          { min: 50000, max: 70000, rate: 0.0245 },
          { min: 70000, max: 80000, rate: 0.035 },
          { min: 80000, max: 150000, rate: 0.05525 },
          { min: 150000, max: 500000, rate: 0.0637 },
          { min: 500000, max: 1000000, rate: 0.0897 },
          { min: 1000000, max: null, rate: 0.1075 },
        ],
        hoh: [
          { min: 0, max: 20000, rate: 0.014 },
          { min: 20000, max: 50000, rate: 0.0175 },
          { min: 50000, max: 70000, rate: 0.0245 },
          { min: 70000, max: 80000, rate: 0.035 },
          { min: 80000, max: 150000, rate: 0.05525 },
          { min: 150000, max: 500000, rate: 0.0637 },
          { min: 500000, max: 1000000, rate: 0.0897 },
          { min: 1000000, max: null, rate: 0.1075 },
        ],
      },
      mandatoryPrograms: [
        {
          id: 'NJ_FLI',
          name: 'NJ Family Leave Insurance (FLI)',
          shortLabel: 'NJ FLI',
          totalRate: taxYear === 2027 ? 0.0024 : 0.0023,
          employeeRate: taxYear === 2027 ? 0.0024 : 0.0023,
          wageCap: taxYear === 2027 ? 177100 : 171100,
          annualMaxWithholding: taxYear === 2027 ? 425.04 : 393.53,
          description:
            taxYear === 2027
              ? 'Employee-funded FLI deduction (0.24%) capped at the 2027 NJ taxable wage ceiling ($177,100; max $425.04/yr).'
              : 'Employee-funded FLI deduction (0.23%) capped at the 2026 NJ taxable wage ceiling ($171,100; max $393.53/yr).',
          effective_date: `${taxYear}-01-01`,
          source_url: 'https://www.nj.gov/labor/myleavebenefits/',
        },
        {
          id: 'NJ_TDI',
          name: 'NJ Temporary Disability (TDI)',
          shortLabel: 'NJ TDI',
          totalRate: taxYear === 2027 ? 0.0024 : 0.0019,
          employeeRate: taxYear === 2027 ? 0.0024 : 0.0019,
          wageCap: taxYear === 2027 ? 177100 : 171100,
          annualMaxWithholding: taxYear === 2027 ? 425.04 : 325.09,
          description:
            taxYear === 2027
              ? 'Employee-paid TDI deduction (0.24%) subject to 2027 NJ wage cap ($177,100; max $425.04/yr).'
              : 'Employee-paid TDI deduction (0.19%) subject to 2026 NJ wage cap ($171,100; max $325.09/yr).',
          effective_date: `${taxYear}-01-01`,
          source_url: 'https://www.nj.gov/labor/myleavebenefits/',
        },
        {
          id: 'NJ_UI',
          name: 'NJ Employee UI / WF / SWF',
          shortLabel: 'NJ UI/WF',
          totalRate: 0.00425,
          employeeRate: 0.00425,
          wageCap: taxYear === 2027 ? 46400 : 44800,
          annualMaxWithholding: taxYear === 2027 ? 197.2 : 190.4,
          description:
            taxYear === 2027
              ? 'Employee UI (0.3825%) + WF/SWF (0.0425%) = 0.425% capped at $46,400 (max $197.20/yr).'
              : 'Employee UI (0.3825%) + WF/SWF (0.0425%) = 0.425% capped at $44,800 (max $190.40/yr).',
          effective_date: `${taxYear}-01-01`,
          source_url: 'https://www.nj.gov/labor/ea/employer-services/rate-info/',
        },
      ],
      neighborStates: ['NY', 'PA', 'MD', 'MA'],
      primaryKeyword: 'NJ Paycheck & New Jersey Pay Stub Calculator',
      seoTitle: 'NJ Paycheck Calculator & New Jersey Pay Stub Calculator (2026)',
      seoDescription:
        'Calculate 2026 & 2027 NJ salary and hourly take-home pay with New Jersey’s 7 tax brackets, NJ FLI/TDI/UI caps, IRS Pub 15-T withholding, and pay stub checks.',
      explicitPayStubCopy: true,
      summaryNote:
        taxYear === 2027
          ? 'New Jersey uses 7 progressive brackets (1.40%–10.75%) plus 2027 NJ FLI (0.24% / $177,100 cap), TDI (0.24% / $177,100 cap), and UI/WF/SWF (0.425% / $46,400 cap).'
          : 'New Jersey uses 7 progressive brackets (1.40%–10.75%) plus 2026 NJ FLI (0.23% / $171,100 cap), TDI (0.19% / $171,100 cap), and UI/WF/SWF (0.425% / $44,800 cap).',
      defaultLocalId: 'NJ_NONE',
    },
    VA: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: taxYear === 2027 ? 'https://www.tax.virginia.gov/sites/default/files/taxforms/withholding/any/employer-withholding-tables-january-2027-and-later-any.pdf' : 'https://www.tax.virginia.gov/withholding-tax',
      source_label: 'Virginia Department of Taxation',
      status: 'verified',
      code: 'VA',
      slug: 'virginia',
      name: 'Virginia',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: taxYear === 2027 ? { single: 9200, mfs: 9200, mfj: 18400, hoh: 9200 } : { single: 8750, mfs: 8750, mfj: 17500, hoh: 8750 },
      personalExemption: { single: 930, mfs: 930, mfj: 1860, hoh: 930 },
      brackets: {
        single: [
          { min: 0, max: 3000, rate: 0.02 },
          { min: 3000, max: 5000, rate: 0.03 },
          { min: 5000, max: 17000, rate: 0.05 },
          { min: 17000, max: null, rate: 0.0575 },
        ],
        mfs: [
          { min: 0, max: 3000, rate: 0.02 },
          { min: 3000, max: 5000, rate: 0.03 },
          { min: 5000, max: 17000, rate: 0.05 },
          { min: 17000, max: null, rate: 0.0575 },
        ],
        mfj: [
          { min: 0, max: 3000, rate: 0.02 },
          { min: 3000, max: 5000, rate: 0.03 },
          { min: 5000, max: 17000, rate: 0.05 },
          { min: 17000, max: null, rate: 0.0575 },
        ],
        hoh: [
          { min: 0, max: 3000, rate: 0.02 },
          { min: 3000, max: 5000, rate: 0.03 },
          { min: 5000, max: 17000, rate: 0.05 },
          { min: 17000, max: null, rate: 0.0575 },
        ],
      },
      mandatoryPrograms: [],
      neighborStates: ['MD', 'NC', 'PA', 'GA'],
      primaryKeyword: 'Virginia Paycheck Calculator',
      seoTitle: 'Virginia Paycheck Calculator (2026–2027) – Salary & Hourly VA',
      seoDescription:
        'Calculate 2026 & 2027 Virginia salary and hourly take-home pay with VA’s 4 tax brackets (2%–5.75%), $8.5K/$17K deductions, IRS Pub 15-T, and pay stub checks.',
      summaryNote: taxYear === 2027 ? 'Virginia payroll uses $9,200 and one $930 exemption per adult. Joint returns use $18,400 for annual income tax.' : 'Virginia uses a 4-tier progressive schedule (2% to 5.75% above $17,000 taxable income) with an $8,750 Single / $17,500 MFJ standard deduction and no municipal wage taxes.',
      defaultLocalId: 'VA_NONE',
    },
    MD: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://dls.maryland.gov/pubs/prod/NoPblTabPDF/Local_Tax_Rates.pdf',
      source_label:
        taxYear === 2027
          ? 'Maryland Comptroller (BRFA), DLS Local Rates & MD FAMLI'
          : 'Maryland Comptroller & DLS Local Tax Rates',
      status: 'verified',
      code: 'MD',
      slug: 'maryland',
      name: 'Maryland',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction:
        taxYear === 2027
          ? { single: 3350, mfs: 3350, mfj: 6700, hoh: 6700 }
          : { single: 2700, mfs: 2700, mfj: 5450, hoh: 2700 },
      personalExemption: { single: 3200, mfs: 3200, mfj: 6400, hoh: 3200 },
      brackets:
        taxYear === 2027
          ? {
              single: [
                { min: 0, max: 1000, rate: 0.02 },
                { min: 1000, max: 2000, rate: 0.03 },
                { min: 2000, max: 3000, rate: 0.04 },
                { min: 3000, max: 100000, rate: 0.0475 },
                { min: 100000, max: 125000, rate: 0.05 },
                { min: 125000, max: 150000, rate: 0.0525 },
                { min: 150000, max: 250000, rate: 0.055 },
                { min: 250000, max: 500000, rate: 0.0575 },
                { min: 500000, max: 1000000, rate: 0.0625 },
                { min: 1000000, max: null, rate: 0.065 },
              ],
              mfs: [
                { min: 0, max: 1000, rate: 0.02 },
                { min: 1000, max: 2000, rate: 0.03 },
                { min: 2000, max: 3000, rate: 0.04 },
                { min: 3000, max: 100000, rate: 0.0475 },
                { min: 100000, max: 125000, rate: 0.05 },
                { min: 125000, max: 150000, rate: 0.0525 },
                { min: 150000, max: 250000, rate: 0.055 },
                { min: 250000, max: 500000, rate: 0.0575 },
                { min: 500000, max: 1000000, rate: 0.0625 },
                { min: 1000000, max: null, rate: 0.065 },
              ],
              mfj: [
                { min: 0, max: 1000, rate: 0.02 },
                { min: 1000, max: 2000, rate: 0.03 },
                { min: 2000, max: 3000, rate: 0.04 },
                { min: 3000, max: 150000, rate: 0.0475 },
                { min: 150000, max: 175000, rate: 0.05 },
                { min: 175000, max: 225000, rate: 0.0525 },
                { min: 225000, max: 300000, rate: 0.055 },
                { min: 300000, max: 600000, rate: 0.0575 },
                { min: 600000, max: 1200000, rate: 0.0625 },
                { min: 1200000, max: null, rate: 0.065 },
              ],
              hoh: [
                { min: 0, max: 1000, rate: 0.02 },
                { min: 1000, max: 2000, rate: 0.03 },
                { min: 2000, max: 3000, rate: 0.04 },
                { min: 3000, max: 150000, rate: 0.0475 },
                { min: 150000, max: 175000, rate: 0.05 },
                { min: 175000, max: 225000, rate: 0.0525 },
                { min: 225000, max: 300000, rate: 0.055 },
                { min: 300000, max: 600000, rate: 0.0575 },
                { min: 600000, max: 1200000, rate: 0.0625 },
                { min: 1200000, max: null, rate: 0.065 },
              ],
            }
          : {
              single: [
                { min: 0, max: 1000, rate: 0.02 },
                { min: 1000, max: 2000, rate: 0.03 },
                { min: 2000, max: 3000, rate: 0.04 },
                { min: 3000, max: 100000, rate: 0.0475 },
                { min: 100000, max: 125000, rate: 0.05 },
                { min: 125000, max: 150000, rate: 0.0525 },
                { min: 150000, max: 250000, rate: 0.055 },
                { min: 250000, max: null, rate: 0.0575 },
              ],
              mfs: [
                { min: 0, max: 1000, rate: 0.02 },
                { min: 1000, max: 2000, rate: 0.03 },
                { min: 2000, max: 3000, rate: 0.04 },
                { min: 3000, max: 100000, rate: 0.0475 },
                { min: 100000, max: 125000, rate: 0.05 },
                { min: 125000, max: 150000, rate: 0.0525 },
                { min: 150000, max: 250000, rate: 0.055 },
                { min: 250000, max: null, rate: 0.0575 },
              ],
              mfj: [
                { min: 0, max: 1000, rate: 0.02 },
                { min: 1000, max: 2000, rate: 0.03 },
                { min: 2000, max: 3000, rate: 0.04 },
                { min: 3000, max: 150000, rate: 0.0475 },
                { min: 150000, max: 175000, rate: 0.05 },
                { min: 175000, max: 225000, rate: 0.0525 },
                { min: 225000, max: 300000, rate: 0.055 },
                { min: 300000, max: null, rate: 0.0575 },
              ],
              hoh: [
                { min: 0, max: 1000, rate: 0.02 },
                { min: 1000, max: 2000, rate: 0.03 },
                { min: 2000, max: 3000, rate: 0.04 },
                { min: 3000, max: 150000, rate: 0.0475 },
                { min: 150000, max: 175000, rate: 0.05 },
                { min: 175000, max: 225000, rate: 0.0525 },
                { min: 225000, max: 300000, rate: 0.055 },
                { min: 300000, max: null, rate: 0.0575 },
              ],
            },
      mandatoryPrograms:
        taxYear === 2027
          ? [
              {
                id: 'MD_FAMLI',
                name: 'Maryland FAMLI Paid Leave',
                shortLabel: 'MD FAMLI',
                totalRate: 0.009,
                employeeRate: 0.0045,
                wageCap: 192300,
                annualMaxWithholding: 865.35,
                description:
                  '0.45% employee share (0.90% total) up to $192,300 SSA wage base; contributions effective Jan 1, 2027.',
                effective_date: '2027-01-01',
                source_url: 'https://paidleave.maryland.gov/',
              },
            ]
          : [],
      neighborStates: ['VA', 'PA', 'NJ', 'NC'],
      primaryKeyword: 'Maryland Paycheck Calculator',
      seoTitle: 'Maryland Paycheck Calculator (2026–2027) – MD County Tax',
      seoDescription:
        'Calculate 2026 & 2027 Maryland salary and hourly take-home pay with MD progressive brackets, county/Baltimore local tax (2.25%–3.30%), and IRS Pub 15-T tables.',
      summaryNote:
        taxYear === 2027
          ? 'In 2027, Maryland applies progressive brackets up to 6.50% (flat $3,350/$6,700 std deduction), county/Baltimore City local tax (2.25%–3.30%), and MD FAMLI (0.45% employee share up to $192,300).'
          : 'Maryland combines progressive state income tax (2.00%–5.75%) with mandatory county/Baltimore City local income tax ranging from 2.25% (Worcester & Non-Resident) up to 3.30% (Dorchester & Kent counties in 2026).',
      defaultLocalId: 'MD_MONTGOMERY',
    },
    MA: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://www.mass.gov/orgs/massachusetts-department-of-revenue',
      source_label:
        taxYear === 2027
          ? 'Massachusetts DOR (2027 Circular M) & DFML'
          : 'Massachusetts Dept. of Revenue & DFML',
      status: 'verified',
      code: 'MA',
      slug: 'massachusetts',
      name: 'Massachusetts',
      tier: 'C',
      taxType: 'flat',
      flatRate: 0.05,
      standardDeduction: { single: 0, mfs: 0, mfj: 0, hoh: 0 },
      personalExemption: { single: 4400, mfs: 4400, mfj: 8800, hoh: 6800 },
      surtax: {
        threshold: maSurtaxThreshold,
        rate: 0.04,
        label: `MA 4% Fair Share Surtax (>${maSurtaxThreshold.toLocaleString()})`,
      },
      mandatoryPrograms: [
        {
          id: 'MA_PFML',
          name: 'MA Paid Family & Medical Leave (PFML)',
          shortLabel: 'MA PFML',
          totalRate: 0.0088,
          employeeRate: 0.0046,
          wageCap: ssCap,
          annualMaxWithholding: taxYear === 2027 ? 884.58 : 848.7,
          description:
            taxYear === 2027
              ? 'Employee share 0.46% (0.28% Family + 0.18% Medical per Ch. 101 of Acts of 2026) capped at the SSA wage base ($192,300).'
              : `Employee share 0.46% (0.18% Family + 0.28% Medical) capped at the SSA wage base ($${ssCap.toLocaleString()}).`,
          effective_date: `${taxYear}-01-01`,
          source_url: 'https://www.mass.gov/info-details/paid-family-and-medical-leave-pfml-overview-and-benefits',
        },
      ],
      neighborStates: ['NY', 'NJ', 'PA', 'VA'],
      primaryKeyword: 'Massachusetts Paycheck Calculator',
      seoTitle: 'Massachusetts Paycheck Calculator (2026–2027) – MA PFML & Tax',
      seoDescription:
        'Calculate 2026 & 2027 Massachusetts salary and hourly take-home pay with 5% MA tax, 4% surtax, 0.46% MA PFML deductions, IRS Pub 15-T, and pay stub checks.',
      summaryNote: `Massachusetts taxes wages at 5.00% plus an additional 4.00% surtax on annual taxable income above $${maSurtaxThreshold.toLocaleString()}, alongside mandatory 0.46% MA PFML employee deductions.`,
      defaultLocalId: 'MA_NONE',
    },
    MO: {
      taxYear,
      effective_date: `${taxYear}-01-01`,
      source_url: 'https://dor.mo.gov/taxation/individual/tax-types/income/',
      source_label:
        taxYear === 2027
          ? 'Missouri DOR (2027 Withholding Tax Formula)'
          : 'Missouri Department of Revenue',
      status: 'verified',
      code: 'MO',
      slug: 'missouri',
      name: 'Missouri',
      tier: 'C',
      taxType: 'progressive',
      standardDeduction: {
        single: fedStdSingle,
        mfs: fedStdSingle,
        mfj: fedStdMfj,
        hoh: fedStdHoh,
      },
      brackets: {
        single: moBrackets,
        mfs: moBrackets,
        mfj: moBrackets,
        hoh: moBrackets,
      },
      mandatoryPrograms: [],
      neighborStates: ['IL', 'IN', 'CO', 'TX'],
      primaryKeyword: 'Missouri Paycheck Calculator',
      seoTitle: 'Missouri Paycheck Calculator (2026–2027) – KC & St. Louis Tax',
      seoDescription:
        'Calculate 2026 & 2027 Missouri salary and hourly take-home pay with MO progressive brackets (4.70% top rate), Kansas City & St. Louis 1% tax, and IRS Pub 15-T.',
      summaryNote:
        taxYear === 2027
          ? 'Missouri retains its 4.70% top rate in 2027 (revenue trigger did not fire) with indexed $1,392 bracket steps above the $16,600/$33,200 std deduction, plus 1.00% earnings tax in Kansas City and St. Louis.'
          : 'Missouri applies progressive rates topping out at 4.70% in 2026 ($1,313 bracket steps), with an additional 1.00% local earnings tax for workers in Kansas City or St. Louis.',
      defaultLocalId: 'MO_NONE',
    },
    ...buildPhase2StatesForYear(taxYear),
  };
}

export const VERIFIED_2027_STATES: readonly StateCode[] = [
  'AK',
  'AZ',
  'CA',
  'CO',
  'FL',
  'GA',
  'IL',
  'IN',
  'MA',
  'MD',
  'MI',
  'MO',
  'MS',
  'NC',
  'NE',
  'NH',
  'NJ',
  'NV',
  'NY',
  'PA',
  'SD',
  'TN',
  'TX',
  'VA',
  'WA',
  'WY',
] as const;

const VERIFIED_2027_STATE_SET = new Set<StateCode>(VERIFIED_2027_STATES);

export function isStateVerifiedForYear(
  stateCode: StateCode,
  taxYear: SupportedTaxYear
): boolean {
  if (taxYear === 2026) return true;
  return VERIFIED_2027_STATE_SET.has(stateCode);
}

function buildStatesByYear(taxYear: SupportedTaxYear): Record<StateCode, StateTaxRules> {
  const raw = buildStatesForYear(taxYear);
  if (taxYear === 2026) return raw;
  const out = {} as Record<StateCode, StateTaxRules>;
  for (const [code, rules] of Object.entries(raw) as Array<[StateCode, StateTaxRules]>) {
    out[code] = {
      ...rules,
      status: isStateVerifiedForYear(code, taxYear) ? 'verified' : 'pending',
    };
  }
  return out;
}

const STATES_BY_YEAR: Record<SupportedTaxYear, Record<StateCode, StateTaxRules>> = {
  2026: buildStatesByYear(2026),
  2027: buildStatesByYear(2027),
};

export const ALL_STATE_CODES: StateCode[] = [
  'AL',
  'AK',
  'AZ',
  'AR',
  'CA',
  'CO',
  'CT',
  'DE',
  'DC',
  'FL',
  'GA',
  'HI',
  'ID',
  'IL',
  'IN',
  'IA',
  'KS',
  'KY',
  'LA',
  'ME',
  'MD',
  'MA',
  'MI',
  'MN',
  'MS',
  'MO',
  'MT',
  'NE',
  'NV',
  'NH',
  'NJ',
  'NM',
  'NY',
  'NC',
  'ND',
  'OH',
  'OK',
  'OR',
  'PA',
  'RI',
  'SC',
  'SD',
  'TN',
  'TX',
  'UT',
  'VT',
  'VA',
  'WA',
  'WV',
  'WI',
  'WY',
];

export function getVerifiedStatesForYear(taxYear: SupportedTaxYear): StateCode[] {
  return ALL_STATE_CODES.filter((code) => isStateVerifiedForYear(code, taxYear));
}

export function getStateRules(stateCode: StateCode, taxYear: SupportedTaxYear): StateTaxRules {
  return STATES_BY_YEAR[taxYear][stateCode];
}

export function getAllStates(taxYear: SupportedTaxYear): StateTaxRules[] {
  return ALL_STATE_CODES.map((code) => STATES_BY_YEAR[taxYear][code]);
}

export function getStateBySlug(slug: string, taxYear: SupportedTaxYear = 2026): StateTaxRules | null {
  const normalized = slug.toLowerCase().trim();
  const match = ALL_STATE_CODES.find(
    (code) =>
      STATES_BY_YEAR[taxYear][code].slug === normalized ||
      code.toLowerCase() === normalized
  );
  return match ? STATES_BY_YEAR[taxYear][match] : null;
}
