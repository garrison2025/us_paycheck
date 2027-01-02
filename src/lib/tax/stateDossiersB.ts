import type { StateDossierBuilder } from './stateDossiersTypes';
import type { StateCode } from './types';

export type DossierGroupBCode =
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

export const STATE_DOSSIERS_B: Record<DossierGroupBCode & StateCode, StateDossierBuilder> = {
  MT: (taxYear) => ({
    code: 'MT',
    layoutArchetype: 'reciprocity_corridor',
    heroLead:
      'Montana simplified to two brackets (4.70% and 5.90%) directly on Federal Taxable Income—giving rolling OBBBA conformity, zero city wage tax, and North Dakota reciprocity.',
    editorialKicker: 'montana payroll brief · two-tier fti base & form mw-4 reciprocity',
    editorialHeading: 'Montana’s Streamlined Two-Bracket Tax & Bakken Border Reciprocity With North Dakota',
    researchLead:
      'Montana replaced its old seven-bracket schedule with two clean tiers anchored directly to Federal Taxable Income (MCA § 15-30-2120): 4.70% up to $21,100 Single ($42,200 MFJ) and 5.90% above. Neither Bozeman, Missoula, Billings, nor Helena levies a local municipal wage tax, and Montana has zero mandatory employee SDI or PFML payroll deductions.',
    researchBody:
      'Because Montana begins with Federal Taxable Income rather than Federal AGI, federal standard deduction hikes and federal Schedule 1-A deductions (No Tax on Overtime and No Tax on Tips) flow straight through to lower Montana state income tax as well. Along the eastern Bakken energy corridor, Montana and North Dakota maintain mutual reciprocity via Form MW-4 so North Dakota residents working in Sidney or Glendive pay 0% Montana withholding.',
    withholdingForm: 'Form MW-4 (Montana Employee’s Withholding & Reciprocity Certificate)',
    supplementalBonusNote:
      'Montana uses a 5.90% flat supplemental withholding benchmark on separately paid bonuses and commissions (or aggregates with regular wages).',
    spotlightTitle: 'North Dakota Reciprocity (Form MW-4) & Rolling OBBBA State Savings',
    spotlightBody:
      'North Dakota commuters working in eastern Montana file Form MW-4 to claim exemption and stay under North Dakota’s ultra-low 0%–2.50% brackets. Meanwhile, Montana hourly workers earning qualifying FLSA overtime save both federal tax AND 4.70%–5.90% Montana state tax.',
    checkpoints: [
      {
        title: 'Double Relief on Overtime & Tips (Federal + MT 5.90%)',
        detail:
          'Montana’s rolling Federal Taxable Income conformity means qualifying Schedule 1-A overtime and voluntary tip deductions cut both your IRS bill and your Montana state liability.',
      },
      {
        title: 'No Marriage Penalty in Montana’s Two-Bracket Table',
        detail:
          'Montana doubled its 4.70% bracket cleanly to $42,200 for Married Filing Jointly (exactly 2× Single’s $21,100), eliminating the old separate-filing math puzzle.',
      },
      {
        title: 'Bakken Corridor MT–ND Form MW-4 Filing',
        detail:
          'If you live in Williston or Bismarck, ND and work oilfield or healthcare rotations in Montana, submit Form MW-4 immediately so Montana 5.90% tax is not withheld.',
      },
    ],
    benchmarkHeading: `Montana Take-Home Pay Ladder (${taxYear} 4.70% / 5.90% FTI)`,
    benchmarkCaption:
      'Reflects Bozeman tech/remote, Billings healthcare/energy, and Missoula university/forestry wages.',
    referenceSalaries: [44000, 66000, 92000, 130000, 185000],
    referenceHourlyRates: [17, 22, 29, 41, 58],
    faqHeading: `Montana Form MW-4, FTI & ND Reciprocity Q&A (${taxYear})`,
    faqs: [
      {
        question: 'How do Montana’s two tax brackets work on 2026 and 2027 paychecks?',
        answer:
          'After subtracting the federal standard deduction, Montana taxes the first $21,100 Single ($42,200 MFJ) of Federal Taxable Income at 4.70% and everything above at 5.90%, with zero city wage taxes.',
      },
      {
        question: 'Do federal OBBBA overtime and voluntary tip deductions lower Montana state income tax?',
        answer:
          'Yes. Because Montana starts directly from Federal Taxable Income (MCA § 15-30-2120), Schedule 1-A overtime and tip deductions flow through to reduce Montana 4.70%–5.90% tax automatically.',
      },
      {
        question: 'How does Montana–North Dakota commuter reciprocity work?',
        answer:
          'North Dakota residents working in Montana file Montana Form MW-4 to exempt wages from Montana withholding; Montana residents working in North Dakota file Form NDW-R to pay tax solely to Montana.',
      },
      {
        question: 'Does Montana have a statewide sales tax or local payroll tax to watch out for?',
        answer:
          'Montana has neither a general statewide sales tax nor any local city or county paycheck income taxes—your paycheck deductions consist solely of Federal, FICA, and Montana state income tax.',
      },
    ],
    seoTitle: 'Montana Paycheck Calculator 2026–2027 · 4.7%/5.9% MT & MW-4',
    seoDescription:
      'Model 2026–2027 Montana salary and hourly take-home pay: 4.70%–5.90% MT tiers, rolling FTI OBBBA conformity, ND Form MW-4 reciprocity, and Pub 15-T.',
    alternateNames: ['Bozeman & Billings Paycheck Calculator', 'Montana Form MW-4 Estimator'],
    featureList: [
      'Montana two-tier 4.70% / 5.90% Federal Taxable Income schedule',
      'Rolling OBBBA overtime & tips state conformity',
      'Montana–North Dakota Form MW-4 border reciprocity',
    ],
  }),

  NE: (taxYear) => ({
    code: 'NE',
    layoutArchetype: 'rate_reform_focus',
    heroLead: `Under LB 754, Nebraska’s top bracket drops from 4.55% in 2026 to 3.99% in 2027 (${taxYear === 2027 ? '3.99% active' : '4.55% active'})—paired with zero Omaha or Lincoln city wage taxes.`,
    editorialKicker: 'nebraska payroll brief · lb 754 rate cut & convenience sourcing rule',
    editorialHeading: 'Nebraska’s LB 754 Step-Down to 3.99% — Plus the Omaha–Council Bluffs Border Rule',
    researchLead: `Nebraska is in the final stretch of its historic LB 754 income tax reduction: the top marginal bracket sits at 4.55% in 2026 and drops another 56 basis points to 3.99% effective January 1, 2027 (above $${taxYear === 2027 ? '25,570 Single / $51,150 MFJ' : '24,120 Single / $48,250 MFJ'} taxable income), alongside a $${taxYear === 2027 ? '9,100 Single / $18,200 MFJ' : '8,850 Single / $17,700 MFJ'} standard deduction and a $${taxYear === 2027 ? '181' : '176'} per-person exemption credit.`,
    researchBody:
      'While neither Omaha nor Lincoln imposes a municipal city income tax, Nebraska has one high-stakes rule that catches out-of-state remote workers off guard: Nebraska enforces a "Convenience of the Employer" sourcing statute. Remote employees assigned to an Omaha headquarters who work from home in Council Bluffs, IA (or anywhere else) by personal convenience can still see Nebraska non-resident tax withheld—and there is NO Nebraska–Iowa reciprocity treaty.',
    withholdingForm: 'Form W-4N (Nebraska Employee’s Withholding Allowance Certificate)',
    supplementalBonusNote:
      'Nebraska sets a 5.00% optional flat supplemental withholding rate on bonuses paid separately—higher than the 2026 4.55% and 2027 3.99% top brackets, often producing a small state refund at filing.',
    spotlightTitle: '2026 (4.55%) → 2027 (3.99%) Automatic Raise & Remote Convenience Rule',
    spotlightBody:
      'On a $100,000 Single salary, Nebraska’s LB 754 drop from 4.55% in 2026 to 3.99% in 2027 puts roughly $375 more take-home cash directly into your paychecks—toggle 2026 vs. 2027 above to verify your exact annual gain.',
    checkpoints: [
      {
        title: '5.00% Bonus Withholding Exceeds New 4.55% / 3.99% Top Rate',
        detail:
          'Nebraska’s statutory 5.00% flat supplemental withholding rate sits above the enacted LB 754 top bracket, meaning separate bonus checks slightly over-withhold Nebraska tax.',
      },
      {
        title: 'Omaha–Council Bluffs Has NO Reciprocity Treaty',
        detail:
          'Iowa residents commuting across the Missouri River into Omaha pay Nebraska non-resident tax first and claim an Iowa resident credit on Form IA 1040.',
      },
      {
        title: 'Nebraska Convenience Rule for Remote Workers',
        detail:
          'If your employer assigns your role to a Nebraska office and you telecommute from out of state for convenience, Nebraska sources those wages to NE.',
      },
    ],
    benchmarkHeading: `Nebraska Net Pay Schedule (${taxYear} LB 754 · ${taxYear === 2027 ? '3.99%' : '4.55%'} Top Rate)`,
    benchmarkCaption:
      'Calibrated to Omaha fintech/insurance/rail, Lincoln university/state, and western Nebraska agriculture-tech wages.',
    referenceSalaries: [42000, 64000, 90000, 128000, 180000],
    referenceHourlyRates: [16, 21, 28, 40, 56],
    faqHeading: `Nebraska LB 754, Form W-4N & Omaha Border Q&A (${taxYear})`,
    faqs: [
      {
        question: 'How much does Nebraska LB 754 cut paycheck taxes between 2026 and 2027?',
        answer:
          'Under LB 754 and 2027 Circular EN, Nebraska’s top bracket falls from 4.55% in 2026 to 3.99% in 2027 on taxable income above $25,570 Single ($51,150 MFJ), boosting annual take-home pay by roughly $370–$420 per $100,000 earned.',
      },
      {
        question: 'Do Omaha or Lincoln charge a local municipal wage tax?',
        answer:
          'No. No city or county in Nebraska levies a personal payroll income tax, and Nebraska imposes no employee-paid SDI or paid family leave tax.',
      },
      {
        question: 'Is there income tax reciprocity between Omaha, NE and Council Bluffs, IA?',
        answer:
          'No. Nebraska and Iowa do not have a reciprocity agreement. Council Bluffs residents working in Omaha pay Nebraska non-resident tax first and claim a resident credit on their Iowa return.',
      },
      {
        question: 'Why does Nebraska’s 5.00% bonus rate withhold more than the top tax bracket?',
        answer:
          'Nebraska’s administrative supplemental rate of 5.00% was established before the LB 754 top-rate cuts to 4.55% (2026) and 3.99% (2027). Any excess withheld on bonuses is refunded when you file Form 1040N.',
      },
    ],
    seoTitle: 'Nebraska Paycheck Calculator 2026–2027 · LB 754 NE Tax Cuts',
    seoDescription:
      'Compare 2026–2027 Nebraska salary and hourly take-home pay: LB 754 top-rate drop (4.55%→3.99%), Form W-4N, Omaha border rules, and IRS Pub 15-T.',
    alternateNames: ['Omaha & Lincoln Paycheck Calculator', 'Nebraska LB 754 Tax Estimator'],
    featureList: [
      'Nebraska LB 754 4.55% (2026) → 3.99% (2027) top-bracket drop',
      `$${taxYear === 2027 ? '9,100/$18,200' : '8,850/$17,700'} standard deduction + $${taxYear === 2027 ? '181' : '176'} personal credit`,
      'Omaha–Council Bluffs dual-state & Convenience Rule alerts',
    ],
  }),

  NV: (taxYear) => ({
    code: 'NV',
    layoutArchetype: 'zero_tax_focus',
    heroLead:
      'Nevada’s constitutional 0% personal income tax leaves Las Vegas and Reno pay stubs free of state, local, and disability taxes—putting full focus on federal W-4, tips, and California relocation math.',
    editorialKicker: 'nevada payroll brief · 0% nv state tax & hospitality tip mechanics',
    editorialHeading: 'Nevada Take-Home Pay: Zero State Tax, Tipped Casino Payroll & CA Relocation Savings',
    researchLead:
      'Article 10, Section 1 of the Nevada Constitution bars personal state income tax, and neither Las Vegas, Henderson, Reno, nor Sparks levies local city wage taxes or mandatory state disability deductions. Instead, Nevada funds state government through gaming, sales, and employer-paid Modified Business Taxes (MBT)—none of which can legally be deducted from an employee’s W-2 paycheck.',
    researchBody:
      `For Las Vegas Strip hospitality workers (dealers, cocktail servers, bartenders, valets), Nevada’s 0% income tax combines powerfully with the federal OBBBA Schedule 1-A No Tax on Tips deduction: up to $25,000 of voluntary reported tips can escape federal income tax too, leaving only 7.65% FICA on those tips. Meanwhile, Lake Tahoe and Reno transplants moving from California immediately reclaim 6%–13.3% CA FTB tax plus uncapped ${taxYear === 2027 ? '1.40%' : '1.30%'} CASDI.`,
    withholdingForm: 'None — Federal Form W-4 Only (Nevada Constitutional 0% Income Tax)',
    supplementalBonusNote:
      'Nevada imposes 0% state withholding on bonuses, RSU vests, and commissions; only federal 22% flat supplemental withholding (37% over $1M YTD) and FICA apply.',
    spotlightTitle: 'California-to-Nevada Moves & Tipped Casino Paychecks',
    spotlightBody:
      `On a $120,000 Single salary, moving from Sacramento or San Jose to Reno or Henderson saves over $8,700/year in CA state tax + uncapped ${taxYear === 2027 ? '1.40%' : '1.30%'} CASDI alone. For Strip hospitality staff, verify your W-2 distinguishes voluntary tips from mandatory banquet/bottle-service charges.`,
    checkpoints: [
      {
        title: 'Employer Modified Business Tax (MBT) Is Never an Employee Deduction',
        detail:
          'Nevada’s Modified Business Tax is strictly an employer payroll tax—your pay stub must show $0 Nevada state income tax and $0 NV SDI.',
      },
      {
        title: 'Voluntary Casino/Dining Tips vs. Banquet Auto-Gratuities',
        detail:
          'Only voluntary customer tips qualify for the federal $25,000 Schedule 1-A deduction; mandatory 18%–22% banquet service charges are regular wages subject to normal federal brackets.',
      },
      {
        title: 'Lake Tahoe / Truckee Border Commuters (NV Home / CA Work)',
        detail:
          `Living in Incline Village, NV while physically working across the border in Truckee or South Lake Tahoe, CA still triggers California non-resident tax and ${taxYear === 2027 ? '1.40%' : '1.30%'} CASDI on CA workdays.`,
      },
    ],
    benchmarkHeading: `Nevada Salary & Hourly Net Pay (${taxYear} 0% NV State Tax)`,
    benchmarkCaption:
      'Calibrated to Las Vegas hospitality/aviation, Reno–Tahoe logistics/manufacturing, and Henderson healthcare wages.',
    referenceSalaries: [42000, 65000, 95000, 140000, 210000],
    referenceHourlyRates: [16, 22, 30, 44, 65],
    faqHeading: `Nevada Zero-Tax, Tips & California Border Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Does Nevada deduct any state income, city, or disability tax from W-2 paychecks?',
        answer:
          'No. Nevada levies 0% personal income tax, 0% local city wage tax, and 0% employee SDI or paid leave payroll assessments. Only federal income tax, FICA, and voluntary benefits come out of your check.',
      },
      {
        question: 'How does the federal No Tax on Tips rule affect Las Vegas hospitality workers?',
        answer:
          'Eligible tipped workers in Nevada can deduct up to $25,000 of voluntary reported tips on federal Schedule 1-A (subject to $150K Single / $300K MFJ MAGI phase-out), leaving only 7.65% FICA on qualified tips since Nevada state tax is already 0%.',
      },
      {
        question: 'If I live in Reno or Incline Village, NV and work remotely for a California company, do I owe CA tax?',
        answer:
          'Generally no—California sources W-2 wages to where you physically perform the work (unlike New York). As long as you live and physically perform 100% of your job inside Nevada, California income tax and CASDI do not apply.',
      },
      {
        question: 'How much more take-home pay do you keep in Nevada compared to California at $100K?',
        answer:
          `A Single earner at $100,000 keeps roughly $6,900–$7,100 more per year in Nevada than in California by eliminating CA progressive income tax and California’s uncapped ${taxYear === 2027 ? '1.40%' : '1.30%'} CASDI deduction.`,
      },
    ],
    seoTitle: 'Nevada Paycheck Calculator 2026–2027 · 0% NV Tax & Las Vegas',
    seoDescription:
      'Project 2026–2027 Nevada salary and hourly take-home pay with 0% NV income tax, zero local wage fees, IRS Pub 15-T tables, tip rules, and FICA caps.',
    alternateNames: ['Las Vegas Paycheck Calculator', 'Reno NV Net Pay Estimator'],
    featureList: [
      '0% NV constitutional state & local income tax',
      'Federal Pub 15-T & Schedule 1-A Las Vegas tip tax math',
      'CA-to-NV relocation take-home comparison',
    ],
  }),

  NH: (taxYear) => ({
    code: 'NH',
    layoutArchetype: 'zero_tax_focus',
    heroLead:
      'New Hampshire levies 0% tax on W-2 wages—and permanently repealed its Interest & Dividends Tax in 2025—making NH a pure zero-income-tax state with key Boston commuter rules.',
    editorialKicker: 'new hampshire payroll brief · pure 0% income tax & ma commuter sourcing',
    editorialHeading: 'New Hampshire’s Complete 0% Personal Income Tax — Plus the Route 3 Boston Commuter Rule',
    researchLead:
      'New Hampshire has long taxed W-2 wages at 0%, and on January 1, 2025 it permanently repealed its final personal levy—the Interest & Dividends Tax (RSA Ch. 77). That makes 2026–2027 New Hampshire a completely income-tax-free jurisdiction for both wages and investment income, with zero city wage taxes and zero mandatory employee paid-leave deductions (NH Paid Family and Medical Leave is strictly voluntary).',
    researchBody:
      'The single biggest paycheck complication for Southern New Hampshire workers (Nashua, Salem, Manchester, Portsmouth) is crossing state lines into Massachusetts, Maine, or Vermont. If you commute south to Boston or Burlington, MA, you owe Massachusetts 5.00% non-resident tax and 0.46% MA PFML on days physically worked inside Massachusetts—while remote days worked from your New Hampshire home office remain 100% tax-free.',
    withholdingForm: 'None — Federal Form W-4 Only (No NH State Income Tax)',
    supplementalBonusNote:
      'Bonuses and stock vests earned while working in New Hampshire carry 0% NH withholding; only federal 22% flat supplemental rules and FICA apply.',
    spotlightTitle: 'Hybrid Boston Commuters: Track Every New Hampshire Work-From-Home Day',
    spotlightBody:
      'Because Massachusetts taxes non-residents only on physical Massachusetts workdays, a Nashua resident earning $140,000 who works 3 days/week from home in NH and 2 days/week in Boston saves over $4,200/year in Massachusetts income tax by filing Form 1-NR/PY with an accurate workday log.',
    checkpoints: [
      {
        title: 'NH Paid Family & Medical Leave (NH PFML) Is Strictly Voluntary',
        detail:
          'Unlike MA, ME, or CT, New Hampshire’s PFML program is an opt-in insurance plan—employers cannot deduct mandatory PFML taxes without an optional plan election.',
      },
      {
        title: 'Repeal of Interest & Dividends Tax Complete for 2026–2027',
        detail:
          'NH residents no longer owe state tax on brokerage dividends, interest, or W-2 compensation.',
      },
      {
        title: 'Track Physical Workdays If Commuting to MA, ME, or VT',
        detail:
          'Massachusetts, Maine, and Vermont all tax non-residents on work physically performed inside their borders—keep a daily calendar to shield your NH remote days.',
      },
    ],
    benchmarkHeading: `New Hampshire Take-Home Pay (${taxYear} 0% NH Income Tax)`,
    benchmarkCaption:
      'Reflects Manchester/Nashua defense-tech, Seacoast engineering, and Upper Valley healthcare pay bands.',
    referenceSalaries: [50000, 75000, 108000, 150000, 215000],
    referenceHourlyRates: [18, 24, 33, 46, 65],
    faqHeading: `New Hampshire Zero-Tax & Massachusetts Commuter Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Does New Hampshire tax either W-2 paychecks or investment income in 2026–2027?',
        answer:
          'No. New Hampshire levies 0% tax on W-2 wages and fully repealed its Interest & Dividends Tax starting January 1, 2025, making NH a 100% zero personal income tax state.',
      },
      {
        question: 'If I live in Nashua or Salem, NH and commute to Boston, MA, do I pay Massachusetts tax?',
        answer:
          'Yes, on days you physically work inside Massachusetts (5.00% MA tax + 0.46% MA PFML). However, days you work remotely from your New Hampshire home are exempt from MA income tax when apportioned on Form 1-NR/PY.',
      },
      {
        question: 'Is New Hampshire Paid Family & Medical Leave mandatory on paychecks?',
        answer:
          'No. NH PFML is a voluntary public-private insurance option. Unlike neighboring Massachusetts and Maine, New Hampshire imposes no mandatory employee payroll deduction for paid leave.',
      },
      {
        question: 'Why are New Hampshire paychecks higher than Vermont or Maine at the same salary?',
        answer:
          'New Hampshire collects $0 state income tax and $0 mandatory PFML, saving a $100,000 Single earner roughly $5,100–$6,200/year compared to working in Maine or Vermont (offset locally by NH property taxes).',
      },
    ],
    seoTitle: 'New Hampshire Paycheck Calculator 2026–2027 · 0% NH Net Pay',
    seoDescription:
      'Estimate 2026–2027 New Hampshire salary and hourly take-home pay with 0% NH wage tax, Boston hybrid commuter rules, IRS Pub 15-T tables, and FICA caps.',
    alternateNames: ['Manchester & Nashua Paycheck Calculator', 'NH Zero-Tax Net Pay Estimator'],
    featureList: [
      '0% New Hampshire wage & investment income tax',
      'Voluntary NH PFML vs. mandatory MA/ME border comparison',
      'Southern NH–Boston hybrid workday apportionment notes',
    ],
  }),

  NJ: (taxYear) => ({
    code: 'NJ',
    layoutArchetype: 'mandatory_leave_focus',
    heroLead:
      'New Jersey stacks 7 brackets (1.40%–10.75%), NJ FLI & TDI wage-capped payroll insurance, non-conforming Section 125/HSA add-backs, and PA–NJ Form NJ-165 reciprocity.',
    editorialKicker: 'new jersey payroll brief · nj-w4, fli/tdi caps & section 125 add-back',
    editorialHeading: 'Why New Jersey Pay Stubs Are Harder to Reconcile: FLI/TDI Caps & Pre-Tax Add-Backs',
    researchLead:
      'This New Jersey paycheck calculator models NJ’s Gross Income Tax Act, which operates independently of the federal Internal Revenue Code and creates two well-known paycheck surprises. First, while traditional 401(k) deferrals ARE exempt from NJ state tax (N.J.S.A. 54A:6-21), New Jersey taxes BOTH employee Section 125 cafeteria health/FSA premiums (for many non-statutory plans) AND employee HSA contributions, so NJ Box 16 state wages routinely exceed Federal Box 1 wages.',
    researchBody:
      taxYear === 2027
        ? 'Second, every NJ-situs employee pays mandatory NJ Family Leave Insurance (FLI, 0.24% up to $177,100 = $425.04 max), NJ Temporary Disability Insurance (TDI, 0.24% up to $177,100 = $425.04 max), and NJ UI/WF/SWF (0.425% up to $46,400 = $197.20 max). High earners see a crisp mid-year take-home pay jump once YTD wages clear the NJ FLI/TDI ceiling. Meanwhile, PA commuters working in NJ file Form NJ-165 to pay $0 NJ income tax (while NY commuters in Manhattan file dual returns with a NJ resident credit).'
        : 'Second, every NJ-situs employee pays mandatory NJ Family Leave Insurance (FLI, 0.23% up to $171,100 = $393.53 max), NJ Temporary Disability Insurance (TDI, 0.19% up to $171,100 = $325.09 max), and NJ UI/WF/SWF (0.425% up to $44,800 = $190.40 max). High earners see a crisp mid-year take-home pay jump once YTD wages clear the NJ FLI/TDI ceiling. Meanwhile, PA commuters working in NJ file Form NJ-165 to pay $0 NJ income tax (while NY commuters in Manhattan file dual returns with a NJ resident credit).',
    withholdingForm: 'Form NJ-W4 (New Jersey Withholding) / Form NJ-165 (PA Commuter Exemption)',
    supplementalBonusNote: `New Jersey requires employers to withhold bonuses using either the aggregate method or NJ-W4 bracket tables—watch for NJ FLI/TDI deductions on early-year bonuses if under the $${taxYear === 2027 ? '177,100' : '171,100'} ceiling.`,
    spotlightTitle: 'Mid-Year FLI/TDI Paycheck Jump & PA vs. NY Commuter Rules',
    spotlightBody: `Once your annual wages pass $${taxYear === 2027 ? '177,100' : '171,100'}, NJ FLI ($${taxYear === 2027 ? '425.04' : '393.53'} max) and NJ TDI ($${taxYear === 2027 ? '425.04' : '325.09'} max) drop to $0 for the rest of the year. Note the opposite commuter rules at NJ’s two rivers: PA–NJ reciprocity (Form NJ-165 / REV-419) eliminates dual filing across the Delaware River, whereas crossing the Hudson into NYC has NO reciprocity and requires filing a NY non-resident return + NJ resident credit.`,
    checkpoints: [
      {
        title: 'HSA & Section 125 Add-Back Into NJ Box 16 Wages',
        detail:
          'Do not panic when your NJ Gross Income Tax taxable base is higher than Federal Box 1—New Jersey excludes 401(k) contributions, but taxes HSA contributions and many Section 125 cafeteria deductions.',
      },
      {
        title: 'NJ FLI & TDI Cap Out Before Social Security',
        detail: `NJ FLI and TDI stop at $${taxYear === 2027 ? '177,100' : '171,100'} YTD—earlier than Social Security’s $${taxYear === 2027 ? '192,300' : '184,500'} cap—creating two distinct mid-year net-pay bumps for high earners.`,
      },
      {
        title: 'Hudson River Commuters (NJ Resident / NYC Work)',
        detail:
          'NJ residents commuting to Manhattan pay NY State non-resident tax (NEVER NYC local 3.876% tax), pay NY PFL instead of NJ FLI/TDI, and claim a credit on Form NJ-1040.',
      },
    ],
    benchmarkHeading: `New Jersey Take-Home Pay Ladder (${taxYear} 7 Brackets + FLI/TDI)`,
    benchmarkCaption:
      'Spans North Jersey pharma/finance, Central Jersey tech, and South Jersey healthcare pay bands.',
    referenceSalaries: [55000, 85000, 125000, 180000, 260000],
    referenceHourlyRates: [19, 25, 35, 50, 72],
    faqHeading: `New Jersey Pay Stub, FLI/TDI & Commuter Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Why do New Jersey paychecks jump mid-year after NJ FLI and TDI caps?',
        answer:
          taxYear === 2027
            ? 'In 2027, NJ deducts 0.24% for Family Leave Insurance (max $425.04/yr) and 0.24% for Temporary Disability Insurance (max $425.04/yr) up to $177,100, plus 0.425% UI/WF/SWF up to $46,400 ($197.20 max). Once YTD pay clears $177,100, FLI and TDI drop to $0.'
            : 'In 2026, NJ deducts 0.23% for Family Leave Insurance (max $393.53/yr) and 0.19% for Temporary Disability Insurance (max $325.09/yr) up to $171,100, plus 0.425% UI/WF/SWF up to $44,800 ($190.40 max). Once YTD pay clears $171,100, FLI and TDI drop to $0.',
      },
      {
        question: 'Why are my NJ state taxable wages higher than my federal taxable wages on my pay stub?',
        answer:
          'New Jersey does not conform to federal HSA pre-tax exclusions or many Section 125 cafeteria deductions—so while your traditional 401(k) lowers NJ Gross Income Tax, HSA payroll contributions are added back into NJ Box 16 wages.',
      },
      {
        question: 'How does PA–NJ reciprocity differ from commuting between New Jersey and New York?',
        answer:
          'Pennsylvania and New Jersey have full state income tax reciprocity (Form NJ-165 / REV-419) so commuters pay only their home state. New York and New Jersey have NO reciprocity—NJ residents working in NYC pay NY State tax (not NYC city tax) and claim a credit on Form NJ-1040.',
      },
      {
        question: 'Do Jersey City or Newark withhold a local resident city income tax like NYC?',
        answer:
          'No. New Jersey imposes zero employee-paid municipal income taxes on W-2 paychecks (Newark’s 1% payroll tax is legally an employer-only tax that cannot be deducted from employee wages).',
      },
    ],
    seoTitle: 'NJ Paycheck Calculator (2026–2027) · NJ Pay Stub & FLI',
    seoDescription:
      'New Jersey pay stub calculator for 2026–2027 salary and hourly take-home pay: NJ 1.4%–10.75% brackets, FLI/TDI caps, HSA add-backs, and Pub 15-T.',
    alternateNames: ['New Jersey Pay Stub Calculator', 'NJ FLI & TDI Take-Home Estimator'],
    featureList: [
      'New Jersey 7 progressive brackets (1.40%–10.75%)',
      taxYear === 2027
        ? 'NJ FLI ($425.04), TDI ($425.04) & UI/WF ($197.20) cap tracking'
        : 'NJ FLI ($393.53), TDI ($325.09) & UI/WF ($190.40) cap tracking',
      'NJ HSA/Section 125 non-conformity & PA–NJ Form NJ-165',
    ],
  }),

  NM: (taxYear) => ({
    code: 'NM',
    layoutArchetype: 'progressive_bracket_focus',
    heroLead:
      'New Mexico H.B. 252 expanded the state into 6 restructured brackets (1.50%–5.90%) with federal-aligned standard deductions and zero municipal city wage taxes.',
    editorialKicker: 'new mexico payroll brief · h.b. 252 6-tier schedule & federal w-4 sync',
    editorialHeading: 'New Mexico’s Restructured 6-Bracket Schedule: Lower Entry Rates & Wide Middle Tiers',
    researchLead:
      'Under H.B. 252, New Mexico overhauled its long-standing bracket structure by lowering the entry rate to 1.50% and stretching middle tiers—keeping Single taxable income between $33,500 and $66,500 at 4.70%, $66,500 to $210,000 at 4.90%, and reserving the 5.90% top tier strictly for taxable income above $210,000 Single ($315,000 MFJ).',
    researchBody:
      'New Mexico mirrors the full federal standard deduction ($16,100 Single / $32,200 MFJ in 2026; $16,600 / $33,200 in 2027), levies zero city wage taxes in Albuquerque, Santa Fe, or Las Cruces, and does not require a separate state withholding form—employers calculate New Mexico withholding directly from your federal Form W-4. Note for Texas border commuters in Las Cruces/El Paso: TX and NM have no reciprocity, so Las Cruces residents working in El Paso owe NM resident tax on 100% of wages.',
    withholdingForm: 'Federal Form W-4 (New Mexico Uses Federal W-4 Directly)',
    supplementalBonusNote:
      'New Mexico allows employers to withhold separate supplemental bonuses at a flat 5.90% rate—which over-withholds by 1.00%–1.20% for earners under $210,000 Single.',
    spotlightTitle: 'Wide 4.70%–4.90% Middle Plateau & El Paso–Las Cruces Border Rules',
    spotlightBody:
      'Most full-time workers at Sandia/Los Alamos labs, Albuquerque healthcare systems, or Santa Fe agencies stay below the $210K Single ($315K MFJ) 5.90% cliff, locking in a predictable 4.70%–4.90% marginal state rate with zero local wage taxes.',
    checkpoints: [
      {
        title: '5.90% Top Rate Only Starts Above $210K Single / $315K MFJ',
        detail:
          'If your employer uses New Mexico’s 5.90% flat supplemental rate on a bonus while your salary is under $210K, expect a refund of the ~1% difference on Form PIT-1.',
      },
      {
        title: 'No Separate State W-4 Form Required',
        detail:
          'New Mexico relies directly on your federal Form W-4 elections; update federal W-4 Step 4(c) if you want extra state withholding (note NM extra withholding uses a separate payroll request).',
      },
      {
        title: 'Las Cruces, NM Residents Working in El Paso, TX',
        detail:
          'Texas employers withhold 0% state tax, leaving Las Cruces residents with a full New Mexico resident tax bill unless they arrange voluntary NM withholding or quarterly payments.',
      },
    ],
    benchmarkHeading: `New Mexico Salary & Hourly Net Pay (${taxYear} H.B. 252 Tiers)`,
    benchmarkCaption:
      'Calibrated to Albuquerque healthcare/aerospace, Los Alamos national lab, and Santa Fe public-sector wages.',
    referenceSalaries: [40000, 62000, 90000, 130000, 195000],
    referenceHourlyRates: [16, 21, 28, 42, 62],
    faqHeading: `New Mexico H.B. 252 & El Paso Border Q&A (${taxYear})`,
    faqs: [
      {
        question: 'When does New Mexico’s 5.90% top tax bracket actually start?',
        answer:
          'Under H.B. 252’s restructured 6-tier schedule, New Mexico’s 5.90% top marginal rate starts only above $210,000 of taxable income for Single filers ($315,000 MFJ). Taxable wages between $33,500 and $210,000 Single sit in the 4.70%–4.90% tiers.',
      },
      {
        question: 'Does Albuquerque or Santa Fe levy a local municipal wage tax?',
        answer:
          'No. New Mexico Gross Receipts Tax applies to businesses and sales, never to W-2 paychecks. There are zero local city wage taxes and zero mandatory employee SDI/PFML deductions in New Mexico.',
      },
      {
        question: 'If I live in Las Cruces, NM and work in El Paso, TX, do I pay New Mexico income tax?',
        answer:
          'Yes. New Mexico taxes residents on all wages regardless of where they work. Because Texas has 0% state income tax, El Paso employers often withhold $0 state tax—meaning Las Cruces commuters should arrange voluntary NM withholding or estimated payments.',
      },
      {
        question: 'Does New Mexico conform to federal OBBBA overtime and voluntary tip deductions?',
        answer:
          'No. New Mexico starts from Federal AGI (NMSA § 7-2-2), so Schedule 1-A overtime and tip deductions apply to federal income tax only and do not reduce New Mexico taxable wages.',
      },
    ],
    seoTitle: 'New Mexico Paycheck Calculator 2026–2027 · H.B. 252 NM Tiers',
    seoDescription:
      'Estimate 2026–2027 New Mexico salary and hourly take-home pay: H.B. 252 1.5%–5.9% brackets, federal-matched deductions, El Paso border rules, and Pub 15-T.',
    alternateNames: ['Albuquerque Paycheck Calculator', 'Santa Fe NM Net Pay Estimator'],
    featureList: [
      'New Mexico H.B. 252 6-tier brackets (1.50%–5.90%)',
      'Federal-aligned standard deduction & zero city wage tax',
      'Las Cruces–El Paso commuter & 5.90% bonus gap notes',
    ],
  }),

  NY: (taxYear) => ({
    code: 'NY',
    layoutArchetype: 'metro_local_focus',
    heroLead:
      taxYear === 2027
        ? 'New York stacks 9 state brackets (3.80%–10.90% per NYS-50-T-NYS 1/27), NYC local tax (3.078%–3.876%) or Yonkers surcharges, NY PFL (0.452%), and 11.70% bonus withholding.'
        : 'New York stacks 9 state brackets (4.00%–10.90%), NYC progressive resident tax (3.078%–3.876%) or Yonkers surcharges, capped NY PFL (0.388%), and 11.70% bonus withholding.',
    editorialKicker: 'new york payroll brief · ny state, nyc/yonkers local tax & form it-2104',
    editorialHeading: 'Inside an NYC & New York Pay Stub: Triple Tax Stacking, NY PFL & Convenience Rules',
    researchLead:
      taxYear === 2027
        ? 'This NYC paycheck calculator models one of the most layered pay stubs in the United States. Five-borough residents pay Federal Income Tax + FICA + 2027 NY State brackets (lowered on the bottom five tiers to 3.80%–5.80%, topping at 10.90%) + NYC Resident Local Tax (3.078%–3.876% above $50K Single) + mandatory NY Paid Family Leave (0.452% up to $99,957 = $451.81 max) + NY Statutory Disability (DBL, $0.60/week max).'
        : 'This NYC paycheck calculator models one of the most layered pay stubs in the United States. Five-borough residents pay Federal Income Tax + FICA + New York State progressive brackets (4.00%–10.90%) + NYC Resident Local Tax (3.078%–3.876% above $50K Single) + mandatory NY Paid Family Leave (0.388% up to $91,374 = $354.53 max) + NY Statutory Disability (DBL, $0.60/week max). Combined marginal withholding easily crosses 40% for mid-to-senior Manhattan earners.',
    researchBody:
      'Geography matters enormously right outside the five boroughs. Move north to Yonkers and NYC’s 3.876% disappears—replaced by a 16.75% Yonkers resident surcharge on your net NY State tax (while non-residents working inside Yonkers pay a 0.50% earnings tax). Move to Long Island, Westchester (outside Yonkers), Buffalo, or Albany, and local city tax drops to $0. Meanwhile, New York enforces the nation’s toughest "Convenience of the Employer" rule on out-of-state remote workers assigned to a NY office.',
    withholdingForm: 'Form IT-2104 (New York State, NYC & Yonkers Withholding Allowance Certificate)',
    supplementalBonusNote:
      'New York requires a steep 11.70% flat supplemental withholding rate on bonuses and RSU vests—PLUS 4.25% for NYC residents (15.95% combined state+city upfront)—routinely causing sizable spring tax refunds for workers earning under $1M.',
    spotlightTitle: 'NYC Resident (3.876%) vs. Yonkers (16.75% Surcharge) vs. Upstate ($0 Local)',
    spotlightBody:
      taxYear === 2027
        ? 'Only residents living inside the five boroughs (Manhattan, Brooklyn, Queens, Bronx, Staten Island) pay NYC local income tax—NJ, CT, and Long Island commuters working in Midtown pay $0 NYC local tax! Meanwhile, 2027 NY PFL caps at $99,957 ($451.81/yr), giving higher earners a spring paycheck bump.'
        : 'Only residents living inside the five boroughs (Manhattan, Brooklyn, Queens, Bronx, Staten Island) pay NYC local income tax—NJ, CT, and Long Island commuters working in Midtown pay $0 NYC local tax! Meanwhile, NY PFL caps early at $91,374 ($354.53/yr), giving NYC earners a small spring paycheck bump.',
    checkpoints: [
      {
        title: '11.70% NY + 4.25% NYC Supplemental Bonus Over-Withholding',
        detail:
          'Combined with 22% federal and 7.65% FICA, an NYC Wall Street or tech bonus sees ~45.6% withheld upfront. Most workers under $300K recover ~5%–7% of that bonus when filing Form IT-201.',
      },
      {
        title: 'Commuters Into Manhattan Do NOT Pay NYC Local Tax',
        detail:
          'Living in Hoboken, Stamford, White Plains, or Garden City while commuting to Manhattan triggers NY State tax and NY PFL, but $0 NYC 3.876% resident tax.',
      },
      {
        title: 'Strict NY "Convenience of the Employer" Remote Rule',
        detail:
          'Remote workers in FL, TX, NJ, or CT assigned to a New York office generally remain subject to NY State non-resident withholding unless assigned to a bona fide out-of-state employer office.',
      },
    ],
    benchmarkHeading: `New York City Resident Net Pay (${taxYear} NY + NYC + PFL)`,
    benchmarkCaption:
      'Defaulted to NYC Resident (3.078%–3.876%)—switch local jurisdiction above to compare NY State Only ($0 city tax) or Yonkers Resident/Non-Resident.',
    referenceSalaries: [58000, 90000, 135000, 200000, 325000],
    referenceHourlyRates: [20, 28, 40, 58, 85],
    faqHeading: `NYC & New York State Pay Stub Questions (${taxYear})`,
    faqs: [
      {
        question: 'How do NYC and Yonkers local taxes appear on a New York pay stub?',
        answer:
          'Five-borough residents pay progressive NYC resident tax (3.078% to 3.876%) on top of NY State brackets. Yonkers residents pay a 16.75% surcharge on net NY State tax, whereas non-residents working inside Yonkers pay a 0.50% earnings tax. Commuters from NJ, CT, or Long Island into Manhattan owe $0 NYC tax.',
      },
      {
        question: 'Why are bonuses and RSUs taxed so heavily upfront on an NYC pay stub?',
        answer:
          'New York sets statutory flat supplemental rates of 11.70% (NY State) + 4.25% (NYC resident)—far higher than the 5.5%–6.85% state marginal brackets most earners actually occupy. The excess withholding is refunded when you file Form IT-201.',
      },
      {
        question: 'What is the maximum annual NY Paid Family Leave (NY PFL) deduction?',
        answer:
          taxYear === 2027
            ? 'In 2027, NY PFL deducts 0.452% of gross wages up to the statewide average weekly wage cap ($99,957), capping annual employee deductions at $451.81/year—after which NY PFL drops to $0 for the remainder of the year.'
            : 'In 2026, NY PFL deducts 0.388% of gross wages up to the statewide average weekly wage cap ($91,374), capping annual employee deductions at $354.53/year—after which the NY PFL line drops to $0 for the remainder of the year.',
      },
      {
        question: 'Does New York conform to federal OBBBA overtime or tip deductions?',
        answer:
          'No. Under NY Tax Law § 612, New York decouples from federal Schedule 1-A overtime and voluntary tip deductions—both remain fully taxable for NY State, NYC, and Yonkers income tax.',
      },
    ],
    seoTitle: 'NYC Paycheck Calculator & Pay Stub Calculator NY (2026–2027)',
    seoDescription:
      'New York paycheck calculator for 2026–2027 salary and hourly take-home pay: NY brackets, NYC & Yonkers local tax, NY PFL cap, 11.7% bonus, and Pub 15-T.',
    alternateNames: ['New York Paycheck Calculator', 'NYC & Yonkers Pay Stub Estimator'],
    featureList: [
      taxYear === 2027
        ? 'NY State 9 brackets (3.80%–10.90%) & Form IT-2104 baseline'
        : 'NY State 9 brackets (4.00%–10.90%) & Form IT-2104 baseline',
      'NYC resident (3.078%–3.876%) & Yonkers local tax toggle',
      taxYear === 2027
        ? 'NY PFL $451.81 cap & 11.70% + 4.25% bonus reconciliation'
        : 'NY PFL $354.53 cap & 11.70% + 4.25% bonus reconciliation',
    ],
  }),

  NC: (taxYear) => {
    const [annual, payroll, prior, saving] = taxYear === 2027
      ? ['3.49%', '3.59%', '3.99%', '$436.25'] : ['3.99%', '4.09%', '4.25%', '$226.85'];
    return ({
    code: 'NC',
    layoutArchetype: 'rate_reform_focus',
    heroLead:
      `North Carolina cut its flat personal income tax from ${prior} to ${annual} on January 1, ${taxYear}—paired with a $12,750/$25,500 standard deduction and zero city wage taxes.`,
    editorialKicker: `north carolina payroll brief · ${annual} flat rate cut & form nc-4`,
    editorialHeading: `North Carolina’s Drop to ${annual}: How Charlotte & Research Triangle Paychecks Gain`,
    researchLead:
      `This North Carolina paycheck calculator applies NC’s January 1, ${taxYear} rate reduction from ${prior} to ${annual} (the lowest rate in modern North Carolina history). Combined with a $12,750 Single / $25,500 MFJ / $19,125 Head of Household standard deduction and zero municipal wage taxes in Charlotte, Raleigh, Durham, or Greensboro, NC’s effective state rate sits near 3.2%–3.5% for most $70K–$120K earners.`,
    researchBody:
      `Two local details matter when checking a North Carolina pay stub: first, NC withholding tables intentionally add a tiny 0.10% buffer (${payroll} withholding rate on NC-4 formulas vs. the ${annual} statutory tax rate) so taxpayers rarely owe a balance due in April; second, Charlotte commuters living just south of the border in Fort Mill or Rock Hill, SC have NO NC–SC reciprocity—meaning South Carolina residents working in Charlotte pay NC ${annual} non-resident tax and claim a credit on SC Form 1040.`,
    withholdingForm: 'Form NC-4 / NC-4 EZ (North Carolina Employee’s Withholding Allowance Certificate)',
    supplementalBonusNote:
      `North Carolina instructs employers to withhold separate supplemental bonuses at ${payroll} (statutory ${annual} flat rate + 0.10% NCDOR withholding cushion).`,
    spotlightTitle: `Why NCDOR Withholds at ${payroll} vs. ${annual} — Plus the Charlotte–Fort Mill Border`,
    spotlightBody:
      `NCDOR embeds a statutory 0.10% withholding cushion (${payroll}) into Form NC-4 payroll tables so salaried workers typically receive a modest ~$80–$150 state refund. Meanwhile, Fort Mill, SC commuters working in Uptown Charlotte pay NC ${annual} first and pay SC only the spread up to SC’s 6.00% bracket.`,
    checkpoints: [
      {
        title: `Confirm ${taxYear} Payroll Uses ${annual} Statutory Rate (${payroll} NC-4 Table)`,
        detail:
          `Dropping from the previous ${prior} rate to ${annual} saves ${saving}/yr on a $100,000 Single salary—audit your pay stub to verify NCDOR’s updated ${payroll} withholding formula is active.`,
      },
      {
        title: 'NC-4 EZ vs. Long Form NC-4 (Child Deduction)',
        detail:
          'North Carolina offers a $500–$3,000 Child Deduction based on AGI—parents who file Form NC-4 (instead of NC-4 EZ with 0 allowances) capture those savings directly in every paycheck.',
      },
      {
        title: 'OBBBA Overtime & Tips Apply Federally Only in NC',
        detail:
          `Because North Carolina starts from Federal AGI (N.C.G.S. § 105-153.5), federal Schedule 1-A overtime and voluntary tip deductions do not reduce NC ${annual} state tax unless enacted by the General Assembly.`,
      },
    ],
    benchmarkHeading: `North Carolina Net Pay Table (${taxYear} ${annual} Flat Rate)`,
    benchmarkCaption:
      'Reflects Charlotte banking/fintech, Raleigh–Durham Research Triangle biotech/tech, and Triad manufacturing pay.',
    referenceSalaries: [45000, 70000, 98000, 140000, 200000],
    referenceHourlyRates: [16, 22, 30, 44, 62],
    faqHeading: `North Carolina ${annual} Rate, NC-4 & Charlotte Border Q&A (${taxYear})`,
    faqs: [
      {
        question: `What is North Carolina’s paycheck income tax rate in ${taxYear}?`,
        answer:
          `North Carolina lowered its flat personal income tax from ${prior} to ${annual} effective January 1, ${taxYear}, paired with standard deductions of $12,750 Single/MFS, $25,500 MFJ, and $19,125 Head of Household—with zero local city wage taxes.`,
      },
      {
        question: `Why does North Carolina payroll withholding sometimes look like ${payroll} instead of ${annual}?`,
        answer:
          `NCDOR sets its statutory payroll withholding rate 0.10 percentage points above the actual tax rate (${payroll} vs. ${annual}) to minimize year-end underpayment balances. Your total income, credits and other payments determine the balance on Form D-400.`,
      },
      {
        question: 'If I live in Fort Mill, SC and commute to Charlotte, NC, is there reciprocity?',
        answer:
          `No. North Carolina and South Carolina have no reciprocity agreement. You pay NC ${annual} non-resident tax on Charlotte wages first, then claim a credit on your South Carolina resident return so the same income is not taxed twice.`,
      },
      {
        question: 'Does North Carolina conform to federal OBBBA overtime or tip deductions?',
        answer:
          `No. North Carolina begins with Federal AGI (N.C.G.S. § 105-153.5), so federal Schedule 1-A overtime and tip deductions trim your IRS bill only while NC continues taxing wages at ${annual}.`,
      },
    ],
    seoTitle: `NC Paycheck Calculator ${taxYear} · ${annual} North Carolina`,
    seoDescription:
      `Audit ${taxYear} North Carolina salary and hourly take-home pay: NC ${annual} flat tax cut, $12.75K/$25.5K deductions, Form NC-4, and IRS Pub 15-T math.`,
    alternateNames: ['North Carolina Take-Home Pay Estimator', 'Charlotte & Raleigh Paycheck Calculator'],
    featureList: [
      `North Carolina ${annual} reduced flat rate (down from ${prior})`,
      `$12,750 Single / $25,500 MFJ standard deduction & ${payroll} NC-4 note`,
      'Charlotte–SC border dual-state & OBBBA non-conformity alerts',
    ],
  });
  },

  ND: (taxYear) => ({
    code: 'ND',
    layoutArchetype: 'reciprocity_corridor',
    heroLead:
      'North Dakota exempts the first $48,475 Single ($80,975 MFJ) of Federal Taxable Income at 0%—with ultra-low 1.95%/2.50% top tiers and MN/MT reciprocity.',
    editorialKicker: 'north dakota payroll brief · $48,475 zero bracket & fargo–moorhead reciprocity',
    editorialHeading: 'Why Most North Dakota Workers Pay Near-Zero State Income Tax on Paychecks',
    researchLead:
      'North Dakota boasts the lowest active income tax schedule of any taxing US state. Because North Dakota starts from Federal Taxable Income (after the $16,100+ Single / $32,200+ MFJ federal standard deduction) AND applies a 0% bracket on the first $48,475 Single ($80,975 MFJ) of taxable income, a Single worker earning $64,000 in Fargo or Bismarck—or a married couple earning $113,000—literally pays $0.00 in North Dakota state income tax!',
    researchBody:
      'Even above that massive tax-free floor, North Dakota charges just 1.95% up to $244,825 Single ($296,150 MFJ) and caps out at 2.50%. Along the Red River in Fargo–Moorhead and Grand Forks–East Grand Forks, North Dakota’s reciprocity treaties with both Minnesota and Montana make home-state domicile hugely valuable: Fargo residents working across the bridge in Moorhead, MN file Form MWR to stay under ND’s 0%–2.50% brackets instead of Minnesota’s 5.35%–9.85%.',
    withholdingForm: 'Federal Form W-4 (ND Uses Federal W-4) / Form NDW-R (MN & MT Reciprocity)',
    supplementalBonusNote:
      'North Dakota’s flat supplemental bonus withholding rate is just 1.50%—matching the state’s minimal effective tax burden.',
    spotlightTitle: 'Fargo–Moorhead Reciprocity Bonus: Paying 0%–1.95% Instead of MN 6.80%',
    spotlightBody:
      'A Fargo resident earning $95,000 across the Red River in Moorhead, MN saves over $4,500/year in income tax by keeping Form MWR on file with their Minnesota employer (note MN Paid Leave 0.44% still applies to MN-situs jobs).',
    checkpoints: [
      {
        title: '$64,575 Single / $113,175 MFJ Effective 0% Wage Floor',
        detail:
          'Combining the federal standard deduction and ND’s 0% bracket means zero state income tax for the majority of North Dakota households.',
      },
      {
        title: 'Rolling FTI Conformity Stretches the 0% Floor Further',
        detail:
          'Qualifying OBBBA overtime and voluntary tip deductions flow directly into North Dakota’s Federal Taxable Income base, pushing even more Bakken overtime workers into the $0 ND state tax tier.',
      },
      {
        title: 'File Form MWR (MN) or MW-4 (MT) Immediately If Commuting',
        detail:
          'Without the reciprocity certificate on file, Minnesota or Montana employers withhold 5%–7% out-of-state tax that takes months to recover.',
      },
    ],
    benchmarkHeading: `North Dakota Take-Home Pay Table (${taxYear} 0% / 1.95% / 2.50%)`,
    benchmarkCaption:
      'Reflects Fargo tech/healthcare, Bismarck energy/state, and Williston Basin oilfield compensation.',
    referenceSalaries: [45000, 68000, 95000, 140000, 210000],
    referenceHourlyRates: [18, 24, 32, 46, 65],
    faqHeading: `North Dakota Zero Bracket & Reciprocity Q&A (${taxYear})`,
    faqs: [
      {
        question: 'How much can you earn in North Dakota and still pay $0 state income tax?',
        answer: `After the ${taxYear} federal standard deduction ($${taxYear === 2027 ? '16,600' : '16,100'} Single / $${taxYear === 2027 ? '33,200' : '32,200'} MFJ) plus North Dakota’s 0% bracket ($48,475 Single / $80,975 MFJ), a Single worker pays $0 ND state tax up to ~$${taxYear === 2027 ? '65,075' : '64,575'} gross wages (~$${taxYear === 2027 ? '114,175' : '113,175'} MFJ).`,
      },
      {
        question: 'How do Fargo–Moorhead commuters use ND–MN reciprocity?',
        answer:
          'North Dakota residents working in Minnesota submit Minnesota Form MWR to halt MN income tax withholding and stay under ND’s 0%–2.50% schedule. Minnesota residents working in North Dakota submit Form NDW-R to pay Minnesota tax only.',
      },
      {
        question: 'Does North Dakota conform to federal OBBBA overtime and tip deductions?',
        answer:
          'Yes. Because North Dakota starts directly from Federal Taxable Income (N.D.C.C. § 57-38-30.3), federal Schedule 1-A overtime and voluntary tip deductions reduce North Dakota taxable income automatically.',
      },
      {
        question: 'What is North Dakota’s withholding rate on year-end bonuses?',
        answer:
          'North Dakota sets a flat supplemental withholding rate of just 1.50% on separately paid bonuses and commissions, with zero municipal city wage taxes statewide.',
      },
    ],
    seoTitle: 'North Dakota Paycheck Calculator 2026–2027 · 0%–2.5% ND Tax',
    seoDescription:
      'See 2026–2027 North Dakota salary and hourly take-home pay: ND’s $48,475 0% bracket, 1.95%/2.50% tiers, MN/MT reciprocity, OBBBA conformity, and Pub 15-T.',
    alternateNames: ['Fargo & Bismarck Paycheck Calculator', 'North Dakota Zero-Bracket Estimator'],
    featureList: [
      'North Dakota $48,475 Single / $80,975 MFJ 0% bracket',
      'Ultra-low 1.95% / 2.50% top tiers & rolling FTI conformity',
      'Fargo–Moorhead MN/MT commuter reciprocity (Form NDW-R / MWR)',
    ],
  }),

  OH: (taxYear) => ({
    code: 'OH',
    layoutArchetype: 'metro_local_focus',
    heroLead:
      'Ohio H.B. 96 moved state tax to a flat 2.75% above $26,050—but municipal city taxes in Columbus (2.50%), Cleveland (2.50%), and Cincinnati (1.80%) often equal the state bill itself.',
    editorialKicker: 'ohio payroll brief · h.b. 96 2.75% flat state tax & rita/cca city taxes',
    editorialHeading: 'Ohio’s Split Paycheck Reality: Shrinking 2.75% State Tax vs. 2.50% Municipal Wage Taxes',
    researchLead:
      'Ohio’s state-level tax burden has fallen dramatically under H.B. 96: the first $26,050 of Ohio taxable income pays 0.00%, and every dollar above $26,050 pays a single flat 2.75% (after a $2,400 personal exemption). Yet Ohio workers rarely feel like they live in a low-tax state because over 600 Ohio municipalities—administered via RITA, CCA, or city finance offices—levy separate local wage taxes ranging from 1.00% to 3.00%.',
    researchBody:
      'In Columbus (2.50%), Cleveland (2.50%), and Cincinnati (1.80%), your municipal paycheck deduction is assessed on gross W-2/Medicare-style qualifying wages—meaning traditional 401(k) contributions do NOT reduce Ohio city tax! Worse still for suburban commuters, if you work in one Ohio city and live in another that grants less than a 100% municipal credit, you can owe a second local balance directly to RITA at year-end. Note also that Ohio’s 5-state reciprocity (IN, KY, MI, PA, WV via Form IT-4NR) NEVER exempts Ohio municipal city taxes.',
    withholdingForm: 'Form IT 4 (Ohio Withholding & School District) / Form IT-4NR (Reciprocity)',
    supplementalBonusNote:
      'Ohio sets a 3.50% flat state supplemental withholding rate on bonuses (slightly above the 2.75% state rate), plus full Columbus/Cleveland/Cincinnati municipal tax on gross bonus pay.',
    spotlightTitle: 'Why RITA/CCA City Taxes & School District Taxes Catch Ohio Workers Off Guard',
    spotlightBody:
      'Ohio pay stubs can carry up to THREE separate Ohio lines: (1) Ohio State Income Tax (0% up to $26,050; 2.75% above), (2) Municipal City Income Tax (e.g., 2.50% Columbus/Cleveland, NO 401(k) exclusion), and (3) Ohio School District Income Tax (SDIT, 0.50%–2.00% in participating suburban/rural school districts).',
    checkpoints: [
      {
        title: '401(k) Deferrals Do NOT Reduce Ohio City Income Taxes',
        detail:
          'While pre-tax 401(k) contributions cut federal tax and Ohio’s 2.75% state tax, Columbus, Cleveland, and Cincinnati assess their 1.80%–2.50% municipal tax on gross qualifying wages including 401(k).',
      },
      {
        title: 'Form IT-4NR Reciprocity Skips State Tax — NOT City Tax',
        detail:
          'Northern Kentucky commuters driving into downtown Cincinnati (1.80%) or PA/WV commuters working in Youngstown or Steubenville skip Ohio’s 2.75% state tax via IT-4NR, but still owe the Ohio city tax.',
      },
      {
        title: 'Check Your Four-Digit School District Code on Form IT 4',
        detail:
          'Roughly 200 Ohio school districts levy a separate School District Income Tax (SDIT). Entering the right 4-digit code on Form IT 4 avoids a surprise Ohio SD 100 bill.',
      },
    ],
    benchmarkHeading: `Ohio Statewide Take-Home Pay (${taxYear} 2.75% Over $26,050)`,
    benchmarkCaption:
      'Shown outside taxing municipalities—select Columbus (2.50%), Cleveland (2.50%), or Cincinnati (1.80%) above to add city wage tax.',
    referenceSalaries: [44000, 66000, 92000, 130000, 185000],
    referenceHourlyRates: [16, 22, 29, 41, 58],
    faqHeading: `Ohio H.B. 96, RITA City Tax & Reciprocity Q&A (${taxYear})`,
    faqs: [
      {
        question: 'How does Ohio’s 2.75% flat tax over $26,050 work alongside Columbus or Cleveland city tax?',
        answer:
          'Ohio levies 0% state tax on the first $26,050 of taxable income and 2.75% above $26,050. Separately, municipalities like Columbus (2.50%), Cleveland (2.50%), and Cincinnati (1.80%) withhold city income tax on 100% of qualifying wages from the very first dollar.',
      },
      {
        question: 'Do pre-tax 401(k) contributions reduce Columbus, Cleveland, or Cincinnati city income tax?',
        answer:
          'No. Under Ohio municipal tax law (ORC Ch. 718), employee traditional 401(k)/403(b) deferrals remain part of "qualifying wages" (generally Box 5 Medicare wages) and are fully subject to Ohio municipal income taxes.',
      },
      {
        question: 'If I live in Kentucky or Pennsylvania and work in Cincinnati or Cleveland, does reciprocity exempt city tax?',
        answer:
          'No. Filing Form IT-4NR exempts IN, KY, MI, PA, and WV commuters from Ohio’s 2.75% STATE income tax only—municipal city taxes in Cincinnati, Cleveland, Columbus, and Toledo still apply to workdays inside city limits.',
      },
      {
        question: 'Why does Ohio withhold 3.50% on bonuses when the state flat rate is 2.75%?',
        answer:
          'Ohio’s administrative flat supplemental withholding rate remains 3.50% on separately paid bonuses, creating a small ~0.75% state over-withholding cushion that is refunded when you file Ohio Form IT 1040.',
      },
    ],
    seoTitle: 'Ohio Paycheck Calculator 2026–2027 · 2.75% OH & City Taxes',
    seoDescription:
      'Audit 2026–2027 Ohio salary and hourly take-home pay: H.B. 96 2.75% state tax over $26K, Columbus/Cleveland/Cincinnati city tax, IT-4NR, and Pub 15-T.',
    alternateNames: ['Columbus & Cleveland Paycheck Calculator', 'Ohio Municipal Tax Estimator'],
    featureList: [
      'Ohio H.B. 96 0% up to $26,050 / 2.75% flat state schedule',
      'Columbus (2.50%), Cleveland (2.50%) & Cincinnati (1.80%) selector',
      '401(k) municipal add-back & Form IT-4NR reciprocity rules',
    ],
  }),

  OK: (taxYear) => ({
    code: 'OK',
    layoutArchetype: 'rate_reform_focus',
    heroLead:
      'Oklahoma H.B. 2764 consolidated its brackets and lowered the top marginal rate to 4.50% on January 1, 2026—with zero city wage taxes in Oklahoma City or Tulsa.',
    editorialKicker: 'oklahoma payroll brief · h.b. 2764 4.50% top rate & form ok-w-4',
    editorialHeading: 'Oklahoma After H.B. 2764: Fewer Brackets, 4.50% Top Rate & Clean Pay Stubs',
    researchLead:
      'Effective January 1, 2026 under H.B. 2764, Oklahoma compressed its cluttered six-tier schedule into three cleaner brackets (0.25%, 2.50%, and 4.50% above $7,200 Single / $14,400 MFJ—down from 4.75%) while maintaining a $6,350 Single / $12,700 MFJ standard deduction and $1,000 per-person exemption.',
    researchBody:
      'Because neither Oklahoma City, Tulsa, Norman, nor Broken Arrow levies any municipal wage tax—and Oklahoma charges $0 in mandatory employee disability or paid leave taxes—Oklahoma pay stubs stay remarkably clean. Just watch one detail: Oklahoma’s top 4.50% tier still kicks in early ($7,200 taxable Single), so bonuses, overtime shifts, and raises are effectively taxed at a predictable 4.50% state marginal rate.',
    withholdingForm: 'Form OK-W-4 (Oklahoma Employee’s Withholding Allowance Certificate)',
    supplementalBonusNote:
      'Oklahoma sets a flat supplemental withholding rate equal to the top marginal bracket (4.50% post-H.B. 2764), keeping bonus checks aligned with Form 511 liability.',
    spotlightTitle: 'Zero City Wage Taxes & Tribal Reservation Exemption Rules',
    spotlightBody:
      'Oklahoma has zero local city or county paycheck income taxes. Separately, enrolled tribal members who both live AND earn income within their tribe’s reservation boundaries in eastern Oklahoma may qualify for an Oklahoma income tax exemption on qualifying tribal-territory wages (Form 511-TX / OK-W-4 exempt claim).',
    checkpoints: [
      {
        title: `Verify Employer Applies H.B. 2764 4.50% Top Rate in ${taxYear}`,
        detail:
          'H.B. 2764 lowered Oklahoma’s top rate from 4.75% to 4.50% beginning January 1, 2026—saving ~$225/yr per $100,000 earned compared with pre-reform tables.',
      },
      {
        title: 'Form OK-W-4 Still Uses Traditional Allowance Counts',
        detail:
          'Unlike the federal W-4, Form OK-W-4 still collects numerical allowances ($1,000 each) for yourself, spouse, and dependents—confirm you claimed all eligible household members.',
      },
      {
        title: 'OBBBA Overtime & Tips Apply Federally Only in Oklahoma',
        detail:
          'Oklahoma begins with Federal AGI (68 O.S. § 2353), so federal Schedule 1-A overtime and tip deductions trim federal tax while leaving Oklahoma 4.50% wages unchanged.',
      },
    ],
    benchmarkHeading: `Oklahoma Salary & Hourly Take-Home Pay (${taxYear} H.B. 2764 · 4.50%)`,
    benchmarkCaption:
      'Calibrated to Oklahoma City energy/aviation, Tulsa aerospace/healthcare, and Norman public-sector pay.',
    referenceSalaries: [38000, 56000, 82000, 118000, 168000],
    referenceHourlyRates: [15, 20, 27, 38, 55],
    faqHeading: `Oklahoma H.B. 2764 & Form OK-W-4 Q&A (${taxYear})`,
    faqs: [
      {
        question: 'How did Oklahoma H.B. 2764 change 2026 and 2027 paycheck withholding?',
        answer:
          'Effective January 1, 2026, H.B. 2764 consolidated Oklahoma’s brackets into three tiers (0.25%, 2.50%, and 4.50% above $7,200 Single / $14,400 MFJ) and cut the top rate from 4.75% to 4.50%.',
      },
      {
        question: 'Do Oklahoma City or Tulsa charge a local municipal wage tax?',
        answer:
          'No. Oklahoma prohibits local city and county payroll income taxes statewide, and has no mandatory employee SDI or paid family leave deductions.',
      },
      {
        question: 'How does Oklahoma tax year-end bonuses and oilfield/shift overtime?',
        answer:
          'Separate bonuses withhold at Oklahoma’s top rate (4.50%). Overtime pay remains subject to Oklahoma 4.50% income tax because Oklahoma starts from Federal AGI and does not conform to federal Schedule 1-A OBBBA deductions.',
      },
      {
        question: 'What is Oklahoma’s standard deduction and personal exemption?',
        answer:
          'Oklahoma provides a $6,350 Single ($12,700 MFJ, $9,350 Head of Household) standard deduction plus a $1,000 personal exemption per filer and dependent claimed on Form OK-W-4.',
      },
    ],
    seoTitle: 'Oklahoma Paycheck Calculator 2026–2027 · H.B. 2764 4.50% OK',
    seoDescription:
      'Compute 2026–2027 Oklahoma salary and hourly take-home pay: H.B. 2764 0.25%–4.50% brackets, Form OK-W-4, zero city wage tax, and IRS Pub 15-T math.',
    alternateNames: ['Oklahoma City & Tulsa Paycheck Calculator', 'Oklahoma H.B. 2764 Estimator'],
    featureList: [
      'Oklahoma H.B. 2764 compressed brackets (0.25%–4.50%)',
      '$6,350/$12,700 standard deduction + $1,000 personal exemptions',
      'Zero OKC/Tulsa city tax & Form OK-W-4 withholding rules',
    ],
  }),

  OR: (taxYear) => ({
    code: 'OR',
    layoutArchetype: 'mandatory_leave_focus',
    heroLead:
      taxYear === 2027
        ? 'Oregon 2027 Pub 150-206-436 stacks indexed brackets (8.75% starts at $11,400; 9.90% at $125K), Paid Leave Oregon (0.60% up to $192,300), 0.10% Transit Tax, and Portland SHS/PFA.'
        : 'Oregon stacks steep brackets (8.75% starts at $11,050; 9.90% at $125K), Paid Leave Oregon (0.60%), uncapped 0.10% Transit Tax, and Portland Metro high-earner surtaxes.',
    editorialKicker: 'oregon payroll brief · 9.9% bracket, paid leave or, transit & portland shs/pfa',
    editorialHeading: 'Decoding an Oregon Pay Stub: Four State/Local Layers & the Vancouver, WA Bridge Trap',
    researchLead:
      taxYear === 2027
        ? 'Because Oregon has 0% general sales tax, it leans heavily on payroll withholding. Per 2027 Oregon DOR Pub 150-206-436, the 8.75% bracket starts at $11,400 of taxable income ($22,800 MFJ) and steps to 9.90% above $125,000 ($250,000 MFJ), with a $2,910/$5,820 standard deduction, $263 exemption credit, and an $8,750 federal tax subtraction cap. Every Oregon paycheck also deducts 0.60% Paid Leave Oregon (capped at $192,300) and an uncapped 0.10% Oregon Statewide Transit Tax (STT).'
        : 'Because Oregon has 0% general sales tax, it leans heavily on payroll withholding. Oregon’s 8.75% bracket begins at just $11,050 of taxable income ($22,100 MFJ) and steps to 9.90% above $125,000 ($250,000 MFJ)—though Oregon partially softens this by allowing a federal income tax paid subtraction (up to ~$8,500) on Form OR-40 and a $256 personal exemption credit. On top of state income tax, every Oregon paycheck deducts 0.60% Paid Leave Oregon (capped at the SSA base) AND an uncapped 0.10% Oregon Statewide Transit Tax (STT).',
    researchBody:
      'High earners in the Portland Metro / Multnomah County area face a fourth layer: Metro Supportive Housing Services (SHS, 1.00% over $125K Single / $200K MFJ) plus Multnomah County Preschool for All (PFA, 1.50% over $125K/$200K and 3.00% over $250K/$400K, after commissioners delayed the scheduled 0.8% hike until January 1, 2028). Meanwhile, Vancouver, WA residents commuting south across the Columbia River into Portland owe full Oregon 8.75%–9.90% non-resident tax (and Metro SHS if >$125K), whereas remote days worked from Vancouver, WA escape Oregon tax completely.',
    withholdingForm: 'Form OR-W-4 (Oregon Employee’s Withholding Statement and Exemption Certificate)',
    supplementalBonusNote:
      'Oregon enforces an 8.00% flat supplemental withholding rate on bonuses and RSU vests, plus 0.60% Paid Leave Oregon (up to SSA cap) and 0.10% uncapped OR Transit Tax.',
    spotlightTitle: 'Portland Metro SHS + Multnomah PFA (Up to +4.00% Over $250K) & Rolling FTI Conformity',
    spotlightBody:
      'Oregon anchors directly to Federal Taxable Income (ORS § 316.048), meaning federal Schedule 1-A overtime and voluntary tip deductions flow through to save 8.75%–9.90% Oregon state tax too—one of the highest state OBBBA savings rates in America! Meanwhile, Paid Leave Oregon (0.60%) caps at the SSA base while the 0.10% OR Transit Tax has NO cap.',
    checkpoints: [
      {
        title: 'Portland Metro / Multnomah County High-Earner Cliff ($125K / $200K)',
        detail:
          'Select "Portland Metro SHS + Multnomah PFA" above if you earn over $125,000 Single ($200,000 MFJ) in Portland—combined local surtaxes add 2.50% above $125K and 4.00% above $250K.',
      },
      {
        title: 'Vancouver, WA Commuters Should Log Every Remote Workday',
        detail:
          'Clark County, WA residents working hybrid for a Portland company owe Oregon tax ONLY on days physically worked inside Oregon—saving nearly 9% on every day worked from your Washington home.',
      },
      {
        title: 'Rolling FTI Conformity Amplifies OBBBA Overtime & Tip Relief',
        detail:
          'Because Oregon tracks Federal Taxable Income, qualifying FLSA overtime premiums can save both federal tax AND 8.75%–9.90% Oregon state tax.',
      },
    ],
    benchmarkHeading: `Oregon Statewide Take-Home Pay (${taxYear} OR Tax + PLO + Transit)`,
    benchmarkCaption:
      'Includes Paid Leave Oregon (0.60%) & 0.10% Transit Tax; toggle Portland Metro SHS/PFA above to model high-earner Multnomah local taxes above $125K/$250K.',
    referenceSalaries: [52000, 82000, 125000, 185000, 275000],
    referenceHourlyRates: [19, 25, 35, 50, 72],
    faqHeading: `Oregon Paid Leave, Transit Tax & Portland SHS/PFA Q&A (${taxYear})`,
    faqs: [
      {
        question: 'What are the Paid Leave Oregon and Oregon Transit Tax lines on my pay stub?',
        answer: `Every Oregon W-2 paycheck deducts 0.60% employee share for Paid Leave Oregon (capped at the ${taxYear} SSA ceiling of $${taxYear === 2027 ? '192,300' : '184,500'}) plus a separate 0.10% Oregon Statewide Transit Tax on 100% of gross wages with no cap.`,
      },
      {
        question: 'Who owes the Portland Metro SHS and Multnomah County Preschool for All local taxes?',
        answer:
          'Taxpayers with taxable income above $125,000 Single ($200,000 MFJ) living in or earning Portland Metro/Multnomah wages owe 1.00% Metro SHS plus 1.50% Multnomah PFA (rising to 3.00% PFA above $250K Single / $400K MFJ)—adding 2.50% to 4.00% locally.',
      },
      {
        question: 'If I live in Vancouver, WA and commute to Portland, OR, do I pay Oregon income tax?',
        answer:
          'Yes—on days you physically work inside Oregon (at 4.75%–9.90% plus Paid Leave Oregon and OR Transit Tax). However, days you work remotely from your Vancouver, WA home are exempt from Oregon income tax when apportioned on Form OR-40-N.',
      },
      {
        question: 'Do federal OBBBA overtime and voluntary tip deductions reduce Oregon state income tax?',
        answer:
          'Yes. Oregon uses rolling Federal Taxable Income conformity (ORS § 316.048), so Schedule 1-A overtime and tip deductions flow through to cut your 8.75%–9.90% Oregon tax bill (while Paid Leave Oregon and Transit Tax remain on gross wages).',
      },
    ],
    seoTitle: 'Oregon Paycheck Calculator 2026–2027 · OR, PLO & Portland',
    seoDescription:
      'Audit 2026–2027 Oregon salary and hourly take-home pay: 4.75%–9.90% OR tiers, 0.60% Paid Leave OR, 0.10% Transit Tax, Portland SHS/PFA, and Pub 15-T.',
    alternateNames: ['Portland Paycheck Calculator', 'Oregon Paid Leave & SHS Tax Estimator'],
    featureList: [
      taxYear === 2027
        ? 'Oregon 2027 indexed brackets (4.75%–9.90%) + $263 credit'
        : 'Oregon 4.75%–9.90% brackets + $256 personal credit',
      'Paid Leave Oregon (0.60% cap) & uncapped 0.10% Transit Tax',
      'Portland Metro SHS + Multnomah PFA high-earner local toggle',
    ],
  }),

  PA: (taxYear) => ({
    code: 'PA',
    layoutArchetype: 'metro_local_focus',
    heroLead:
      'Pennsylvania’s flat 3.07% state tax does NOT exclude employee 401(k) deferrals—and Philadelphia’s Wage Tax steps down on July 1, 2026 (3.735% Res / 3.425% Non-Res).',
    editorialKicker: 'pennsylvania payroll brief · 401(k) add-back, philly july 1 rate & eit/lst',
    editorialHeading: 'Pennsylvania Pay Stub Traps: The 401(k) Add-Back, Philly’s July 1 Drop & $52 LST',
    researchLead:
      'This Pennsylvania paycheck calculator models two PA statutory rules that trip up generic national tools. First, under 72 P.S. § 7303(a)(1), Pennsylvania is the ONLY state in America that taxes employee traditional 401(k) and 403(b) contributions upfront: put $20,000 into your 401(k), and PA still charges 3.07% ($614) on it today (though PA later exempts qualified retirement distributions in retirement).',
    researchBody:
      'Second, municipal wage taxes hit nearly every Pennsylvania worker. Philadelphia levies the steepest city wage tax in the nation, stepping down mid-year on July 1, 2026 from 3.74% to 3.735% for residents (and 3.43% to 3.425% for suburban/NJ commuters)—applying on gross pay including 401(k) deferrals. Outside Philadelphia (Pittsburgh, Harrisburg, Lehigh Valley, Bucks/Montgomery suburbs), municipalities charge Act 32 Earned Income Tax (typically 1.00%–3.00%) plus a $52/year Local Services Tax (exempt if total annual gross wages are under $12,000).',
    withholdingForm: 'PA Residency Certification Form (Local PSD Code) / Form REV-419 (Reciprocity)',
    supplementalBonusNote:
      'Pennsylvania taxes bonuses and commissions at the exact flat 3.07% state rate plus your Philadelphia Wage Tax or local EIT rate (and a tiny 0.07% PA employee SUI withholding).',
    spotlightTitle:
      taxYear === 2027
        ? 'Philadelphia 3.735% / 3.425% Wage Tax & PA–NJ Reciprocity Limit'
        : 'Pay-Date Sensitivity: July 1, 2026 Philadelphia Step-Down & PA–NJ Reciprocity Limit',
    spotlightBody:
      taxYear === 2027
        ? 'Following the July 1, 2026 fiscal step-down, Philadelphia levies 3.735% on residents and 3.425% on suburban/NJ commuters throughout 2027. Crucial NJ commuter trap: PA–NJ reciprocity (Form REV-419) waives PA’s 3.07% state tax, but NEVER waives Philadelphia’s 3.425% Non-Resident Wage Tax!'
        : 'Switch the Pay Date in the workbench above between June 30, 2026 and July 1, 2026 with Philadelphia selected to watch the rate shift live (3.74% → 3.735% Resident; 3.43% → 3.425% Non-Resident). Crucial NJ commuter trap: PA–NJ reciprocity (Form REV-419) waives PA’s 3.07% state tax, but NEVER waives Philadelphia’s 3.425% Non-Resident Wage Tax!',
    checkpoints: [
      {
        title: 'Employee 401(k) Deferrals Stay Taxable in PA & Philadelphia',
        detail:
          'Your PA Box 16 state wages and Box 18 local wages will exceed Federal Box 1 by the exact dollar amount of your traditional 401(k) contribution—this is statutory PA law, not a payroll error.',
      },
      {
        title: 'Philadelphia Non-Residents Can Refund Remote Workdays',
        detail:
          'Suburban PA or South Jersey commuters required by their employer to work from home outside Philadelphia can file a Philadelphia Wage Tax Refund Petition for remote days.',
      },
      {
        title: '$12,000 Gross Income Floor on the $52 Local Services Tax (LST)',
        detail:
          'Outside Philadelphia, employees earning under $12,000/year in a municipality can file an LST Exemption Certificate so the $52/yr ($1/week) Local Services Tax is not deducted.',
      },
    ],
    benchmarkHeading: `Pennsylvania Statewide Net Pay (${taxYear} 3.07% Flat Rate)`,
    benchmarkCaption:
      'Shown statewide before local taxes—select Philadelphia (Res/Non-Res) or PA EIT (1.00%) + $52 LST in the workbench above to compare city take-home pay.',
    referenceSalaries: [45000, 68000, 95000, 135000, 195000],
    referenceHourlyRates: [16, 22, 30, 42, 62],
    faqHeading: `Pennsylvania, Philadelphia & 401(k) Pay Stub Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Why are my Pennsylvania Box 16 state wages higher than Federal Box 1 when I contribute to a 401(k)?',
        answer:
          'Under 72 P.S. § 7303(a)(1), Pennsylvania does NOT allow a pre-tax exclusion for employee traditional 401(k) or 403(b) contributions. Your deferrals save federal tax today but remain subject to PA’s 3.07% tax (and PA local EIT / Philadelphia Wage Tax).',
      },
      {
        question: 'How does the July 1, 2026 Philadelphia Wage Tax rate change affect my paycheck?',
        answer:
          'Philadelphia’s fiscal year begins July 1. On July 1, 2026, the Philadelphia Wage Tax steps down from 3.74% to 3.735% for city residents and from 3.43% to 3.425% for non-residents working inside Philadelphia.',
      },
      {
        question: 'If I live in New Jersey and commute to Philadelphia, does Form REV-419 exempt Philadelphia Wage Tax?',
        answer:
          'No. Filing Form REV-419 under PA–NJ reciprocity exempts you ONLY from Pennsylvania’s 3.07% state income tax. South Jersey commuters working in Philadelphia still pay Philadelphia’s 3.425% Non-Resident Wage Tax (which NJ credits on Form NJ-1040).',
      },
      {
        question: 'When is the $52 Pennsylvania Local Services Tax (LST) waived?',
        answer:
          'Outside Philadelphia, municipalities levying a $52/year LST must exempt low-income workers whose total annual earned income within that municipality is under $12,000, and collect it ratably ($2/biweekly) rather than in one lump sum.',
      },
    ],
    seoTitle: 'PA Paycheck Calculator (2026–2027) · Philadelphia & EIT',
    seoDescription:
      'Audit 2026–2027 PA salary and hourly take-home pay: 3.07% Pennsylvania flat tax, 401(k) add-back, July 1 Philadelphia Wage Tax, EIT/LST, and Pub 15-T.',
    alternateNames: ['Philadelphia Wage Tax Calculator', 'Pennsylvania 401(k) & EIT Estimator'],
    featureList: [
      'PA 3.07% flat tax with statutory 401(k) add-back',
      'Date-versioned July 1, 2026 Philadelphia Wage Tax (3.735%/3.425%)',
      'PA municipal EIT + $52 LST ($12K floor) & REV-419 reciprocity',
    ],
  }),

  RI: (taxYear) => ({
    code: 'RI',
    layoutArchetype: 'mandatory_leave_focus',
    heroLead: `Rhode Island combines three progressive brackets (3.75%–5.99%) with mandatory 1.30% RI TDI/TCI capped at $${taxYear === 2027 ? '92,000' : '89,200'}—creating a crisp mid-year paycheck bump.`,
    editorialKicker: 'rhode island payroll brief · 1.30% ri tdi/tci cap & form ri w-4',
    editorialHeading: 'Rhode Island Paychecks: Why Your Net Pay Jumps Once Wages Clear the RI TDI/TCI Cap',
    researchLead: `Rhode Island keeps state income tax relatively straightforward—three brackets of 3.75% (up to $79,900), 4.75% (up to $181,650), and 5.99% above, paired with a $10,900 Single / $21,800 MFJ standard deduction and $5,100 personal exemption, with zero municipal city wage taxes in Providence, Warwick, or Cranston.`,
    researchBody: `The standout line on every Rhode Island W-2 pay stub is Temporary Disability & Caregiver Insurance (RI TDI/TCI): employees fund 100% of the program at 1.30% up to an annual taxable wage cap of $${taxYear === 2027 ? '92,000' : '89,200'} (max $${taxYear === 2027 ? '1,196.00' : '1,159.60'}/yr). Because that cap is less than half the Social Security wage ceiling, an employee earning $120,000 sees RI TDI/TCI drop to $0 around September—delivering an immediate $60+ raise per biweekly check.`,
    withholdingForm: 'Form RI W-4 (Rhode Island Employee’s Withholding Allowance Certificate)',
    supplementalBonusNote:
      'Rhode Island permits a 5.99% flat supplemental withholding rate on bonuses paid separately—plus 1.30% RI TDI/TCI if your YTD wages are still below the annual cap.',
    spotlightTitle: `Mid-Year RI TDI/TCI Stop ($${taxYear === 2027 ? '92,000' : '89,200'}) & Providence–Boston Commuters`,
    spotlightBody: `Unlike California’s uncapped 1.30% SDI, Rhode Island caps its 1.30% TDI/TCI at $${taxYear === 2027 ? '92,000' : '89,200'}. For Providence residents riding the MBTA Commuter Rail into Boston, note there is no RI–MA reciprocity: Massachusetts withholds 5.00% + 0.46% MA PFML (instead of RI TDI), and Rhode Island grants a resident credit on Form RI-1040.`,
    checkpoints: [
      {
        title: `RI TDI/TCI Stops Early at $${taxYear === 2027 ? '92,000' : '89,200'} YTD`,
        detail:
          'Open the Full Year tab above at $110K+ to pinpoint the exact paycheck where 1.30% RI TDI/TCI drops to $0.',
      },
      {
        title: 'Identical Bracket Thresholds for Single & Married Filers',
        detail:
          'Notice that Rhode Island’s $79,900 and $181,650 bracket cutoffs do not double for MFJ (though the $21,800 standard deduction and $10,200 personal exemptions do double).',
      },
      {
        title: 'Zero Providence or Municipal City Wage Tax',
        detail:
          'No city or town in Rhode Island imposes a local payroll income tax on W-2 wages.',
      },
    ],
    benchmarkHeading: `Rhode Island Take-Home Pay (${taxYear} 3.75%–5.99% + RI TDI)`,
    benchmarkCaption:
      'Calibrated to Providence healthcare/finance, Quonset defense shipbuilding, and coastal hospitality compensation.',
    referenceSalaries: [48000, 72000, 100000, 145000, 210000],
    referenceHourlyRates: [18, 24, 32, 46, 65],
    faqHeading: `Rhode Island TDI/TCI, Brackets & MA Commuter Q&A (${taxYear})`,
    faqs: [
      {
        question: 'What is the maximum Rhode Island TDI/TCI paycheck deduction per year?',
        answer: `Rhode Island deducts 1.30% for Temporary Disability & Caregiver Insurance up to $${taxYear === 2027 ? '92,000' : '89,200'} in ${taxYear} wages, capping annual employee deductions at $${taxYear === 2027 ? '1,196.00' : '1,159.60'}.`,
      },
      {
        question: 'Why does RI TDI/TCI stop much earlier in the year than Social Security?',
        answer: `RI TDI/TCI sets its own state wage cap ($${taxYear === 2027 ? '92,000' : '89,200'}), roughly half the federal Social Security ceiling ($${taxYear === 2027 ? '192,300' : '184,500'}). Workers earning over $95K experience a noticeable fall paycheck jump once TDI stops.`,
      },
      {
        question: 'If I live in Providence, RI and commute to Boston, MA, do I pay both RI TDI and MA PFML?',
        answer:
          'No. Mandatory state leave insurance follows employment situs—so a Boston job deducts 0.46% MA PFML (and 5.00% MA income tax) rather than 1.30% RI TDI/TCI, and you claim an income tax credit on Form RI-1040.',
      },
      {
        question: 'Does Rhode Island conform to federal OBBBA overtime or tip deductions?',
        answer:
          'No. Rhode Island starts from Federal AGI (R.I. Gen. Laws § 44-30-12), so Schedule 1-A overtime and voluntary tip deductions reduce federal income tax only and do not lower RI income tax or RI TDI/TCI.',
      },
    ],
    seoTitle: 'Rhode Island Paycheck Calculator 2026–2027 · RI & 1.3% TDI',
    seoDescription:
      'Model 2026–2027 Rhode Island salary and hourly take-home pay: RI 3.75%–5.99% tiers, 1.30% RI TDI/TCI cap, Form RI W-4, and IRS Pub 15-T math.',
    alternateNames: ['Providence Paycheck Calculator', 'Rhode Island TDI/TCI Net Pay Estimator'],
    featureList: [
      'Rhode Island 3.75% / 4.75% / 5.99% progressive schedule',
      '1.30% RI TDI/TCI early-year wage cap tracking',
      'Providence–Boston commuter situs & Form RI W-4 rules',
    ],
  }),

  SC: (taxYear) => ({
    code: 'SC',
    layoutArchetype: 'progressive_bracket_focus',
    heroLead:
      'South Carolina anchors its 0% / 3.00% / 6.00% brackets directly to Federal Taxable Income—delivering rolling OBBBA conformity and zero city wage taxes in Charleston, Columbia, and Greenville.',
    editorialKicker: 'south carolina payroll brief · fti 0%–6.00% tiers & form sc w-4',
    editorialHeading: 'South Carolina’s 6.00% Top Tier, Federal Taxable Income Base & Charlotte Border Math',
    researchLead: `South Carolina’s three-tier personal income tax looks steep at its 6.00% top marginal rate (starting at just $17,830 of taxable income across all filing statuses), yet two structural features keep actual paycheck drag lower than headline rates suggest: South Carolina ties directly to Federal Taxable Income (S.C. Code § 12-6-560, inheriting the full ${taxYear === 2027 ? '$16,600 Single / $33,200 MFJ' : '$16,100 Single / $32,200 MFJ'} federal standard deduction) AND exempts the first $3,560 of taxable income at 0%.`,
    researchBody:
      'Even better for hourly workers across Greenville’s manufacturing belt and Charleston’s tourism corridor, South Carolina’s Federal Taxable Income base means federal Schedule 1-A deductions (No Tax on Overtime and No Tax on Tips) flow directly into South Carolina taxable income unless decoupled by the legislature—saving up to 6.00% state tax on top of federal savings. Neither Charleston, Columbia, nor Greenville levies a city wage tax.',
    withholdingForm: 'Form SC W-4 (South Carolina Employee’s Withholding Allowance Certificate)',
    supplementalBonusNote:
      'South Carolina instructs employers to withhold separately paid bonuses at a 6.00% flat supplemental rate—matching the top marginal tier cleanly.',
    spotlightTitle: 'Up to 6.00% Extra State Savings on OBBBA Overtime & Tips (FTI Base)',
    spotlightBody:
      'Because South Carolina starts from Federal Taxable Income (after Schedule 1-A), an Upstate manufacturing technician claiming $10,000 in federal FLSA overtime relief can potentially save another $600 in South Carolina state income tax at filing.',
    checkpoints: [
      {
        title: 'Identical $17,830 6.00% Threshold for Single & Married Filers',
        detail: `Married couples get double the federal standard deduction (${taxYear === 2027 ? '$33,200' : '$32,200'} in ${taxYear}), but the 3.00% → 6.00% step still happens at $17,830 of joint taxable income.`,
      },
      {
        title: 'Fort Mill / York County Commuters Into Charlotte, NC',
        detail:
          'South Carolina residents working in Charlotte pay NC income tax first and pay South Carolina the incremental spread up to SC’s 6.00% rate (via the SC resident credit).',
      },
      {
        title: 'Zero City Wage Taxes & Zero State Disability Deductions',
        detail:
          'South Carolina prohibits municipal income taxes and imposes no employee SDI or PFML payroll fees.',
      },
    ],
    benchmarkHeading: `South Carolina Net Pay Table (${taxYear} 0% / 3.00% / 6.00%)`,
    benchmarkCaption:
      'Calibrated to Charleston aerospace/tourism, Greenville manufacturing/engineering, and Columbia healthcare wages.',
    referenceSalaries: [42000, 62000, 88000, 125000, 180000],
    referenceHourlyRates: [16, 21, 28, 40, 56],
    faqHeading: `South Carolina 6.00% Bracket, SC W-4 & OBBBA Q&A (${taxYear})`,
    faqs: [
      {
        question: 'When does South Carolina’s 6.00% top marginal tax rate begin?',
        answer:
          'South Carolina taxes Federal Taxable Income at 0% up to $3,560, 3.00% from $3,560 to $17,830, and 6.00% above $17,830 (after subtracting the full federal standard deduction), with zero local city wage taxes.',
      },
      {
        question: 'Do federal OBBBA overtime and voluntary tip deductions lower South Carolina state tax?',
        answer:
          'Because South Carolina anchors its return directly to Federal Taxable Income (S.C. Code § 12-6-560), federal Schedule 1-A deductions flow through to reduce SC taxable income unless specifically decoupled by state law.',
      },
      {
        question: 'How does commuting from Fort Mill, SC to Charlotte, NC work on taxes?',
        answer:
          'There is no SC–NC reciprocity. Your Charlotte employer withholds NC non-resident tax, and you file Form SC1040 claiming a resident credit for tax paid to NC—owing SC only the remaining difference.',
      },
      {
        question: 'How are year-end bonuses withheld in South Carolina?',
        answer:
          'South Carolina DOR sets a flat supplemental withholding rate of 6.00% (aligned with the top marginal rate) when bonuses are issued separately from regular wages.',
      },
    ],
    seoTitle: 'South Carolina Paycheck Calculator 2026–2027 · 0%–6% SC Tax',
    seoDescription:
      'Calculate 2026–2027 South Carolina salary and hourly take-home pay: SC 0%–6.00% tiers, FTI OBBBA conformity, Form SC W-4, and IRS Pub 15-T tables.',
    alternateNames: ['Charleston & Greenville Paycheck Calculator', 'South Carolina SC W-4 Estimator'],
    featureList: [
      'South Carolina 0% / 3.00% / 6.00% Federal Taxable Income tiers',
      'Rolling Federal Taxable Income OBBBA conformity',
      'Fort Mill–Charlotte commuter & 6.00% bonus rules',
    ],
  }),

  SD: (taxYear) => ({
    code: 'SD',
    layoutArchetype: 'zero_tax_focus',
    heroLead:
      'South Dakota levies 0% personal income tax, 0% municipal wage tax, and 0% state disability deductions—giving Sioux Falls and Rapid City workers maximum federal-only take-home pay.',
    editorialKicker: 'south dakota payroll brief · 0% state & local income tax',
    editorialHeading: 'South Dakota Paychecks: Zero State Tax, Rapid Border Advantage & Federal W-4 Precision',
    researchLead:
      'South Dakota has never levied a modern personal income tax and bars municipal wage taxes across Sioux Falls, Rapid City, Aberdeen, and Brookings. With zero mandatory state disability or paid family leave withholdings as well, every dollar deducted from a South Dakota pay stub goes strictly to IRS federal income tax, FICA, or your own retirement and health benefits.',
    researchBody:
      'That zero-tax status creates a major regional paycheck advantage along the Big Sioux River and I-29 corridor: a Sioux Falls finance or healthcare worker keeps roughly $3,000–$6,000 more per year at $100,000 than a counterpart just 20 minutes east in Minnesota or south in Nebraska/Iowa. Remember one border nuance: if you live in South Dakota and physically commute across the border to work in Luverne, MN or Sioux City, IA, those states still withhold non-resident tax on workdays performed inside their borders.',
    withholdingForm: 'None — Federal Form W-4 Only (No South Dakota Income Tax)',
    supplementalBonusNote:
      'South Dakota withholds 0% state tax on bonuses, commissions, and equity vests; only federal 22% flat supplemental withholding (37% >$1M YTD) and FICA apply.',
    spotlightTitle: 'Sioux Falls Regional Advantage & Cross-Border MN/IA Workday Rules',
    spotlightBody:
      'Working and living inside South Dakota means zero state returns to file every April. Just watch hybrid border roles—if your office sits across the line in Iowa (3.80%) or Minnesota (5.35%–9.85%), keep records of days worked from your South Dakota home to avoid unnecessary out-of-state non-resident tax.',
    checkpoints: [
      {
        title: 'Pre-Tax Section 125 Health & HSA = Biggest Take-Home Lever',
        detail:
          'With 0% SD state tax, routing medical premiums and HSA dollars pre-tax through Section 125 saves both federal marginal tax (12%–32%) AND 7.65% FICA.',
      },
      {
        title: 'Dual-Income W-4 Step 2(c) Checkbox Prevents April Surprises',
        detail:
          'Two-earner households in Sioux Falls or Rapid City often under-withhold federal tax if both spouses select Married Filing Jointly without checking Step 2(c).',
      },
      {
        title: 'Zero State Tax on Overtime, Tips & Year-End Bonuses',
        detail:
          'Eligible hourly and tipped workers keep 100% of federal Schedule 1-A OBBBA savings with zero state-level decoupling complexity.',
      },
    ],
    benchmarkHeading: `South Dakota Net Pay Benchmarks (${taxYear} 0% SD State Tax)`,
    benchmarkCaption:
      'Reflects Sioux Falls banking/healthcare, Rapid City tourism/defense, and statewide logistics compensation.',
    referenceSalaries: [40000, 60000, 85000, 120000, 175000],
    referenceHourlyRates: [16, 21, 28, 39, 56],
    faqHeading: `South Dakota Zero-Tax Paycheck Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Does South Dakota withhold any state income, city, or paid leave tax from paychecks?',
        answer:
          'No. South Dakota imposes 0% personal state income tax, 0% local city wage tax, and 0% mandatory employee SDI or PFML payroll deductions.',
      },
      {
        question: 'If I live in Sioux Falls, SD and work across the border in Minnesota or Iowa, do I owe state tax?',
        answer:
          'Yes—strictly for days you physically work inside Minnesota or Iowa, since neither state has a reciprocity agreement with South Dakota. Remote days worked from your South Dakota home remain 0% state tax.',
      },
      {
        question: 'How do 401(k) and HSA contributions affect a South Dakota paycheck?',
        answer: `Traditional 401(k) contributions (up to $${taxYear === 2027 ? '25,500' : '24,500'} in ${taxYear}) lower federal income tax only, whereas Section 125 medical premiums and payroll HSA contributions lower BOTH federal income tax AND 7.65% FICA.`,
      },
      {
        question: 'Why might two South Dakota workers earning the same salary have different federal withholding?',
        answer:
          'Differences stem from Form W-4 elections (filing status, Step 2 multiple-jobs checkbox, Step 3 child credits, Step 4 extra deductions) and pre-tax Section 125/401(k) benefit elections.',
      },
    ],
    seoTitle: 'South Dakota Paycheck Calculator 2026–2027 · 0% SD Net Pay',
    seoDescription:
      'Estimate 2026–2027 South Dakota salary and hourly take-home pay: 0% SD state & city tax, IRS Pub 15-T withholding, FICA caps, and 401(k)/HSA math.',
    alternateNames: ['Sioux Falls Paycheck Calculator', 'South Dakota Net Pay Estimator'],
    featureList: [
      '0% South Dakota state & municipal income tax',
      'Federal Pub 15-T withholding & Section 125 FICA optimization',
      'I-29 Sioux Falls–MN/IA border commuter guidance',
    ],
  }),

  TN: (taxYear) => ({
    code: 'TN',
    layoutArchetype: 'zero_tax_focus',
    heroLead:
      'Tennessee constitutionally bans personal wage income tax—leaving Nashville, Memphis, Knoxville, and Chattanooga paychecks free of state, city, and SDI deductions.',
    editorialKicker: 'tennessee payroll brief · constitutional 0% wage tax & border commuter hub',
    editorialHeading: 'Tennessee Paychecks: 0% Wage Tax Across Nashville, Memphis & Cross-Border Metros',
    researchLead:
      'Under Article II, Section 28 of the Tennessee Constitution (and following the complete repeal of the Hall Income Tax in 2021), Tennessee imposes 0% personal income tax on W-2 wages, salaries, bonuses, and investment income. No Tennessee city or county levies a payroll wage tax, and employees pay $0 toward mandatory state disability or paid family leave insurance.',
    researchBody:
      'Because Tennessee borders eight states—seven of which DO tax personal income (GA, NC, VA, KY, MO, AR, MS, AL)—Tennessee’s border metros (Chattanooga/North Georgia, Memphis/DeSoto County MS, Clarksville/Fort Campbell KY, Bristol TN/VA) generate constant commuter questions. Living on the Tennessee side while working in Tennessee means 0% state tax; however, Tennessee residents who physically drive across the line to work in Georgia, Kentucky, Virginia, or Alabama owe non-resident tax to that work state with no TN credit to offset it.',
    withholdingForm: 'None — Federal Form W-4 Only (Tennessee Constitutional 0% Income Tax)',
    supplementalBonusNote:
      'Tennessee imposes 0% state withholding on bonuses, healthcare sign-on awards, and music/entertainment royalties paid as W-2 wages; only federal 22% flat supplemental rules and FICA apply.',
    spotlightTitle: 'Eight-State Border Alert: Chattanooga–GA, Memphis–MS & Clarksville–KY',
    spotlightBody:
      'A Chattanooga resident working in Ringgold or Dalton, GA owes Georgia’s 4.99% non-resident tax on GA workdays (with no TN credit). Conversely, a North Georgia resident commuting into downtown Chattanooga pays 0% TN tax and owes full Georgia 4.99% resident tax—making voluntary GA withholding essential.',
    checkpoints: [
      {
        title: '0% State Tax Offset by High Local Sales Tax — Budget Net Pay Wisely',
        detail:
          'While Tennessee pay stubs show $0 state and local wage tax, combined TN sales tax runs ~9.25%–9.75%—keep that trade-off in mind when comparing relocation offers.',
      },
      {
        title: 'Full Federal OBBBA Overtime & Tip Savings With Zero State Friction',
        detail:
          'Nashville Broadway hospitality staff and Middle Tennessee auto/manufacturing hourly workers keep 100% of federal Schedule 1-A deductions without state add-backs.',
      },
      {
        title: 'Verify Work-State Situs in Border Metros',
        detail:
          'Chattanooga, Clarksville, and Bristol workers who split shifts across state lines should verify payroll tracks exact work-state days.',
      },
    ],
    benchmarkHeading: `Tennessee Salary & Hourly Net Pay (${taxYear} 0% TN State Tax)`,
    benchmarkCaption:
      'Calibrated to Nashville healthcare/tech/hospitality, Memphis logistics, and Knoxville/Chattanooga manufacturing pay.',
    referenceSalaries: [42000, 65000, 92000, 135000, 195000],
    referenceHourlyRates: [16, 21, 28, 41, 60],
    faqHeading: `Tennessee Zero-Tax & Border Commuter Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Does Tennessee levy any state income tax, city wage tax, or SDI payroll tax?',
        answer:
          'No. The Tennessee Constitution prohibits personal income tax on wages, no city or county levies a payroll wage tax, and Tennessee has no mandatory employee disability or paid leave payroll deduction.',
      },
      {
        question: 'If I live in Chattanooga, TN and commute to North Georgia, do I pay Georgia income tax?',
        answer:
          'Yes. Georgia taxes non-residents on wages physically earned inside Georgia at 4.99%. Because Tennessee levies 0% income tax, there is no TN resident credit to offset the Georgia non-resident tax.',
      },
      {
        question: 'How does the federal No Tax on Tips or Overtime deduction affect Tennessee workers?',
        answer:
          'Nashville hospitality workers and Tennessee hourly staff claim full federal Schedule 1-A deductions (up to $25K tips / $12.5K Single overtime, subject to MAGI phase-out), leaving only 7.65% FICA on qualified amounts since TN state tax is already 0%.',
      },
      {
        question: 'How much more take-home pay does Nashville deliver compared to Atlanta at $100,000?',
        answer:
          'At $100,000 Single, living and working in Nashville saves roughly $4,240/year in Georgia H.B. 463 4.99% flat state tax compared to Atlanta—about $163 extra per biweekly paycheck.',
      },
    ],
    seoTitle: 'Tennessee Paycheck Calculator 2026–2027 · 0% TN & Nashville',
    seoDescription:
      'Check 2026–2027 Tennessee salary and hourly take-home pay: 0% TN state & city wage tax, IRS Pub 15-T tables, FICA caps, and Nashville/border tax math.',
    alternateNames: ['Nashville Paycheck Calculator', 'Memphis & Knoxville Net Pay Estimator'],
    featureList: [
      '0% Tennessee constitutional state & local wage tax',
      'Federal Pub 15-T withholding & Nashville hospitality tip math',
      'TN–GA / TN–MS / TN–KY border commuter tax alerts',
    ],
  }),

  TX: (taxYear) => ({
    code: 'TX',
    layoutArchetype: 'zero_tax_focus',
    heroLead:
      'Texas constitutionally prohibits personal income tax—so Austin, Dallas–Fort Worth, Houston, and San Antonio paychecks hinge entirely on federal Pub 15-T accuracy, FICA caps, and pre-tax benefits.',
    editorialKicker: 'texas payroll brief · art. viii § 24-a 0% income tax & federal levers',
    editorialHeading: 'Working in Texas Without State Income Tax: Where Federal Withholding Still Bites',
    researchLead:
      'Texas voters enshrined Article VIII, Section 24-a into the Texas Constitution to ban any personal state income tax, and Texas prohibits city or county wage taxes as well as employee-paid SDI or PFML payroll fees. That makes Austin, Dallas–Fort Worth, Houston, and San Antonio among the strongest net-pay hubs in America—saving a $150,000 Single tech or energy engineer over $11,500/year compared to California or New York City.',
    researchBody:
      'Yet Texas workers still get surprised at tax time for three purely federal reasons: (1) dual-income married couples who forget W-4 Step 2(c) under-withhold thousands across the 22%–24% brackets; (2) oilfield, medical, and manufacturing workers with heavy 1.5× overtime see temporary IRS Pub 15-T annualization spikes on big checks; and (3) high earners crossing $200,000 YTD trigger the +0.9% Additional Medicare Tax right around the same time 6.2% Social Security drops off.',
    withholdingForm: 'None — Federal Form W-4 Only (Texas Constitutional 0% Income Tax)',
    supplementalBonusNote:
      'Texas withholds 0% state tax on bonuses, RSU vests, and energy/sales commissions; employers apply federal 22% flat supplemental withholding (37% above $1M YTD) plus FICA.',
    spotlightTitle: 'The $184.5K–$200K FICA Crossover & High-Property-Tax Relocation Math',
    spotlightBody: `In ${taxYear}, Texas earners hit a huge paycheck boost once YTD wages cross $${taxYear === 2027 ? '192,300' : '184,500'} (6.2% Social Security stops immediately!), partially offset by +0.9% Additional Medicare above $200,000. Remember when comparing CA/NY offers: Texas collects $0 on your pay stub, but local homestead property taxes (~1.7%–2.4%) fund schools and counties instead.`,
    checkpoints: [
      {
        title: 'Dual-Income W-4 Step 2(c) Trap in DFW, Austin & Houston',
        detail:
          'When both spouses work and select "Married Filing Jointly" without checking Step 2(c), payroll doubles the standard deduction twice—causing $3,000–$6,000 April balances due.',
      },
      {
        title: '22% Bonus Withholding vs. 24% / 32% / 35% Federal Bracket',
        detail:
          'For Austin tech and Houston energy earners with $200K+ total comp, federal 22% flat bonus/RSU withholding under-withholds by 10%–13%—use our Bonus Tax Calculator to measure the April gap.',
      },
      {
        title: 'Pre-Tax Section 125 Health + HSA Beats 401(k) on FICA Savings',
        detail:
          'Section 125 medical premiums and payroll HSA contributions bypass BOTH federal income tax and 7.65% FICA, whereas traditional 401(k) deferrals still pay FICA.',
      },
    ],
    benchmarkHeading: `Texas Take-Home Pay Benchmarks (${taxYear} 0% TX Income Tax)`,
    benchmarkCaption:
      'Calibrated to Austin tech, Houston energy/medical, Dallas–Fort Worth corporate, and San Antonio defense pay scales.',
    referenceSalaries: [48000, 75000, 105000, 150000, 225000],
    referenceHourlyRates: [17, 23, 32, 46, 68],
    faqHeading: `Texas Zero-Tax Paycheck & Federal Withholding Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Does Texas levy any state income tax, local city wage tax, or SDI payroll tax?',
        answer:
          'No. Article VIII § 24-a of the Texas Constitution bans personal state income tax, and Texas levies zero municipal wage taxes and zero mandatory employee disability or paid leave payroll deductions.',
      },
      {
        question: 'When does Social Security stop and Additional Medicare start on a high-earning Texas paycheck?',
        answer: `In ${taxYear}, 6.2% Social Security stops automatically once your current-employer YTD wages reach $${taxYear === 2027 ? '192,300' : '184,500'} (saving up to $620 per $10K thereafter), while the +0.9% Additional Medicare withholding begins above $200,000 YTD.`,
      },
      {
        question: 'Why do Austin tech RSUs and Houston energy bonuses often leave a federal tax bill in April?',
        answer:
          'Employers typically withhold supplemental bonuses and vested RSUs at a flat 22% federal rate (up to $1M YTD). If your combined income places you in the 24%, 32%, or 35% federal bracket, that 2%–13% spread is reconciled when you file Form 1040.',
      },
      {
        question: 'How does the federal OBBBA overtime deduction benefit Texas hourly workers?',
        answer:
          'Because Texas has 0% state income tax, eligible FLSA non-exempt hourly workers in Texas capture the full federal Schedule 1-A overtime premium deduction (up to $12,500 Single / $25,000 MFJ, subject to MAGI phase-out) with zero state decoupling friction.',
      },
    ],
    seoTitle: 'Texas Paycheck Calculator 2026–2027 · 0% TX Salary & Hourly',
    seoDescription:
      'Audit 2026–2027 Texas salary and hourly take-home pay: 0% TX income tax, IRS Pub 15-T federal brackets, FICA caps, 401(k)/HSA math, and bonus gaps.',
    alternateNames: ['Austin & Dallas Paycheck Calculator', 'Houston TX Net Pay Estimator'],
    featureList: [
      '0% TX constitutional state & municipal income tax',
      'IRS Pub 15-T federal withholding & $184.5K/$192.3K FICA cap',
      'Dual-income W-4 Step 2 & 22% RSU/bonus gap diagnostics',
    ],
  }),

  UT: (taxYear) => ({
    code: 'UT',
    layoutArchetype: 'rate_reform_focus',
    heroLead:
      'Utah S.B. 60 lowered the flat income tax to 4.45% (offset by the 6% Utah Taxpayer Tax Credit) with zero municipal wage taxes across Salt Lake City and Silicon Slopes.',
    editorialKicker: 'utah payroll brief · s.b. 60 4.45% flat rate & 6% taxpayer tax credit',
    editorialHeading: 'How Utah’s 4.45% Flat Rate & Phased Taxpayer Tax Credit Shape Silicon Slopes Paychecks',
    researchLead:
      'Rather than giving taxpayers a traditional state standard deduction upfront, Utah taxes Federal Adjusted Gross Income at a flat 4.45% (cut from 4.50% under S.B. 60, retroactive to Jan 1, 2026 and continuing in 2027) and then subtracts the Utah Taxpayer Tax Credit, worth 6.00% of your federal standard deduction plus dependent credits, subject to a 1.3% phase-out above statutory AGI thresholds.',
    researchBody:
      'Notice the subtle mathematical effect of that credit structure: for a Single worker earning $60,000 in Salt Lake City or Lehi, the 6% credit offsets roughly $966–$996 of tax, pushing effective Utah state tax down to ~2.8%—well below the 4.45% headline rate. Neither Salt Lake City, Provo, Ogden, nor Park City levies local city wage taxes, and Utah relies directly on your federal Form W-4 with no separate state withholding form.',
    withholdingForm: 'Federal Form W-4 (Utah Uses Federal Form W-4 Directly)',
    supplementalBonusNote:
      'Utah does not mandate a separate higher bonus rate; employers typically withhold bonuses at 4.45% flat under Publication 14 or aggregate with regular wages.',
    spotlightTitle: 'Credit Math vs. Deduction Math — Why Middle Earners Pay ~2.8% Effective',
    spotlightBody: `In ${taxYear}, 6% of the federal standard deduction yields a baseline Utah credit of ~$${taxYear === 2027 ? '996' : '966'} Single / ~$${taxYear === 2027 ? '1,992' : '1,932'} MFJ before dependent additions—worth 35% more per dollar than a standard deduction at 4.45% would be. Above phase-out thresholds, the credit tapers off gradually.`,
    checkpoints: [
      {
        title: 'Utah Taxpayer Tax Credit Phase-Out for High Earners',
        detail:
          'High-income Silicon Slopes earners see the 6% Taxpayer Tax Credit phase down at 1.3 cents per dollar above statutory AGI cutoffs, converging effective Utah tax toward 4.45%.',
      },
      {
        title: 'No Separate Utah State W-4 Form',
        detail:
          'Utah payroll tables pull directly from your federal Form W-4 filing status and Step 2–4 entries—keep federal W-4 accurate to keep Utah withholding accurate.',
      },
      {
        title: 'OBBBA Overtime & Tips Apply Federally Only in Utah',
        detail:
          'Because Utah starts from Federal AGI (Utah Code § 59-10-103), federal Schedule 1-A overtime and voluntary tip deductions lower federal tax without reducing Utah 4.45% taxable wages.',
      },
    ],
    benchmarkHeading: `Utah & Silicon Slopes Net Pay (${taxYear} 4.45% + UT Credit)`,
    benchmarkCaption:
      'Reflects Salt Lake City finance/healthcare, Lehi Silicon Slopes SaaS, and Ogden aerospace/defense wages.',
    referenceSalaries: [48000, 72000, 102000, 145000, 210000],
    referenceHourlyRates: [17, 23, 31, 44, 64],
    faqHeading: `Utah 4.45% Flat Rate & Taxpayer Credit Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Why does Utah have a $0 standard deduction yet a lower effective rate than 4.45%?',
        answer: `Utah calculates 4.45% (under S.B. 60) on Federal AGI and then subtracts the Utah Taxpayer Tax Credit equal to 6% of the federal standard deduction (~$${taxYear === 2027 ? '996' : '966'} Single / ~$${taxYear === 2027 ? '1,992' : '1,932'} MFJ in ${taxYear}, subject to AGI phase-out), lowering effective rates substantially for middle earners.`,
      },
      {
        question: 'Do Salt Lake City, Provo, or Lehi charge any local municipal paycheck tax?',
        answer:
          'No. Utah has zero local city or county personal income taxes and zero mandatory employee SDI or paid family leave payroll deductions.',
      },
      {
        question: 'Do I need to submit a separate Utah withholding form to my employer?',
        answer:
          'No. Utah does not issue a separate state W-4—employers compute Utah withholding directly from your federal Form W-4.',
      },
      {
        question: 'Does Utah conform to federal OBBBA overtime and tip deductions?',
        answer:
          'No. Utah starts from Federal AGI (Utah Code § 59-10-103), so Schedule 1-A overtime and voluntary tip deductions reduce federal Form 1040 tax only.',
      },
    ],
    seoTitle: 'Utah Paycheck Calculator 2026–2027 · 4.45% Flat UT & Credit',
    seoDescription:
      'Estimate 2026–2027 Utah salary and hourly take-home pay: UT 4.45% S.B. 60 flat rate, 6% Taxpayer Credit, zero city wage tax, and IRS Pub 15-T.',
    alternateNames: ['Salt Lake City Paycheck Calculator', 'Silicon Slopes UT Net Pay Estimator'],
    featureList: [
      'Utah S.B. 60 4.45% flat tax & 6% Taxpayer Tax Credit formula',
      'Zero Salt Lake City / Provo municipal wage taxes',
      'Federal W-4 sync & OBBBA AGI non-conformity notes',
    ],
  }),

  VT: (taxYear) => ({
    code: 'VT',
    layoutArchetype: 'progressive_bracket_focus',
    heroLead:
      'Vermont pairs four progressive brackets (3.35%–8.75%) with a $7,400/$14,800 standard deduction and $5,100 personal exemption—plus zero local city wage taxes.',
    editorialKicker: 'vermont payroll brief · 3.35%–8.75% tiers & form w-4vt',
    editorialHeading: 'Vermont Paychecks: Steep Jump From 3.35% to 6.60%, Form W-4VT & NH Border Dynamics',
    researchLead:
      'Vermont starts gently—taxing the first $47,900 Single ($79,950 MFJ) of taxable income at just 3.35% after a $7,400/$14,800 standard deduction and $5,100 personal exemption per person. Cross that $47,900 threshold, however, and Vermont jumps a dramatic 3.25 percentage points straight to 6.60% (then 7.60% over $116,000 and 8.75% over $242,000).',
    researchBody:
      'Two Vermont payroll details stand out for Burlington and Upper Valley workers: first, Vermont’s Child Care Contribution payroll tax (0.44% total) allows employers to deduct up to 25%—just 0.11%—from employees, though most employers absorb the entire 0.44% themselves; second, along the Connecticut River (White River Junction / Hanover–Lebanon, NH), Vermont residents working across the bridge in 0%-tax New Hampshire owe full Vermont resident tax, so setting up voluntary VT withholding on Form W-4VT avoids a painful April bill.',
    withholdingForm: 'Form W-4VT (Vermont Employee’s Withholding Allowance Certificate)',
    supplementalBonusNote:
      'Vermont sets a 6.00% flat supplemental withholding rate (30% of federal 22% withholding in legacy rules; 6.00% practical benchmark) on separately paid bonuses.',
    spotlightTitle: 'The $47,900 Bracket Cliff (3.35% → 6.60%) & Upper Valley NH Commuters',
    spotlightBody:
      'Because Vermont jumps straight from 3.35% to 6.60% at $47,900 Single taxable income (~$60,400 gross), pre-tax 401(k) and HSA contributions around the $60K–$90K range deliver a double win—pulling wages back down from 6.60% to 3.35% in Vermont!',
    checkpoints: [
      {
        title: 'Pre-Tax 401(k) Saves 6.60% Above ~$60K Gross',
        detail:
          'Lowering Vermont taxable income below $47,900 Single ($79,950 MFJ) cuts your marginal Vermont rate nearly in half—from 6.60% down to 3.35%.',
      },
      {
        title: 'Tiny 0.11% Optional Employee Share of VT Child Care Contribution',
        detail:
          'Employers may deduct up to 0.11% (one-quarter of the 0.44% VT Child Care Contribution) from wages, though many Vermont employers pay the full 0.44% themselves.',
      },
      {
        title: 'Upper Valley Commuters Working in Lebanon/Hanover, NH',
        detail:
          'New Hampshire employers do not always withhold Vermont tax automatically for Vermont-resident commuters—confirm VT withholding or send quarterly estimates.',
      },
    ],
    benchmarkHeading: `Vermont Salary & Hourly Take-Home Pay (${taxYear} 3.35%–8.75%)`,
    benchmarkCaption:
      'Calibrated to Burlington healthcare/tech, Montpelier public-sector, and Upper Valley academic wages.',
    referenceSalaries: [45000, 68000, 95000, 140000, 210000],
    referenceHourlyRates: [18, 24, 32, 45, 65],
    faqHeading: `Vermont Brackets, Form W-4VT & NH Border Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Where does Vermont’s big jump from 3.35% to 6.60% take effect?',
        answer:
          'After Vermont’s $7,400 Single ($14,800 MFJ) standard deduction and $5,100 per-person exemption, the 3.35% bracket covers up to $47,900 Single ($79,950 MFJ)—jumping to 6.60% above that threshold, 7.60% over $116K, and 8.75% over $242K.',
      },
      {
        question: 'Does Burlington or Montpelier levy a local municipal wage tax?',
        answer:
          'No. Vermont imposes zero municipal city income taxes on W-2 paychecks.',
      },
      {
        question: 'If I live in Vermont and work across the river in Lebanon or Hanover, NH, do I owe VT tax?',
        answer:
          'Yes. Vermont taxes residents on 100% of wages regardless of work location. Because New Hampshire has 0% income tax, request voluntary Vermont withholding from your NH employer or make quarterly payments.',
      },
      {
        question: 'Does Vermont conform to federal OBBBA overtime and voluntary tip deductions?',
        answer:
          'No. Vermont starts from Federal AGI (32 V.S.A. § 5811), so Schedule 1-A overtime and voluntary tip deductions reduce federal income tax only and do not lower Vermont taxable income.',
      },
    ],
    seoTitle: 'Vermont Paycheck Calculator 2026–2027 · 3.35%–8.75% VT Tax',
    seoDescription:
      'Audit 2026–2027 Vermont salary and hourly take-home pay: VT 3.35%–8.75% brackets, $7.4K deduction, Form W-4VT, NH border rules, and IRS Pub 15-T.',
    alternateNames: ['Burlington VT Paycheck Calculator', 'Vermont W-4VT Net Pay Estimator'],
    featureList: [
      'Vermont 3.35% / 6.60% / 7.60% / 8.75% progressive tiers',
      '$7,400/$14,800 standard deduction + $5,100 personal exemptions',
      'Upper Valley VT–NH border commuter & W-4VT notes',
    ],
  }),

  VA: (taxYear) => ({
    code: 'VA',
    layoutArchetype: 'reciprocity_corridor',
    heroLead:
      'Virginia’s 4 brackets (2%–5.75%) top out at $17,000 taxable income with zero local city wage taxes—and Form VA-4 anchors 5-state reciprocity across DC, MD, PA, WV, and KY.',
    editorialKicker: 'virginia payroll brief · 2%–5.75% brackets & 5-state dmv reciprocity',
    editorialHeading: 'Virginia Paychecks: Why NoVA Beats Maryland & DC on Local Tax + Form VA-4 Reciprocity',
    researchLead:
      'Virginia’s four-tier schedule (2%, 3%, 5%, and 5.75% above $17,000 taxable income) has not changed its bracket dollar thresholds since 1990—meaning virtually every full-time worker in Northern Virginia, Richmond, and Hampton Roads hits the 5.75% top marginal tier quickly, softened by the filing-status standard deduction and $930 per-person exemption.',
    researchBody:
      'What makes Virginia a standout take-home winner in the DMV region is what is MISSING from a Virginia pay stub: ZERO county or city income taxes (saving ~3.20% compared to Montgomery County, MD) and ZERO mandatory employee paid-leave or SDI deductions. Better yet, Virginia’s five-state reciprocity pact with DC, Maryland, Pennsylvania, West Virginia, and Kentucky means Arlington or Alexandria residents commuting into DC (Form D-4A) or Bethesda, MD (Form MW507) pay Virginia 5.75% tax ONLY—never DC’s 8.50%–10.75% or Maryland’s 8.95% combined state+county rate.',
    withholdingForm: 'Form VA-4 (Virginia Personal Exemption & Reciprocity Worksheet)',
    supplementalBonusNote:
      'Virginia requires employers to withhold separate supplemental bonuses and commissions at a flat 5.75% rate—matching the top marginal tier cleanly.',
    spotlightTitle: 'DMV Take-Home Comparison: Why Arlington Beats Bethesda & DC by $3,000+/yr',
    spotlightBody:
      'At $140,000 Single, living in Arlington or Tysons, VA (5.75% top, 0% local) saves roughly $3,300/year vs. Montgomery County, MD (up to 8.95% combined) and ~$2,800/year vs. living inside Washington, D.C.—even if all three workers sit at the exact same K Street office!',
    checkpoints: [
      {
        title: 'File Form D-4A (DC) or MW507 (MD) If Commuting Out of Virginia',
        detail:
          'Northern Virginia residents working in Washington, D.C. or Maryland should file reciprocity forms immediately so employers withhold Virginia 5.75% only.',
      },
      {
        title: '5.75% Flat Bonus Withholding Matches Top Virginia Rate',
        detail:
          'Because Virginia’s top rate starts at $17,000 taxable income, separate bonuses withheld at 5.75% almost never produce a large state refund or balance due.',
      },
      {
        title: 'Fixed-Date Conformity Excludes OBBBA Overtime & Tips',
        detail:
          'Under Va. Code § 58.1-301, federal Schedule 1-A overtime and voluntary tip deductions reduce IRS liability only and do not lower Virginia taxable wages.',
      },
    ],
    benchmarkHeading: `Virginia & NoVA Take-Home Pay (${taxYear} 2%–5.75% Brackets)`,
    benchmarkCaption:
      'Calibrated to Northern Virginia defense/cloud-tech, Richmond finance, and Hampton Roads maritime/military-contractor pay.',
    referenceSalaries: [52000, 82000, 120000, 175000, 250000],
    referenceHourlyRates: [18, 25, 35, 50, 72],
    faqHeading: `Virginia Form VA-4, 5.75% Rate & DMV Reciprocity Q&A (${taxYear})`,
    faqs: [
      {
        question: 'How do Virginia’s 2%–5.75% brackets affect a full-time paycheck?',
        answer:
          'After Virginia’s standard deduction ($9,200 single or $18,400 joint for 2027) and $930 personal exemption, Virginia taxes taxable income at 2% ($0–$3K), 3% ($3K–$5K), 5% ($5K–$17K), and 5.75% above $17,000—putting most full-time effective VA rates between 4.5% and 5.4%.',
      },
      {
        question: 'Do Arlington, Fairfax, Richmond, or Virginia Beach charge a local city wage tax?',
        answer:
          'No. Virginia levies zero county or municipal personal income taxes on W-2 paychecks, and has zero mandatory employee SDI or paid family leave payroll deductions.',
      },
      {
        question: 'Which states have commuter income tax reciprocity with Virginia?',
        answer:
          'Virginia maintains active reciprocity agreements with DC, Maryland, Pennsylvania, West Virginia, and Kentucky. Commuters from those five jurisdictions working in Virginia file Form VA-4 to pay income tax strictly to their home state.',
      },
      {
        question: 'How does Virginia withhold state tax on bonuses and government-contractor awards?',
        answer:
          'Virginia Tax requires a flat 5.75% supplemental withholding rate on bonuses paid separately from regular payroll, keeping state bonus withholding closely aligned with year-end Form 760 liability.',
      },
    ],
    seoTitle: 'Virginia Paycheck Calculator 2026–2027 · 2%–5.75% VA & NoVA',
    seoDescription:
      'Estimate 2026–2027 Virginia salary and hourly take-home pay: VA 2%–5.75% brackets, filing-status deductions, DC/MD reciprocity (VA-4), and IRS Pub 15-T.',
    alternateNames: ['Northern Virginia Paycheck Calculator', 'Richmond VA Net Pay Estimator'],
    featureList: [
      'Virginia 4-tier brackets (2%–5.75%) + filing-status deductions',
      '5-state DMV reciprocity (DC, MD, PA, WV, KY via Form VA-4)',
      'Zero county/city wage tax & 5.75% flat bonus alignment',
    ],
  }),

  WA: (taxYear) => ({
    code: 'WA',
    layoutArchetype: 'mandatory_leave_focus',
    heroLead: `Washington has 0% state income tax—but Seattle and statewide W-2 stubs deduct uncapped 0.58% WA Cares AND employee WA PFML (${taxYear === 2027 ? '1.20%' : '1.13%'} total rate × ${taxYear === 2027 ? '70.70%' : '71.43%'} employee share).`,
    editorialKicker: 'washington payroll brief · 0% income tax, wa cares & wa pfml',
    editorialHeading: 'Washington’s Hidden Payroll Lines: 0% Income Tax vs. WA Cares & WA PFML',
    researchLead: `Washington levies 0% personal income tax on W-2 wages and zero city wage taxes in Seattle, Bellevue, Tacoma, or Spokane—giving Pacific Northwest tech, aerospace, and healthcare workers a huge advantage over California and Oregon. However, two mandatory state payroll insurance lines appear on nearly every Washington pay stub: WA Cares Long-Term Care (0.58% employee-only with NO wage cap) and WA Paid Family & Medical Leave (WA PFML).`,
    researchBody: `Under Washington ESD’s statutory formula, employees pay a share of the total WA PFML rate—meaning ${taxYear === 2027 ? '0.8484% employee share (70.70% of 1.20%)' : '0.807% employee share (71.43% of 1.13%)'} capped at the Social Security wage ceiling ($${taxYear === 2027 ? '192,300' : '184,500'}). For Bellevue and Seattle tech employees receiving heavy RSU vests, notice the sharp contrast: WA PFML stops alongside Social Security at $${taxYear === 2027 ? '192,300' : '184,500'}, whereas 0.58% WA Cares continues on 100% of wages and RSU vests with zero ceiling (unless you hold an approved ESD exemption letter).`,
    withholdingForm: 'None for Income Tax — Federal Form W-4 Only (Submit ESD Letter If Exempt From WA Cares)',
    supplementalBonusNote:
      'Washington withholds 0% state income tax on bonuses and RSU vests, BUT deducts 0.58% uncapped WA Cares (unless exempt) and WA PFML (until YTD wages pass the SSA cap) on all supplemental pay.',
    spotlightTitle: `WA PFML (${taxYear === 2027 ? '1.20%' : '1.13%'} Total, SSA-Capped) vs. Uncapped 0.58% WA Cares`,
    spotlightBody: `At $250,000 in Seattle, WA PFML caps at ~$${taxYear === 2027 ? '1,631' : '1,489'}/yr, while uncapped WA Cares deducts $1,450/yr—totaling ~$${taxYear === 2027 ? '3,081' : '2,939'} in mandatory WA payroll assessments (still ~$19,000–$23,000 less than Oregon or California!).`,
    checkpoints: [
      {
        title: 'WA Cares (0.58%) Has NO Wage Ceiling on RSUs & Bonuses',
        detail:
          'Unlike WA PFML and Social Security, WA Cares applies to every single dollar of W-2 wages, commissions, and vested stock awards unless you provided payroll an approved ESD exemption letter.',
      },
      {
        title: 'Small Employer (<50 Staff) WA PFML Rule',
        detail:
          'Washington businesses with fewer than 50 employees are exempt from paying the employer share of WA PFML, but employees still pay their statutory share.',
      },
      {
        title: 'WA Capital Gains Tax Does NOT Touch W-2 Paychecks',
        detail:
          'Washington’s 7%–9.9% long-term capital gains excise tax applies strictly to high-dollar capital asset sales above the annual deduction—never to W-2 wages or RSU ordinary income at vest.',
      },
    ],
    benchmarkHeading: `Washington & Seattle Take-Home Pay (${taxYear} 0% Tax + PFML/Cares)`,
    benchmarkCaption:
      'Spans Seattle/Bellevue cloud tech, Everett aerospace, and Spokane healthcare compensation (including WA PFML & WA Cares).',
    referenceSalaries: [60000, 95000, 140000, 200000, 285000],
    referenceHourlyRates: [21, 28, 38, 55, 78],
    faqHeading: `Washington WA PFML, WA Cares & Seattle RSU Q&A (${taxYear})`,
    faqs: [
      {
        question: 'How much do WA PFML and WA Cares deduct from a 2026–2027 Washington paycheck?',
        answer: `WA Cares deducts 0.58% on 100% of uncapped WA wages (unless exempt). WA PFML deducts ${taxYear === 2027 ? '70.70%' : '71.43%'} of the ${taxYear} total rate (${taxYear === 2027 ? '1.20% total → 0.8484% employee share' : '1.13% total → 0.807% employee share'}) capped at the $${taxYear === 2027 ? '192,300' : '184,500'} Social Security ceiling.`,
      },
      {
        question: 'Does WA Cares (0.58%) stop when Social Security stops?',
        answer:
          'No. Social Security (6.2%) and WA PFML both stop at the annual SSA wage base, but WA Cares (0.58%) has no wage cap and continues through year-end on all salary, bonuses, and vested RSUs.',
      },
      {
        question: 'Do Seattle or Bellevue charge a city wage tax on employee paychecks?',
        answer:
          'No. Seattle’s JumpStart payroll tax is legally an employer-only tax on large companies—employees pay $0 city income tax on W-2 paychecks.',
      },
      {
        question: 'Are Washington workers eligible for exemptions from WA Cares?',
        answer:
          'Certain groups—including non-immigrant visa holders, out-of-state commuters living in Oregon or Idaho while working in WA, military spouses, and veterans with 70%+ disability—can apply through WA ESD for a WA Cares exemption letter to give payroll.',
      },
    ],
    seoTitle: 'Washington Paycheck Calculator 2026–2027 · WA PFML & Cares',
    seoDescription:
      'Audit 2026–2027 Washington salary and hourly take-home pay: 0% WA income tax, uncapped 0.58% WA Cares, WA PFML employee share, RSUs, and IRS Pub 15-T.',
    alternateNames: ['Seattle & Bellevue Paycheck Calculator', 'WA PFML & WA Cares Estimator'],
    featureList: [
      '0% WA personal state & Seattle municipal income tax',
      'Uncapped 0.58% WA Cares + 2026/2027 WA PFML cap',
      'Tech RSU vesting & WA Cares exemption letter rules',
    ],
  }),

  WV: (taxYear) => ({
    code: 'WV',
    layoutArchetype: 'reciprocity_corridor',
    heroLead:
      'West Virginia cut its 5 progressive brackets down to 2.22%–4.82%—and maintains full reciprocity with ALL FIVE border states (PA, VA, MD, OH, KY) via Form WV/IT-104.',
    editorialKicker: 'west virginia payroll brief · 2.22%–4.82% cuts & 5-state reciprocity ring',
    editorialHeading: 'West Virginia’s Lowered 4.82% Top Bracket & Complete Five-Neighbor Reciprocity Ring',
    researchLead:
      'Following successive statutory income tax cuts, West Virginia trimmed its five progressive brackets down to 2.22%–4.82% (topping out at 4.82% above $60,000 taxable income, with a $2,000 per-person exemption and zero municipal percentage income taxes).',
    researchBody:
      'Even more distinctive for Eastern Panhandle (Martinsburg, Charles Town), Northern Panhandle (Wheeling, Weirton), and Huntington/Parkersburg commuters: West Virginia is the ONLY state in America that has active income tax reciprocity with 100% of its bordering states—Kentucky, Maryland, Ohio, Pennsylvania, and Virginia! That means whether you commute from Charles Town into Northern Virginia or from Wheeling into Ohio, filing the work-state reciprocity certificate ensures you pay income tax strictly to your home state.',
    withholdingForm: 'Form WV/IT-104 (West Virginia Exemption & 5-State Reciprocity Certificate)',
    supplementalBonusNote:
      'West Virginia uses a tiered supplemental bonus table scaling from 2.22% up to 4.82% depending on annual wage level (aligning closely with the top marginal rate).',
    spotlightTitle: '100% Border Reciprocity (KY, MD, OH, PA, VA) & Tiny $2–$5 Weekly City User Fees',
    spotlightBody:
      'Zero dual-state income tax headaches across all five West Virginia borders! Just note one minor local quirk: cities like Charleston, Huntington, and Morgantown collect a flat municipal user fee ($2–$5/week) rather than a percentage wage tax—never an income percentage.',
    checkpoints: [
      {
        title: 'File Work-State Reciprocity Forms Immediately on Every Border',
        detail:
          'WV residents working in VA (VA-4), MD (MW507), PA (REV-419), OH (IT-4NR), or KY (42A809) skip out-of-state withholding completely—just remember Ohio municipal city taxes still apply if working inside an Ohio city.',
      },
      {
        title: 'No West Virginia Standard Deduction — Only $2,000 Exemptions',
        detail:
          'Because WV uses personal exemptions ($2,000 each) instead of a standard deduction, claiming your full family exemption count on Form WV/IT-104 directly trims per-check withholding.',
      },
      {
        title: 'Eastern Panhandle MARC Train Commuters Into DC/MD',
        detail:
          'Martinsburg and Harpers Ferry commuters riding into Washington, D.C. (Form D-4A) or Maryland (Form MW507) pay West Virginia’s lower 2.22%–4.82% brackets exclusively.',
      },
    ],
    benchmarkHeading: `West Virginia Salary & Hourly Net Pay (${taxYear} 2.22%–4.82%)`,
    benchmarkCaption:
      'Reflects Charleston healthcare/energy, Morgantown university/medical, and Eastern Panhandle commuter wages.',
    referenceSalaries: [36000, 52000, 74000, 105000, 148000],
    referenceHourlyRates: [15, 19, 25, 35, 50],
    faqHeading: `West Virginia 4.82% Brackets & 5-State Reciprocity Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Which border states have commuter income tax reciprocity with West Virginia?',
        answer:
          'All five bordering states—Kentucky, Maryland, Ohio, Pennsylvania, and Virginia—have active reciprocity agreements with West Virginia (Form WV/IT-104). Commuters across any WV border pay state income tax solely to their residence state.',
      },
      {
        question: 'What is West Virginia’s top paycheck tax bracket in 2026 and 2027?',
        answer:
          'West Virginia’s reduced 5-bracket schedule runs from 2.22% up to a top rate of 4.82% on taxable income above $60,000 (after $2,000 per-person exemptions).',
      },
      {
        question: 'Why does a Charleston or Morgantown pay stub show a small $2–$5 weekly city fee?',
        answer:
          'Several West Virginia cities charge a flat weekly Municipal User Fee (typically $2–$5/week) for people working inside city limits—not a percentage local income tax.',
      },
      {
        question: 'Does West Virginia conform to federal OBBBA overtime or tip deductions?',
        answer:
          'No. West Virginia starts from Federal AGI (W. Va. Code § 11-21-12), so Schedule 1-A overtime and voluntary tip deductions reduce federal income tax only and do not alter WV taxable wages.',
      },
    ],
    seoTitle: 'West Virginia Paycheck Calculator 2026–2027 · 2.22%–4.82% WV',
    seoDescription:
      'Estimate 2026–2027 West Virginia salary and hourly take-home pay: reduced 2.22%–4.82% WV brackets, 5-state reciprocity (WV/IT-104), and IRS Pub 15-T.',
    alternateNames: ['Charleston & Morgantown Paycheck Calculator', 'WV 5-State Reciprocity Estimator'],
    featureList: [
      'West Virginia reduced 5-tier brackets (2.22%–4.82%)',
      'Complete 5-border reciprocity (PA, VA, MD, OH, KY)',
      'Form WV/IT-104 $2,000 exemption & flat city fee notes',
    ],
  }),

  WI: (taxYear) => ({
    code: 'WI',
    layoutArchetype: 'reciprocity_corridor',
    heroLead:
      'Wisconsin levies 4 brackets (3.50%–7.65%) with a sliding standard deduction, zero Milwaukee city wage tax, and 4-state reciprocity with IL, IN, KY, and MI (note: NOT Minnesota).',
    editorialKicker: 'wisconsin payroll brief · sliding standard deduction & il/mi/in/ky reciprocity',
    editorialHeading: 'Wisconsin Pay Stubs: Wide 5.30% Middle Bracket, Sliding Deduction & Illinois Reciprocity',
    researchLead:
      'Wisconsin’s paycheck math is anchored by a very wide 5.30% third bracket—covering Single taxable income all the way from $29,370 to $323,290 ($39,150 to $431,060 MFJ), with the 7.65% top rate reserved solely for high earners above $323K/$431K. Unlike flat-deduction states, Wisconsin’s generous $13,560 Single / $25,110 MFJ sliding standard deduction gradually phases down to $0 at higher incomes, slightly raising effective marginal rates in the middle-upper range.',
    researchBody:
      'Neither Milwaukee, Madison, nor Green Bay imposes a municipal payroll income tax, and Wisconsin has zero employee SDI or PFML deductions. Along Wisconsin’s borders, know the crucial asymmetry: Kenosha/Racine commuters driving into Chicago enjoy full IL–WI reciprocity (Form IL-W-5-NR / Form W-220), as do MI, IN, and KY commuters—whereas Hudson/La Crosse commuters working in Minnesota have NO reciprocity and must file dual returns.',
    withholdingForm: 'Form WT-4 (Wisconsin Withholding) / Form W-220 (IL, IN, KY, MI Reciprocity)',
    supplementalBonusNote:
      'Wisconsin uses a tiered flat supplemental withholding table (3.54% to 7.65% based on prior-year annual gross wages—5.30% for most $30K–$300K earners).',
    spotlightTitle: 'Kenosha–Chicago Reciprocity (Form W-220 / IL-W-5-NR) vs. Hudson–Twin Cities',
    spotlightBody:
      'Illinois residents working in Milwaukee or Pleasant Prairie file Form W-220 to pay IL 4.95% only; Wisconsin residents commuting south into Chicagoland file Form IL-W-5-NR to pay Wisconsin tax only. By contrast, Western Wisconsin commuters working in Minneapolis–St. Paul pay MN non-resident tax + MN Paid Leave first and claim a WI credit.',
    checkpoints: [
      {
        title: 'Wisconsin’s Sliding Standard Deduction Phases Out Above Middle Incomes',
        detail:
          'While baseline Wisconsin standard deductions start at $13,560 Single / $25,110 MFJ, higher earners see that deduction phase down gradually on Form 1—so Form WT-4 tables adjust withholding accordingly.',
      },
      {
        title: 'Zero Milwaukee or Madison Municipal Wage Tax',
        detail:
          'Wisconsin’s recent Milwaukee local tax changes raised local sales tax—not paycheck wage taxes. W-2 city income tax remains $0 statewide.',
      },
      {
        title: 'No Reciprocity With Minnesota Since 2010',
        detail:
          'Hudson, Superior, and La Crosse commuters working in Minnesota must file both a Minnesota non-resident return and a Wisconsin resident return with Schedule OS.',
      },
    ],
    benchmarkHeading: `Wisconsin Take-Home Pay Ladder (${taxYear} 3.50%–7.65% Tiers)`,
    benchmarkCaption:
      'Calibrated to Milwaukee manufacturing/finance, Madison health-tech/university, and Fox Valley industrial pay.',
    referenceSalaries: [45000, 68000, 95000, 135000, 195000],
    referenceHourlyRates: [17, 22, 29, 41, 58],
    faqHeading: `Wisconsin Brackets, Form WT-4 & Border Reciprocity Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Which states have commuter income tax reciprocity with Wisconsin?',
        answer:
          'Wisconsin has active reciprocity agreements with Illinois, Indiana, Kentucky, and Michigan (Form W-220). Importantly, Wisconsin does NOT have reciprocity with Minnesota or Iowa.',
      },
      {
        question: 'Does Milwaukee or Madison deduct a local city income tax from paychecks?',
        answer:
          'No. No city or county in Wisconsin levies a personal municipal wage tax, and Wisconsin has no mandatory employee SDI or PFML payroll deductions.',
      },
      {
        question: 'How wide is Wisconsin’s 5.30% middle tax bracket?',
        answer:
          'Wisconsin’s 5.30% tier spans from $29,370 to $323,290 for Single filers ($39,150 to $431,060 MFJ), so the vast majority of full-time Wisconsin earners never hit the 7.65% top marginal rate.',
      },
      {
        question: 'Does Wisconsin conform to federal OBBBA overtime and voluntary tip deductions?',
        answer:
          'No. Wisconsin maintains fixed-date IRC conformity anchored to Federal AGI (Wis. Stat. § 71.01), so federal Schedule 1-A overtime and tip deductions trim federal tax only.',
      },
    ],
    seoTitle: 'Wisconsin Paycheck Calculator 2026–2027 · 3.5%–7.65% WI Tax',
    seoDescription:
      'Calculate 2026–2027 Wisconsin salary and hourly take-home pay: WI 3.50%–7.65% tiers, IL/IN/KY/MI Form W-220 reciprocity, Form WT-4, and IRS Pub 15-T.',
    alternateNames: ['Milwaukee & Madison Paycheck Calculator', 'Wisconsin W-220 Net Pay Estimator'],
    featureList: [
      'Wisconsin 3.50% / 4.40% / 5.30% / 7.65% progressive brackets',
      'IL, IN, KY & MI reciprocity (Form W-220) vs. MN dual-filing',
      'Zero Milwaukee city wage tax & Form WT-4 guidance',
    ],
  }),

  WY: (taxYear) => ({
    code: 'WY',
    layoutArchetype: 'zero_tax_focus',
    heroLead:
      'Wyoming’s constitutional 0% personal income tax and zero city wage taxes let Cheyenne, Casper, and Jackson workers keep every penny after federal tax and FICA.',
    editorialKicker: 'wyoming payroll brief · art. 15 § 18 0% income tax & border dynamics',
    editorialHeading: 'Wyoming Net Pay: Constitutional 0% Income Tax Across Energy, Tourism & Remote Hubs',
    researchLead:
      'Wyoming levies 0% personal state income tax, 0% municipal city wage tax, and 0% mandatory employee disability or paid family leave deductions—relying instead on mineral severance taxes and property/sales revenues. That delivers one of the highest take-home pay ratios in the United States for energy crews in Casper and Gillette, hospitality staff in Jackson Hole, and remote executives relocating to Cheyenne or Teton County.',
    researchBody:
      'Because Cheyenne sits just 45 minutes north of Fort Collins, CO—and Jackson sits minutes from the Idaho border—watch cross-border commuting closely. Living and working inside Wyoming guarantees 0% state tax; however, a Cheyenne resident physically commuting south into Colorado owes Colorado 4.40% non-resident tax and 0.44% CO FAMLI on Colorado workdays (with no WY credit to offset it), whereas remote days worked from your Wyoming home stay 100% tax-free.',
    withholdingForm: 'None — Federal Form W-4 Only (Wyoming Constitutional 0% Income Tax)',
    supplementalBonusNote:
      'Wyoming imposes 0% state withholding on bonuses, seasonal hospitality awards, and oilfield stipends; only federal 22% flat supplemental rules and FICA apply.',
    spotlightTitle: 'Cheyenne–Front Range & Jackson–Teton Valley Commuter Rules',
    spotlightBody:
      'A Cheyenne resident earning $110,000 keeps ~$4,600/year more working in Wyoming than commuting into Colorado (4.40% tax + 0.44% FAMLI). Similarly, Jackson Hole workers save 5.30% compared to Idaho-situs roles across Teton Pass—making work-state payroll coding crucial.',
    checkpoints: [
      {
        title: '100% Pure Federal + FICA Pay Stub Verification',
        detail:
          'Every Wyoming-situs pay stub should show $0 state income tax, $0 local wage tax, and $0 state disability/leave deductions.',
      },
      {
        title: 'Jackson Hole Resort Tips & OBBBA Schedule 1-A Relief',
        detail:
          'Seasonal hospitality and guide workers in Teton County can combine 0% Wyoming tax with the federal $25,000 Schedule 1-A voluntary tip deduction (watch mandatory resort service charges).',
      },
      {
        title: 'Oilfield / Mining Overtime Spikes Under IRS Pub 15-T',
        detail:
          'Heavy 60-hour energy weeks in Casper or Rock Springs can temporarily push single-check federal withholding into higher brackets; verify annual tax liability via the Annual Tax tab.',
      },
    ],
    benchmarkHeading: `Wyoming Salary & Hourly Take-Home Pay (${taxYear} 0% WY State Tax)`,
    benchmarkCaption:
      'Reflects Cheyenne tech/government, Casper/Gillette energy/mining, and Jackson hospitality/wealth-management wages.',
    referenceSalaries: [45000, 68000, 95000, 140000, 215000],
    referenceHourlyRates: [17, 23, 32, 46, 66],
    faqHeading: `Wyoming Zero-Tax Paycheck & Border Commuter Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Does Wyoming withhold any state income tax, city tax, or paid leave tax from paychecks?',
        answer:
          'No. Wyoming imposes 0% personal income tax at both state and municipal levels, and charges 0% for mandatory employee disability or paid family leave insurance.',
      },
      {
        question: 'If I live in Cheyenne, WY and commute to Fort Collins or Denver, CO, do I pay Colorado tax?',
        answer:
          'Yes—strictly on days you physically work inside Colorado (4.40% CO non-resident tax + 0.44% CO FAMLI). Remote days performed from your Wyoming home office remain 0% state tax.',
      },
      {
        question: 'How do oilfield or seasonal overtime shifts affect federal withholding in Wyoming?',
        answer: `IRS Publication 15-T annualizes each pay stub independently, so a heavy overtime week can temporarily withhold at a higher federal rate. Eligible non-exempt workers can also claim the federal Schedule 1-A FLSA overtime deduction at filing, while Social Security stops at $${taxYear === 2027 ? '192,300' : '184,500'}.`,
      },
      {
        question: 'How can Wyoming workers lower paycheck taxes further when state tax is already 0%?',
        answer:
          'Focus on pre-tax Section 125 medical premiums and payroll HSA contributions—which reduce BOTH federal income tax and 7.65% FICA—plus traditional 401(k)/457(b) deferrals to drop out of the 22%–32% federal brackets.',
      },
    ],
    seoTitle: 'Wyoming Paycheck Calculator 2026–2027 · 0% WY Net Pay Guide',
    seoDescription:
      'Project 2026–2027 Wyoming salary and hourly take-home pay: 0% WY state & local tax, IRS Pub 15-T withholding, FICA caps, and Front Range commuter math.',
    alternateNames: ['Cheyenne & Casper Paycheck Calculator', 'Jackson Hole WY Net Pay Estimator'],
    featureList: [
      '0% Wyoming constitutional state & local income tax',
      'Federal Pub 15-T oilfield overtime & Jackson tip math',
      'Cheyenne–CO & Jackson–ID cross-border sourcing rules',
    ],
  }),
};
