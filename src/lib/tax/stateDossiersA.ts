import type { StateDossierBuilder } from './stateDossiersTypes';
import type { StateCode } from './types';

export type DossierGroupACode =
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
  | 'MO';

export const STATE_DOSSIERS_A: Record<DossierGroupACode & StateCode, StateDossierBuilder> = {
  AL: (taxYear) => ({
    code: 'AL',
    layoutArchetype: 'metro_local_focus',
    heroLead:
      'Model Alabama’s 2%–5% state brackets, post-2025 overtime taxability, and city occupational license fees like Birmingham’s 1.00% payroll levy.',
    editorialKicker: 'alabama payroll brief · form a-4 & municipal occupational taxes',
    editorialHeading: 'Why Alabama Feels Like a 5% Flat Tax — Plus City Occupational Fees',
    researchLead:
      'On paper Alabama uses three progressive tiers (2%, 4%, and 5%), yet the top 5.00% rate kicks in at just $3,000 of taxable income for Single filers ($6,000 MFJ). In practice, virtually every full-time W-2 worker in Huntsville, Montgomery, Mobile, or Birmingham sits in the 5% marginal bracket by February.',
    researchBody:
      'Two Alabama quirks frequently throw off generic calculators: first, Alabama is one of the rare states that lets taxpayers deduct federal income tax paid on their annual state return (which payroll tables approximate via Form A-4 withholding allowances); second, Alabama’s temporary state overtime exemption expired June 30, 2025, meaning 2026–2027 overtime wages are again fully subject to Alabama 5% withholding even if they qualify for the federal Schedule 1-A deduction.',
    withholdingForm: 'Form A-4 (Alabama Employee’s Withholding Tax Exemption Certificate)',
    supplementalBonusNote:
      'Alabama applies a 5.00% optional flat supplemental withholding rate on bonuses and commissions paid separately from regular payroll.',
    spotlightTitle: 'City Occupational License Fees (Birmingham, Bessemer & More)',
    spotlightBody:
      'Alabama has no county income taxes, but roughly two dozen municipalities impose occupational license taxes on gross wages earned inside city limits—led by Birmingham at 1.00%. Because these are workplace-situs levies, commuters driving into downtown Birmingham from Hoover or Mountain Brook still see the 1% deduction on their pay stubs.',
    checkpoints: [
      {
        title: 'Post-2025 Overtime Taxability Reset',
        detail:
          'Alabama’s 2024–2025 state overtime exemption sunset on June 30, 2025. Verify that payroll is withholding AL tax on overtime hours again in 2026–2027 while tracking FLSA 0.5× premiums separately for federal Schedule 1-A.',
      },
      {
        title: 'Form A-4 Exemption Code (0, S, M, or H)',
        detail:
          'Unlike the modern federal W-4, Alabama still relies on exemption status codes on Form A-4. Claiming "0" when you qualify for Single ("S") over-withholds roughly $75–$150 per year.',
      },
      {
        title: 'Workplace-Situs Birmingham 1.00% Levy',
        detail:
          'Hybrid workers split between a Birmingham office and a suburban home may allocate days worked outside city limits on an annual refund claim with the City of Birmingham Finance Department.',
      },
    ],
    benchmarkHeading: `Alabama Wage Ladder (${taxYear} Statewide Take-Home)`,
    benchmarkCaption:
      'Anchored to typical Gulf Coast, Huntsville aerospace, and Birmingham metro wages without municipal occupational tax.',
    referenceSalaries: [38000, 55000, 75000, 105000, 145000],
    referenceHourlyRates: [16, 20, 26, 36, 52],
    faqHeading: `Alabama Paycheck Questions (${taxYear})`,
    faqs: [
      {
        question: 'Is overtime still exempt from Alabama state income tax in 2026 and 2027?',
        answer:
          'No. Alabama’s temporary state-level overtime income tax exemption expired on June 30, 2025. For 2026 and 2027, overtime pay is fully taxable under Alabama’s 2%–5% brackets, though eligible non-exempt workers can still claim the separate federal OBBBA overtime deduction on Form 1040 Schedule 1-A.',
      },
      {
        question: 'How does Birmingham’s 1.00% occupational tax appear on a pay stub?',
        answer:
          'Employers located inside Birmingham city limits withhold 1.00% of gross compensation—typically labeled "BHAM OCC" or "LOCAL OCC"—on every check regardless of where you live. Pre-tax 401(k) contributions generally do not shield wages from Birmingham’s occupational fee.',
      },
      {
        question: 'Why does Alabama withholding treat federal income taxes differently than other states?',
        answer:
          'Alabama Code § 40-18-15 allows an annual deduction for federal income taxes paid. Alabama DOR withholding formulas build an estimated federal tax offset into Form A-4 payroll tables, which can make your per-paycheck AL deduction slightly smaller than a flat 5% of gross pay.',
      },
      {
        question: 'Does Alabama charge a separate state disability or paid family leave payroll tax?',
        answer:
          'No. Alabama has zero employee-paid SDI or PFML payroll assessments, so your mandatory statutory deductions consist strictly of Federal Income Tax, Social Security (6.2%), Medicare (1.45%), Alabama state withholding, and any applicable city occupational fee.',
      },
    ],
    seoTitle: 'Alabama Paycheck Calculator 2026–2027 · AL & Birmingham Tax',
    seoDescription:
      'Estimate Alabama salary and hourly take-home pay for 2026–2027: AL 2%–5% brackets, post-2025 overtime rules, Birmingham 1% occupational tax, and Pub 15-T.',
    alternateNames: ['Alabama Take-Home Pay Estimator', 'Birmingham Occupational Tax Calculator'],
    featureList: [
      'Alabama 2%–5% progressive brackets & Form A-4 baseline',
      'Birmingham 1.00% workplace-situs occupational fee toggle',
      'Post-2025 Alabama overtime non-conformity breakdown',
    ],
  }),

  AK: (taxYear) => ({
    code: 'AK',
    layoutArchetype: 'zero_tax_focus',
    heroLead:
      `Alaska has no state income tax. Employees in covered jobs pay 0.50% unemployment insurance on the first $${taxYear === 2027 ? '56,900' : '54,200'} of wages. Check this deduction separately from federal withholding and FICA.`,
    editorialKicker: 'alaska payroll brief · 0% state tax & remote-site wage structure',
    editorialHeading: 'Alaska Take-Home Pay: Keeping 100% of Wages Free of State Income Tax',
    researchLead:
      'Alaska repealed its personal income tax in 1980 and levies no municipal wage taxes in Anchorage, Fairbanks, or Juneau. That gives Alaska W-2 earners one of the highest net-to-gross ratios in the country, particularly for high-overtime North Slope rotational workers, commercial aviation crews, and healthcare travelers.',
    researchBody:
      'Because there is no state withholding form to submit, federal withholding mistakes carry outsized weight. Rotational schedules (such as two weeks on, two weeks off with heavy 1.5× overtime) routinely cause IRS Publication 15-T payroll formulas to annualize a single big check as if you earned that spike 26 times a year—triggering large temporary over-withholding that is only recovered at tax filing.',
    withholdingForm: 'None — Federal Form W-4 Only (No Alaska State Income Tax)',
    supplementalBonusNote:
      'Bonuses, rotational stipends, and Permanent Fund Dividend (PFD) adjustments face 0% Alaska state withholding; federal 22% supplemental rules and FICA still apply to employer bonuses (the PFD itself is non-wage unearned income reported on Form 1099-MISC).',
    spotlightTitle: 'Alaska Employee SUI Note & Federal Over-Withholding on Shift Spikes',
    spotlightBody:
      'While Alaska charges 0% personal income tax and has no mandatory paid family leave program, Alaska is one of only three states (alongside NJ and PA) with a tiny employee-paid State Unemployment Insurance (SUI) line item (~0.50% up to the annual AK SUI wage base) that shows up on real Anchorage pay stubs.',
    checkpoints: [
      {
        title: 'Rotational Overtime Annualization Spike',
        detail:
          'When a single biweekly check includes 40+ hours of overtime, federal Pub 15-T assumes you earn that total every pay period and pushes withholding into the 24%–32% tier temporarily.',
      },
      {
        title: 'Permanent Fund Dividend (PFD) Tax Planning',
        detail:
          'Your annual Alaska PFD is federally taxable unearned income (Form 1099-MISC), not payroll wages. Many Alaskans add $15–$25 per check on W-4 Step 4(c) to avoid an April balance due.',
      },
      {
        title: 'Small AK Employee SUI Line Item',
        detail:
          'Do not confuse the small "AK SUI" unemployment line on your stub with a state income tax—Alaska still levies 0% personal income tax on all wages.',
      },
    ],
    benchmarkHeading: `Alaska Net Pay Benchmarks (${taxYear} Federal + FICA Only)`,
    benchmarkCaption:
      'Reflects higher Alaska cost-of-living pay bands across Anchorage, Fairbanks, and resource-sector roles.',
    referenceSalaries: [52000, 75000, 105000, 145000, 210000],
    referenceHourlyRates: [20, 26, 34, 48, 65],
    faqHeading: `Alaska Paycheck & Federal Withholding Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Why does an Alaska pay stub still show a tiny state line item called AK SUI?',
        answer:
          'Alaska charges 0% state personal income tax, but it is one of three US states where employees pay a small share of State Unemployment Insurance (around 0.50% up to Alaska’s annual SUI wage ceiling). That modest insurance contribution is completely separate from income tax.',
      },
      {
        question: 'Does the Alaska Permanent Fund Dividend (PFD) get withheld from my W-2 paycheck?',
        answer:
          'No. The PFD is paid directly by the State of Alaska and reported on Form 1099-MISC, not on your employer W-2. Because the PFD is taxable for federal income tax, you can optionally add extra withholding on Form W-4 Step 4(c) so it never causes an unexpected tax bill.',
      },
      {
        question: 'How does heavy North Slope or seasonal overtime affect federal withholding in Alaska?',
        answer: `Under IRS Publication 15-T, payroll software annualizes each check independently. A seasonal or rotational overtime check can briefly withhold at a higher marginal bracket, though Social Security (6.2%) stops automatically once your YTD wages hit $${taxYear === 2027 ? '192,300' : '184,500'}.`,
      },
      {
        question: 'Can Alaska residents deduct FLSA overtime premiums under the OBBBA rules?',
        answer:
          'Yes. Because Alaska has no state income tax to worry about, eligible non-exempt hourly workers in Alaska capture the full federal Schedule 1-A overtime premium deduction (up to $12,500 Single / $25,000 MFJ, subject to MAGI phase-out) with zero state conformity friction.',
      },
    ],
    seoTitle: 'Alaska Paycheck Calculator 2026–2027 · 0% AK Net Pay Guide',
    seoDescription:
      'See real 2026–2027 Alaska salary and hourly take-home pay with 0% AK income tax, federal Pub 15-T tables, rotational overtime math, and FICA wage caps.',
    alternateNames: ['Anchorage Paycheck Estimator', 'Alaska Net Pay Calculator'],
    featureList: [
      '0% Alaska state & local income tax verification',
      'IRS Pub 15-T rotational overtime spike modeling',
      '2026–2027 FICA cap & Schedule 1-A federal relief',
    ],
  }),

  AZ: (taxYear) => ({
    code: 'AZ',
    layoutArchetype: 'rate_reform_focus',
    heroLead:
      'Arizona’s 2.50% flat tax is the lowest single-rate income tax in the US—plus Form A-4 lets you choose your exact percentage withholding tier on every paycheck.',
    editorialKicker: 'arizona payroll brief · form a-4 percentage election & 2.50% flat rate',
    editorialHeading: 'How Arizona’s 2.50% Flat Tax & Custom A-4 Percentages Work on Paychecks',
    researchLead:
      'Following its multi-year tax overhaul, Arizona replaced its old progressive tiers with a clean 2.50% flat individual income tax paired with the full federal standard deduction ($16,100 Single / $32,200 MFJ in 2026; $16,600 / $33,200 in 2027). Neither Phoenix, Tucson, Scottsdale, nor Mesa levies any local city wage tax.',
    researchBody:
      'What makes Arizona pay stubs genuinely unique is Form A-4: instead of claiming abstract allowances, Arizona employees pick an explicit flat withholding percentage directly from a menu (0.5%, 1.0%, 1.5%, 2.0%, 2.5%, 3.0%, or 3.5% of gross wages). If you never turn in Form A-4, your employer defaults to 2.0%—which actually comes close to the true effective rate after the standard deduction for a $75,000–$100,000 Single earner.',
    withholdingForm: 'Form A-4 (Arizona Withholding Percentage Election — 0.5% to 3.5%)',
    supplementalBonusNote:
      'Arizona does not enforce a high separate supplemental rate; bonuses paid separately typically withhold at your Form A-4 elected percentage (default 2.0%) or 2.50%.',
    spotlightTitle: 'One-Way Reciprocity for CA, IN, OR & VA Commuters (Form WEC)',
    spotlightBody:
      'Arizona maintains an unusual unilateral withholding exemption: residents of California, Indiana, Oregon, and Virginia who physically work in Arizona can file Form WEC to skip AZ withholding and pay their home state. However, Arizona residents commuting into California do NOT receive a reciprocal exemption and instead claim a resident tax credit on Form 309.',
    checkpoints: [
      {
        title: 'Default 2.0% vs. True Effective AZ Rate',
        detail:
          'Because Arizona’s standard deduction shields the first $16,100+ (Single) of wages, electing 2.5% on Form A-4 over-withholds for most earners under $150K. Picking 2.0% (or 1.5% for MFJ under $100K) tracks year-end liability much closer.',
      },
      {
        title: 'Zero Local Tax Across Maricopa & Pima Counties',
        detail:
          'Arizona’s Transaction Privilege Tax applies to retail sales, never to W-2 paychecks. Any local line on an AZ stub is an error unless you are subject to an out-of-state city levy.',
      },
      {
        title: 'Form WEC Exemption for Four States',
        detail:
          'California, Oregon, Virginia, and Indiana residents temporarily working on-site in Phoenix or Tucson should submit Form WEC to avoid dual withholding.',
      },
    ],
    benchmarkHeading: `Arizona Salary & Hourly Net Pay (${taxYear} 2.50% Flat Rate)`,
    benchmarkCaption:
      'Calibrated to Phoenix semiconductor/tech, Tucson aerospace, and Southwest hospitality wage tiers.',
    referenceSalaries: [45000, 68000, 95000, 135000, 195000],
    referenceHourlyRates: [16, 21, 28, 40, 58],
    faqHeading: `Arizona Form A-4 & 2.50% Tax Questions (${taxYear})`,
    faqs: [
      {
        question: 'Which Form A-4 withholding percentage should I pick under Arizona’s 2.50% flat tax?',
        answer:
          'Because Arizona gives you the full federal standard deduction before applying 2.50%, your effective Arizona tax rate is always below 2.50%. Single earners around $60K–$110K usually land closest to break-even at the 2.0% election, while Married Filing Jointly households under $90K often align closer to 1.5%.',
      },
      {
        question: 'Does Arizona conform to the federal OBBBA overtime and tips deductions?',
        answer:
          'Arizona starts its return from Federal Adjusted Gross Income (A.R.S. § 43-1001). Because federal OBBBA overtime and tips relief is claimed below AGI on Schedule 1-A, those deductions lower your federal tax bill without reducing Arizona’s 2.50% taxable base unless the Arizona legislature enacts a dedicated subtraction.',
      },
      {
        question: 'How does Arizona’s Form WEC reciprocity work for California or Oregon commuters?',
        answer:
          'If you live in CA, OR, VA, or IN and work in Arizona, filing Form WEC stops AZ 2.50% withholding so you only pay your home state. Conversely, if you live in Arizona and work in California, California still withholds CA tax and you claim a credit on your AZ return.',
      },
      {
        question: 'Are pre-tax 401(k) and HSA contributions exempt from Arizona’s 2.50% income tax?',
        answer:
          'Yes. Traditional 401(k)/403(b) deferrals, Section 125 medical premiums, and HSA payroll deductions all lower Federal AGI and therefore reduce your Arizona 2.50% state taxable income immediately on every paycheck.',
      },
    ],
    seoTitle: 'Arizona Paycheck Calculator 2026–2027 · 2.50% Flat AZ & A-4',
    seoDescription:
      'Figure 2026–2027 Arizona salary and hourly take-home pay with AZ’s 2.50% flat tax, Form A-4 withholding elections, federal-aligned deductions, and Pub 15-T.',
    alternateNames: ['Phoenix Paycheck Estimator', 'Arizona Form A-4 Calculator'],
    featureList: [
      'Arizona 2.50% flat tax & federal-matched standard deduction',
      'Form A-4 percentage withholding comparison (0.5%–3.5%)',
      'AZ Form WEC reciprocity & zero local tax verification',
    ],
  }),

  AR: (taxYear) => ({
    code: 'AR',
    layoutArchetype: 'rate_reform_focus',
    heroLead:
      'Arkansas cut its top bracket down to 3.90% across just two income tiers—with zero municipal wage taxes and a flat $2,410 Single standard deduction.',
    editorialKicker: 'arkansas payroll brief · act 1 two-tier schedule & form ar4ec',
    editorialHeading: 'Arkansas’s Slimmed-Down Two-Bracket Payroll Schedule (2.00% & 3.90%)',
    researchLead:
      'Over a rapid series of special-session tax cuts, Arkansas collapsed its old six-bracket system into two simplified tiers: 2.00% on the first $4,500 of taxable income and 3.90% on everything above $4,500. Both Northwest Arkansas corporate commuters (Bentonville, Rogers, Fayetteville) and Little Rock earners pay zero city or county wage tax.',
    researchBody:
      'Note one important quirk in Arkansas’s math: unlike states that double bracket thresholds for married couples, Arkansas allows married couples to file "Married Filing Separately on the Same Return" (Status 4) so each spouse gets their own $4,500 lower tier and $2,410 standard deduction. For withholding accuracy, check your Form AR4EC exemption count alongside the federal W-4.',
    withholdingForm: 'Form AR4EC (Arkansas Employee’s Withholding Exemption Certificate)',
    supplementalBonusNote:
      'Arkansas instructs employers to withhold bonuses and commissions at a flat 3.90% supplemental rate when paid separately from regular wages.',
    spotlightTitle: 'Texarkana Border Exemption (Ark. Code § 26-51-306)',
    spotlightBody:
      'Arkansas contains one of the most unusual geographic tax exemptions in US law: residents living inside the city limits of Texarkana, Arkansas are completely exempt from Arkansas personal income tax on wages (mirroring border neighbor Texarkana, Texas) upon filing Form AR4EC(TX).',
    checkpoints: [
      {
        title: 'Flat 3.90% Rate Starts Early ($4,500)',
        detail:
          'Because the 2% bracket covers only $4,500 and the standard deduction is $2,410 Single, almost every dollar of a raise or overtime shift above $7,000 is taxed at exactly 3.90%.',
      },
      {
        title: 'Dual-Earner "Status 4" Filing Advantage',
        detail:
          'Two-income married households in Arkansas almost always owe less filing Status 4 (Married Filing Separately on the Same Return) than combining incomes on a single column.',
      },
      {
        title: 'Texarkana, AR Statutory Wage Exemption',
        detail:
          'Workers domiciled inside Texarkana, AR city limits should submit Form AR4EC(TX) to payroll so 0% Arkansas income tax is withheld from wages.',
      },
    ],
    benchmarkHeading: `Arkansas Take-Home Pay Matrix (${taxYear} 2.00%–3.90% Tiers)`,
    benchmarkCaption:
      'Reflects Northwest Arkansas corporate/logistics pay and Central Arkansas public/healthcare compensation.',
    referenceSalaries: [36000, 52000, 74000, 105000, 150000],
    referenceHourlyRates: [15, 19, 25, 35, 50],
    faqHeading: `Arkansas Withholding & AR4EC Questions (${taxYear})`,
    faqs: [
      {
        question: 'What is Arkansas’s top paycheck tax rate in 2026 and 2027?',
        answer:
          'Arkansas caps its individual income tax at 3.90% on taxable income above $4,500 (after a 2.00% tier on the first $4,500 and a $2,410 Single / $4,820 MFJ standard deduction). No Arkansas city or county levies a local payroll income tax.',
      },
      {
        question: 'How are bonuses withheld by Arkansas employers?',
        answer:
          'When a bonus or commission check is paid separately from regular salary, Arkansas DFA withholding guidance sets a flat 3.90% state supplemental rate—matching the top marginal bracket so bonuses rarely create a large state refund or balance due.',
      },
      {
        question: 'Does the Texarkana border exemption really eliminate Arkansas income tax on W-2 wages?',
        answer:
          'Yes. Under Ark. Code Ann. § 26-51-306, residents living within the corporate city limits of Texarkana, Arkansas are exempt from Arkansas income tax on wages and salaries, though they must still file Form AR4EC(TX) with their employer to halt payroll withholding.',
      },
      {
        question: 'Do federal OBBBA overtime and tip deductions reduce Arkansas state income tax?',
        answer:
          'No. Arkansas follows selective IRC conformity (Ark. Code Ann. § 26-51-404) and has not adopted federal Schedule 1-A overtime or voluntary tip deductions. Those deductions reduce your federal Form 1040 liability while Arkansas taxes full W-2 wages.',
      },
    ],
    seoTitle: 'Arkansas Paycheck Calculator 2026–2027 · 3.90% AR & AR4EC',
    seoDescription:
      'Break down 2026–2027 Arkansas salary and hourly take-home pay with AR’s 2.00%–3.90% brackets, Form AR4EC, zero local wage tax, and IRS Pub 15-T math.',
    alternateNames: ['Little Rock Paycheck Calculator', 'Bentonville AR Net Pay Estimator'],
    featureList: [
      'Arkansas two-tier 2.00% / 3.90% schedule',
      '3.90% state supplemental bonus alignment',
      'Texarkana exemption & selective IRC conformity notes',
    ],
  }),

  CA: (taxYear) => ({
    code: 'CA',
    layoutArchetype: 'mandatory_leave_focus',
    heroLead: `Account for California’s 10 progressive FTB brackets (1%–13.3%), uncapped ${taxYear === 2027 ? '1.40%' : '1.30%'} CA SDI payroll tax, non-conforming HSA add-backs, and 10.23% bonus withholding.`,
    editorialKicker: 'california payroll brief · ftb brackets, uncapped casdi & form de 4',
    editorialHeading: 'Inside a California Pay Stub: Uncapped CASDI, HSA Add-Backs & DE 4 Traps',
    researchLead:
      taxYear === 2027
        ? 'California paychecks carry more moving parts than almost any other state. Beyond the 10-bracket schedule (official 2027 EDD Method B 27methb.pdf brackets, where the 9.30% tier starts at $75,197 Single taxable income and tops out at 13.30% including the 1% Mental Health Services Tax over $1M), S.B. 951 eliminated the wage ceiling on California State Disability Insurance (CASDI).'
        : 'California paychecks carry more moving parts than almost any other state. Beyond the 10-bracket Franchise Tax Board schedule (where the 9.30% bracket starts at $75,197 Single taxable income and tops out at 13.30% including the 1% Mental Health Services Tax over $1M), S.B. 951 eliminated the wage ceiling on California State Disability Insurance (CASDI).',
    researchBody: `As a result, every dollar of California W-2 wages—including RSUs, year-end bonuses, and commissions—pays ${taxYear === 2027 ? '1.40%' : '1.30%'} CASDI with zero annual stop-limit. On top of that, California is one of only two states (alongside New Jersey) that refuses to recognize federal HSA payroll exclusions: contributions to a Health Savings Account save federal income tax and FICA, but your employer must add them right back into Box 16 California state wages.`,
    withholdingForm: 'Form DE 4 (California Employee’s Withholding Allowance Certificate)',
    supplementalBonusNote:
      'California EDD mandates a steep 10.23% flat supplemental withholding rate on bonuses and stock options (6.60% on other supplemental wages)—often causing significant over-withholding for workers in the 6%–8% brackets.',
    spotlightTitle: `Uncapped ${taxYear === 2027 ? '1.40%' : '1.30%'} CA SDI: Why High Earners Never See a Mid-Year Jump`,
    spotlightBody: `Prior to 2024, high-income California workers saw CASDI disappear mid-year alongside Social Security. In ${taxYear}, Social Security (6.2%) still stops at $${taxYear === 2027 ? '192,300' : '184,500'}, but ${taxYear === 2027 ? '1.40%' : '1.30%'} CASDI continues on every single check through December 31—costing ${taxYear === 2027 ? '$2,800/year' : '$2,600/year'} at $200K and ${taxYear === 2027 ? '$7,000/year' : '$6,500/year'} at $500K.`,
    checkpoints: [
      {
        title: 'HSA Payroll Contributions Are Taxable in California',
        detail:
          'Under CA Rev. & Tax. Code § 17024.5, pre-tax HSA deductions lower your Federal Box 1 and FICA wages, but remain 100% taxable for California FTB withholding (Box 16).',
      },
      {
        title: '10.23% Bonus & RSU Supplemental Withholding',
        detail: `California withholds bonuses and equity vests at 10.23% state + ${taxYear === 2027 ? '1.40%' : '1.30%'} CASDI + 22% federal + FICA—roughly ${taxYear === 2027 ? '41.3%' : '41.2%'} total upfront before Medicare surtax. Most earners under $384K receive part of that 10.23% back at filing.`,
      },
      {
        title: 'Standard Deduction ($5,900) + $158 Exemption Credit',
        detail:
          'California’s standard deduction ($5,900 Single / $11,800 MFJ) is roughly a third of the federal deduction, partially offset by a $158 ($316 MFJ) personal exemption tax credit applied after bracket math.',
      },
    ],
    benchmarkHeading: `California Take-Home Pay Ladder (${taxYear} ${taxYear === 2027 ? 'EDD Method B' : 'FTB'} + ${taxYear === 2027 ? '1.40%' : '1.30%'} CASDI)`,
    benchmarkCaption:
      'Spans Bay Area, Los Angeles, and San Diego pay tiers from $65K to $350K to illustrate the 9.3% bracket jump and uncapped CASDI.',
    referenceSalaries: [65000, 100000, 150000, 225000, 350000],
    referenceHourlyRates: [20, 26, 36, 52, 75],
    faqHeading: `California Paycheck, CASDI & DE 4 Questions (${taxYear})`,
    faqs: [
      {
        question: 'Is there any annual wage cap on California SDI (CASDI) deductions in 2026–2027?',
        answer: `No. California S.B. 951 permanently repealed the CASDI taxable wage ceiling. Every employee pays ${taxYear === 2027 ? '1.40% in 2027 (up from 1.30% in 2026)' : '1.30% in 2026 (rising to 1.40% in 2027)'} on 100% of covered California wages—including bonuses and vested RSUs—with no upper limit.`,
      },
      {
        question: 'Why are my California Box 16 wages higher than my Federal Box 1 wages if I fund an HSA?',
        answer:
          'California does not conform to federal IRC § 223 for Health Savings Accounts. Payroll excludes HSA contributions from federal income tax and FICA, but adds them back into California state taxable wages—and CA also taxes HSA investment earnings annually.',
      },
      {
        question: 'Why does California withhold 10.23% on bonuses when my marginal bracket is lower?',
        answer:
          'California EDD sets a statutory 10.23% flat supplemental withholding rate for bonuses and stock options (separate from the 6.60% rate for other supplemental pay). If your actual marginal FTB rate is 6% or 8%, the difference is refunded when you file Form 540.',
      },
      {
        question: 'Does California recognize federal OBBBA overtime or tip deductions on state taxes?',
        answer: `No. Under fixed-date IRC conformity (Rev. & Tax. Code § 17024.5), California has not adopted federal Schedule 1-A overtime or tip deductions. Both remain fully subject to California FTB income tax and ${taxYear === 2027 ? '1.40%' : '1.30%'} CASDI.`,
      },
    ],
    seoTitle: 'California Paycheck Calculator 2026–2027 · CA SDI & FTB Tax',
    seoDescription: `Audit 2026–2027 California salary and hourly take-home pay: 1%–13.3% FTB brackets, uncapped ${taxYear === 2027 ? '1.40%' : '1.30%'} CA SDI, HSA add-backs, 10.23% bonus rules, and Pub 15-T.`,
    alternateNames: ['CA Take-Home Pay Calculator', 'California CASDI & Pay Stub Estimator'],
    featureList: [
      'California 10-bracket schedule + $158/$316 exemption credit',
      `Uncapped ${taxYear === 2027 ? '1.40%' : '1.30%'} CA SDI payroll deduction modeling`,
      'CA non-conforming HSA add-back & 10.23% bonus math',
    ],
  }),

  CO: (taxYear) => ({
    code: 'CO',
    layoutArchetype: 'rate_reform_focus',
    heroLead:
      taxYear === 2027
        ? 'Effective Jan 1, 2027, Colorado Amendment 87 shifts the state to 6 progressive brackets (3.70%–8.40%) anchored to Federal Taxable Income, plus 0.43% employee CO FAMLI.'
        : 'Colorado’s 4.40% flat tax flows directly from Federal Taxable Income (giving rolling OBBBA conformity), alongside a 0.44% employee CO FAMLI payroll deduction.',
    editorialKicker:
      taxYear === 2027
        ? 'colorado payroll brief · amendment 87 (3.7%–8.4%) & 0.43% co famli'
        : 'colorado payroll brief · 4.40% fti conformity & co famli leave',
    editorialHeading:
      taxYear === 2027
        ? 'Colorado After Amendment 87: 6 Progressive Brackets (3.7%–8.4%) & Lower 0.43% FAMLI'
        : 'Why Colorado’s Rolling Federal Conformity Makes OBBBA Relief Worth More',
    researchLead:
      taxYear === 2027
        ? 'Following voters’ passage of Amendment 87 in November 2026, Colorado retired its decades-old flat rate effective January 1, 2027. Taxable income now runs through 6 progressive brackets—3.70% ($0–$25K), 4.20% ($25K–$100K), 4.40% ($100K–$500K), 7.40% ($500K–$750K), 7.90% ($750K–$1M), and 8.40% above $1M—still anchored directly to Federal Taxable Income (C.R.S. § 39-22-104).'
        : 'Unlike most states that start from Federal Adjusted Gross Income, Colorado anchors its 4.40% flat income tax directly to Federal Taxable Income (C.R.S. § 39-22-104). That means federal standard deduction increases and federal Schedule 1-A deductions—like No Tax on Overtime and No Tax on Tips—automatically flow through to lower Colorado state tax unless the General Assembly enacts a specific statutory add-back.',
    researchBody:
      taxYear === 2027
        ? 'For most Front Range earners below $100K of federal taxable income, 2027 withholding drops slightly compared to 2026’s flat 4.40%, while incomes above $500K step into the new 7.40%–8.40% upper tiers. Employee CO FAMLI also adjusts slightly downward to 0.43% (half of the 0.86% statutory rate) capped at the $192,300 Social Security wage base ($826.89/yr max). Denver, Aurora, Greenwood Village, and Glendale continue collecting flat monthly Occupational Privilege Taxes (e.g., $5.75/month in Denver).'
        : 'On every paycheck, Colorado workers also see a mandatory Colorado Paid Family and Medical Leave Insurance (FAMLI) line item: 0.44% employee share (half of the 0.88% statutory rate) capped at the Social Security wage base. Note that Denver, Aurora, Greenwood Village, and Glendale also charge small flat monthly Occupational Privilege Taxes (OPT, e.g., $5.75/month in Denver) rather than percentage city income taxes.',
    withholdingForm: 'Form DR 0004 (Colorado Employee Withholding Certificate)',
    supplementalBonusNote:
      taxYear === 2027
        ? 'Colorado’s 2027 supplemental withholding follows DR 1098 schedules across the 3.70%–8.40% tiers plus 0.43% CO FAMLI (if under the $192,300 SSA wage cap).'
        : 'Colorado withholds supplemental bonuses at the flat 4.40% state rate plus 0.44% CO FAMLI (if under the annual SSA wage cap).',
    spotlightTitle:
      taxYear === 2027
        ? '2027 CO FAMLI Drop (0.43%) & High-Earner 7.4%–8.4% Tiers'
        : 'CO FAMLI Cap & Denver $5.75/Month Occupational Privilege Tax',
    spotlightBody:
      taxYear === 2027
        ? 'Employee CO FAMLI trims to 0.43% in 2027 and caps at $192,300 (max $826.89/yr), stopping on the same paycheck as Social Security. Denver workers earning over $500/month still see a flat $5.75/month OPT head tax.'
        : 'Employee CO FAMLI (0.44%) caps at $184,500 (max ~$812/yr) and drops to $0 on the exact same paycheck where Social Security stops. Denver workers earning over $500/month also see a flat $5.75/month employee OPT head tax.',
    checkpoints: [
      {
        title: 'Double Tax Savings on Overtime & Tips (Rolling FTI)',
        detail:
          taxYear === 2027
            ? 'Because Colorado starts from Federal Taxable Income, qualifying FLSA overtime and voluntary tips save both your federal marginal rate AND your 3.70%–8.40% Colorado bracket at filing.'
            : 'Because Colorado starts from Federal Taxable Income, qualifying FLSA overtime and voluntary tips save both your federal marginal rate AND 4.40% Colorado income tax at filing.',
      },
      {
        title: 'CO FAMLI Applies to Gross Wages (Including Overtime)',
        detail:
          taxYear === 2027
            ? 'Even when overtime or tips qualify for income tax deductions, 2027 CO FAMLI (0.43%) is still assessed on full gross wages up to the $192,300 Social Security ceiling.'
            : 'Even when overtime or tips qualify for income tax deductions, CO FAMLI (0.44%) is still assessed on full gross wages up to the annual Social Security ceiling.',
      },
      {
        title: 'Form DR 0004 Only Needed for Custom Adjustments',
        detail:
          'Colorado relies primarily on your federal Form W-4 unless you submit Form DR 0004 to claim a custom annual withholding allowance or extra per-check withholding.',
      },
    ],
    benchmarkHeading:
      taxYear === 2027
        ? 'Colorado Take-Home Pay Benchmarks (2027 3.7%–8.4% + FAMLI)'
        : 'Colorado Take-Home Pay Benchmarks (2026 4.40% + FAMLI)',
    benchmarkCaption:
      'Calibrated to Denver–Boulder tech, Colorado Springs defense, and Front Range healthcare pay scales.',
    referenceSalaries: [52000, 78000, 110000, 155000, 220000],
    referenceHourlyRates: [18, 24, 32, 45, 65],
    faqHeading: `Colorado Paycheck, FAMLI & Conformity Q&A (${taxYear})`,
    faqs: [
      {
        question: 'How does Colorado FAMLI show up on a 2026–2027 pay stub?',
        answer:
          taxYear === 2027
            ? 'Employers deduct 0.43% of gross wages (the employee half of Colorado’s 0.86% statutory rate for 2027) labeled "CO FAMLI" until your YTD wages reach $192,300 ($826.89/yr max). Once you pass the Social Security cap, both 6.2% Social Security and 0.43% CO FAMLI stop.'
            : 'Employers deduct 0.44% of gross wages (the employee half of Colorado’s 0.88% statutory rate) labeled "CO FAMLI" until your YTD wages reach $184,500. Once you pass the Social Security cap, both 6.2% Social Security and 0.44% CO FAMLI stop for the remainder of the year.',
      },
      {
        question: 'Why does Colorado conform to federal OBBBA overtime and tip deductions when other states do not?',
        answer:
          'Colorado calculates state taxable income starting from Federal Taxable Income (after federal standard/itemized and Schedule 1-A deductions) rather than Federal AGI. Unless specifically added back by Colorado statute, Schedule 1-A relief lowers your Colorado bill too.',
      },
      {
        question: 'How did Colorado income tax brackets change starting January 1, 2027?',
        answer:
          'Amendment 87 replaced Colorado’s 4.40% flat tax with six progressive brackets starting January 1, 2027: 3.70% up to $25,000, 4.20% ($25K–$100K), 4.40% ($100K–$500K), 7.40% ($500K–$750K), 7.90% ($750K–$1M), and 8.40% above $1M of taxable income.',
      },
      {
        question: 'Does Denver charge a percentage city income tax on paychecks?',
        answer:
          'No. Colorado prohibits percentage municipal income taxes. Instead, Denver (and a handful of suburbs like Aurora and Greenwood Village) collects a small flat monthly Occupational Privilege Tax—$5.75 per month for employees earning $500+ in Denver.',
      },
    ],
    seoTitle:
      taxYear === 2027
        ? 'Colorado Paycheck Calculator 2027 – 3.7%–8.4% & FAMLI'
        : 'Colorado Paycheck Calculator 2026 – 4.4% Flat & FAMLI',
    seoDescription:
      taxYear === 2027
        ? 'Check 2027 Colorado salary and hourly take-home pay with Amendment 87 brackets (3.7%–8.4%), 0.43% CO FAMLI, rolling conformity, and Pub 15-T.'
        : 'Check 2026 Colorado salary and hourly take-home pay with CO’s 4.40% flat tax, 0.44% CO FAMLI cap, rolling OBBBA conformity, and IRS Pub 15-T math.',
    alternateNames: ['Denver Paycheck Calculator', 'Colorado FAMLI & Net Pay Estimator'],
    featureList:
      taxYear === 2027
        ? [
            'Colorado Amendment 87 brackets (3.70%–8.40%) on FTI base',
            '0.43% CO FAMLI employee deduction ($826.89 cap) in 2027',
            'Rolling OBBBA overtime & tips state tax savings',
          ]
        : [
            'Colorado 4.40% flat tax anchored to Federal Taxable Income',
            '0.44% CO FAMLI employee deduction & SSA cap sync',
            'Rolling OBBBA overtime & tips state tax savings',
          ],
  }),

  CT: (taxYear) => ({
    code: 'CT',
    layoutArchetype: 'mandatory_leave_focus',
    heroLead:
      'Connecticut pairs 7 progressive brackets (2.00%–6.99%) with mandatory 0.50% CT Paid Leave, complex benefit recapture above $200K, and NY commuter credit math.',
    editorialKicker: 'connecticut payroll brief · ct-w4 codes, ctpl & benefit recapture',
    editorialHeading: 'Decoding Connecticut’s 7 Brackets, CT Paid Leave & Form CT-W4 Letter Codes',
    researchLead:
      'Connecticut’s paycheck math is famously idiosyncratic. Instead of a universal standard deduction, Connecticut builds personal exemptions directly into Form CT-W4 letter codes (A through F) that phase out as income rises—and adds both a 3% bracket phase-out and a "benefit recapture" surcharge for high earners above $200,000 Single ($400,000 MFJ) so effective rates converge cleanly toward 6.99%.',
    researchBody:
      'Every Connecticut W-2 employee also funds 100% of Connecticut Paid Leave (CTPL) at 0.50% of wages up to the annual Social Security wage base. For Fairfield County residents commuting into Manhattan, remember there is no NY–CT reciprocity treaty: New York withholds NY State tax first (and enforces the "Convenience of the Employer" rule on remote days), and Connecticut grants a resident credit on Form CT-1040.',
    withholdingForm: 'Form CT-W4 (Connecticut Withholding Code A, B, C, D, E, or F)',
    supplementalBonusNote:
      'Connecticut requires employers to use the aggregate method for supplemental wages unless no regular wages are paid, which frequently pushes bonus checks into higher temporary withholding brackets.',
    spotlightTitle: '0.50% CT Paid Leave Cap & Fairfield–Manhattan Commuter Rules',
    spotlightBody: `CT Paid Leave deducts 0.50% up to $${taxYear === 2027 ? '192,300' : '184,500'} (max ~$${taxYear === 2027 ? '962' : '923'}/yr). Because CTPL follows employment situs, a Stamford resident commuting into Manhattan pays NY PFL instead of CTPL, while a worker employed in Hartford or Stamford pays CTPL.`,
    checkpoints: [
      {
        title: 'Form CT-W4 Letter Code Accuracy (Code A vs. Code F)',
        detail:
          'Picking Code F (Single, zero exemption) instead of Code A or B can over-withhold hundreds of dollars a year; conversely, dual-income MFJ couples picking Code C often under-withhold.',
      },
      {
        title: 'No Local City Income Tax Anywhere in Connecticut',
        detail:
          'Neither Hartford, New Haven, Stamford, nor Bridgeport levies a municipal wage tax—local revenue relies on property taxes rather than paycheck deductions.',
      },
      {
        title: 'Retaliatory Convenience Rule for Remote Workers',
        detail:
          'Connecticut applies a retaliatory Convenience of the Employer rule against residents of states with similar rules (such as NY, DE, NE, and PA).',
      },
    ],
    benchmarkHeading: `Connecticut Net Pay Schedule (${taxYear} 7 Brackets + 0.50% CTPL)`,
    benchmarkCaption:
      'Covers Hartford insurance/aerospace, New Haven biotech, and Fairfield County finance pay scales.',
    referenceSalaries: [58000, 88000, 125000, 185000, 275000],
    referenceHourlyRates: [19, 25, 34, 48, 70],
    faqHeading: `Connecticut CT-W4, CTPL & Commuter Questions (${taxYear})`,
    faqs: [
      {
        question: 'What is the maximum Connecticut Paid Leave (CTPL) deduction per year?',
        answer: `CT Paid Leave is 0.50% of gross wages capped at the Social Security wage ceiling ($${taxYear === 2027 ? '192,300' : '184,500'} in ${taxYear}), making the maximum annual employee contribution $${taxYear === 2027 ? '961.50' : '922.50'}.`,
      },
      {
        question: 'Why did my Connecticut paycheck withholding change when my spouse started working?',
        answer:
          'Connecticut’s Form CT-W4 uses letter codes that embed a sliding personal exemption. Dual-income married couples who both select Married Filing Jointly (Code C) without adjusting to Code A or D routinely under-withhold and owe at filing.',
      },
      {
        question: 'If I live in Stamford, CT and commute to New York City, do I pay both NY and CT taxes?',
        answer:
          'You file returns in both states, but you do not pay double tax on the same wages. You pay NY State non-resident tax first (no NYC local tax since you are a CT resident), then claim a credit on your CT return—paying CT only the small difference if CT’s rate exceeds NY’s.',
      },
      {
        question: 'Does Connecticut exempt federal OBBBA overtime or tip deductions from CT state tax?',
        answer:
          'No. Connecticut begins its return with Federal AGI (Conn. Gen. Stat. § 12-701), so below-the-line federal Schedule 1-A overtime and tip deductions do not reduce Connecticut income tax or 0.50% CTPL.',
      },
    ],
    seoTitle: 'Connecticut Paycheck Calculator 2026–2027 · CT Tax & CTPL',
    seoDescription:
      'Estimate 2026–2027 Connecticut salary and hourly take-home pay with CT’s 2%–6.99% brackets, 0.50% CT Paid Leave cap, NY commuter math, and IRS Pub 15-T.',
    alternateNames: ['CT Take-Home Pay Estimator', 'Stamford & Hartford Paycheck Calculator'],
    featureList: [
      'Connecticut 7-tier progressive brackets (2.00%–6.99%)',
      'Mandatory 0.50% CT Paid Leave employee cap tracking',
      'NY–CT dual-state credit & Form CT-W4 guidance',
    ],
  }),

  DE: (taxYear) => ({
    code: 'DE',
    layoutArchetype: 'mandatory_leave_focus',
    heroLead:
      'Delaware launches full DE Paid Leave (0.40% employee share) alongside its 6.60% top bracket over $60K and Wilmington’s 1.25% city wage tax.',
    editorialKicker: 'delaware payroll brief · de pfml rollout & wilmington 1.25% tax',
    editorialHeading: 'Delaware’s New Paid Leave Deduction, 6.60% Top Bracket & Wilmington Situs Rules',
    researchLead:
      'Delaware’s income tax schedule tops out quickly: after a $3,250 Single standard deduction ($6,500 MFJ) and a $110 personal credit, every dollar of taxable income above $60,000 is taxed at 6.60%. Beginning in 2026, Delaware pay stubs also reflect full payroll deductions under the Healthy Delaware Families Act—a 0.80% combined program where employers may deduct up to 0.40% from employees up to the Social Security cap.',
    researchBody:
      'Workers inside the City of Wilmington face an additional 1.25% flat earned income tax on gross wages, applying equally to city residents and suburban commuters from Newark, Hockessin, or Pennsylvania. Notably, Delaware enforces a strict "Convenience of the Employer" rule and has NO reciprocity treaties with Pennsylvania, Maryland, or New Jersey.',
    withholdingForm: 'Form DE-W4 (Delaware Employee’s Withholding Allowance Certificate)',
    supplementalBonusNote:
      'Delaware does not publish a separate flat supplemental percentage; payroll software aggregates bonuses with regular wages or applies annualized bracket withholding, frequently landing near the 6.60% tier.',
    spotlightTitle: 'Healthy Delaware Families Act (0.40% Employee Share) & Wilmington 1.25%',
    spotlightBody: `Employers with 10+ Delaware workers participate in parental leave (25+ for full medical/family leave), deducting up to 0.40% employee share capped at $${taxYear === 2027 ? '192,300' : '184,500'}. Wilmington’s 1.25% wage tax applies separately to gross pay with no $60K threshold.`,
    checkpoints: [
      {
        title: 'Employer Size Determines DE PFML Coverage',
        detail:
          'Small employers with fewer than 10 Delaware employees are exempt from DE Paid Leave; firms with 10–24 employees cover parental leave only (lower rate), while 25+ firms withhold up to the full 0.40% employee share.',
      },
      {
        title: 'No Reciprocity With PA, MD, or NJ',
        detail:
          'Unlike the PA–NJ or MD–VA corridors, Delaware has zero reciprocity agreements. PA residents working in Wilmington pay DE non-resident tax + Wilmington 1.25% and claim a PA credit.',
      },
      {
        title: 'Delaware’s Convenience of the Employer Rule',
        detail:
          'Out-of-state remote employees assigned to a Wilmington headquarters generally owe Delaware non-resident tax on days worked from home unless required by the employer to work out of state.',
      },
    ],
    benchmarkHeading: `Delaware Take-Home Pay Table (${taxYear} DE Brackets + PFML)`,
    benchmarkCaption:
      'Reflects Wilmington banking/legal, Dover state/defense, and Christiana healthcare compensation.',
    referenceSalaries: [48000, 72000, 100000, 145000, 210000],
    referenceHourlyRates: [17, 23, 30, 44, 62],
    faqHeading: `Delaware Paid Leave, Wilmington & Commuter Q&A (${taxYear})`,
    faqs: [
      {
        question: 'How much does Delaware Paid Leave (DE PFML) deduct from my paycheck?',
        answer: `For covered employers (25+ Delaware workers), the full statutory rate is 0.80% split 50/50—meaning up to 0.40% is deducted from employee wages up to the ${taxYear} Social Security cap ($${taxYear === 2027 ? '192,300' : '184,500'}, max ~$${taxYear === 2027 ? '769' : '738'}/yr).`,
      },
      {
        question: 'Do Pennsylvania or Maryland commuters working in Wilmington pay the 1.25% city tax?',
        answer:
          'Yes. Wilmington’s 1.25% city wage tax applies to all compensation physically earned inside Wilmington city limits, regardless of whether you live in Delaware, Pennsylvania, Maryland, or New Jersey.',
      },
      {
        question: 'Why does Delaware tax both my Delaware wages and remote days if I live in another state?',
        answer:
          'Delaware enforces a "Convenience of the Employer" sourcing rule. If your job is assigned to a Delaware office and you work remotely from PA or MD by personal choice, Delaware still sources those wages to Delaware.',
      },
      {
        question: 'Does Delaware’s $110 personal credit replace a standard deduction?',
        answer:
          'No—you get both. Delaware provides a $3,250 Single ($6,500 MFJ) standard deduction before calculating bracket tax, and then subtracts a $110 per-person ($220 MFJ) nonrefundable tax credit directly from your Delaware tax bill.',
      },
    ],
    seoTitle: 'Delaware Paycheck Calculator 2026–2027 · DE PFML & City Tax',
    seoDescription:
      'Compute 2026–2027 Delaware salary and hourly take-home pay: DE 2.2%–6.6% tiers, 0.40% DE Paid Leave cap, Wilmington 1.25% wage tax, and IRS Pub 15-T.',
    alternateNames: ['Wilmington DE Paycheck Calculator', 'Delaware Paid Leave Tax Estimator'],
    featureList: [
      'Delaware progressive brackets (0%–6.60%) + $110 credit',
      '0.40% Healthy Delaware Families Act PFML cap',
      'Wilmington 1.25% city wage tax & commuter rules',
    ],
  }),

  DC: (taxYear) => ({
    code: 'DC',
    layoutArchetype: 'reciprocity_corridor',
    heroLead:
      'Under the federal Home Rule Act, DC residents pay 4.00%–10.75% across 7 brackets while MD and VA commuters owe $0 DC income tax after filing Form D-4A.',
    editorialKicker: 'district of columbia payroll brief · home rule exemption & form d-4',
    editorialHeading: 'The DMV Paycheck Divide: DC Resident Brackets vs. Zero Non-Resident Tax',
    researchLead:
      'Washington, D.C. operates under a one-of-a-kind constitutional tax rule: Congress prohibited the District from taxing non-resident commuters in the 1973 Home Rule Act. As a result, a federal contractor or attorney living in Arlington, VA or Bethesda, MD and working downtown on K Street pays $0 DC income tax—withholding goes strictly to Virginia or Maryland once Form D-4A is on file.',
    researchBody:
      'For District residents themselves, however, DC has one of the steeper progressive schedules on the East Coast: 6.00% starts at $10,000, 6.50% at $40,000, 8.50% at $60,000, and climbs to 10.75% over $1 million, softened by matching the federal standard deduction. Also note a major payroll bonus for DC workers: DC Paid Family Leave (Universal Paid Leave) is funded 100% by employers—$0 is deducted from employee paychecks.',
    withholdingForm: 'Form D-4 (DC Residents) / Form D-4A (Non-Resident Exemption Certificate)',
    supplementalBonusNote:
      'DC does not impose a special flat supplemental rate; employers withhold bonuses by aggregating with regular pay or applying annualized DC withholding tables (8.50% marginal tier for most $80K–$250K DC residents).',
    spotlightTitle: 'Form D-4A Commuter Shield & 100% Employer-Funded DC Paid Leave',
    spotlightBody:
      'Every commuter living in MD, VA, or any of the 50 states should verify Form D-4A is filed on Day 1 so DC OTR withholding stays $0. Meanwhile, DC’s Paid Family Leave program is financed purely through an employer payroll tax, leaving $0 PFML deduction on employee stubs.',
    checkpoints: [
      {
        title: 'File Form D-4A Immediately If You Live in MD or VA',
        detail:
          'If payroll mistakenly withholds DC tax from a Virginia or Maryland resident, you must file Form D-40B (Nonresident Request for Refund) after year-end to get that cash back.',
      },
      {
        title: '8.50% Bracket Kicks In at $60,000 Taxable Income',
        detail:
          'DC’s rate jumps a full two percentage points—from 6.50% to 8.50%—at $60,000 taxable income regardless of whether you file Single or Married Filing Jointly (no marriage bracket doubling).',
      },
      {
        title: 'Zero Employee Deduction for DC Universal Paid Leave',
        detail:
          'Unlike WA, MA, CT, or OR, DC employers cannot legally pass any portion of the DC Paid Family Leave tax onto employee paychecks.',
      },
    ],
    benchmarkHeading: `Washington, D.C. Resident Take-Home Pay (${taxYear} 4%–10.75%)`,
    benchmarkCaption:
      'Calibrated to GS-9 through SES federal, legal, consulting, and policy compensation across the District.',
    referenceSalaries: [65000, 95000, 135000, 190000, 275000],
    referenceHourlyRates: [21, 28, 38, 55, 78],
    faqHeading: `Washington, D.C. Paycheck & DMV Commuter Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Do Maryland or Virginia residents commuting into Washington, D.C. pay DC income tax?',
        answer:
          'No. Under the federal DC Home Rule Act, Washington, D.C. cannot tax non-resident commuters from any US state. Submit Form D-4A to your DC employer so state withholding goes exclusively to Maryland or Virginia.',
      },
      {
        question: 'Why does DC Paid Family Leave NOT appear as a deduction on my DC pay stub?',
        answer:
          'DC’s Universal Paid Leave program is funded solely by an employer payroll tax. Unlike California SDI, Massachusetts PFML, or Oregon Paid Leave, DC prohibits deducting Paid Leave premiums from employee wages.',
      },
      {
        question: 'Does Washington, D.C. double its tax brackets for Married Filing Jointly couples?',
        answer:
          'No. DC applies the same $10K, $40K, $60K, and $250K bracket thresholds to Single and Married Filing Jointly returns, though married couples in DC can file "Married Filing Separately on the Same Return" to split incomes and use the lower brackets twice.',
      },
      {
        question: 'Are federal OBBBA overtime and tip deductions recognized by Washington, D.C.?',
        answer:
          'No. DC starts from Federal AGI (D.C. Code § 47-1803.02), so federal Schedule 1-A overtime and voluntary tip deductions lower your IRS tax bill without reducing DC individual income tax.',
      },
    ],
    seoTitle: 'Washington DC Paycheck Calculator 2026–2027 · D-4A & Tiers',
    seoDescription:
      'Model 2026–2027 Washington DC salary and hourly take-home pay with DC’s 4%–10.75% tiers, MD/VA Form D-4A commuter exemption, and IRS Pub 15-T tables.',
    alternateNames: ['DMV Commuter Paycheck Calculator', 'District of Columbia Net Pay Estimator'],
    featureList: [
      'DC 7-tier progressive brackets (4.00%–10.75%)',
      'Federal Home Rule Act Form D-4A commuter exemption',
      '100% employer-funded DC Paid Leave verification',
    ],
  }),

  FL: (taxYear) => ({
    code: 'FL',
    layoutArchetype: 'zero_tax_focus',
    heroLead:
      'Florida’s constitutional ban on state personal income tax means zero state or city wage deductions—making federal W-4 accuracy, pre-tax Section 125 benefits, and OBBBA tip relief your main take-home levers.',
    editorialKicker: 'florida payroll brief · constitutional 0% state tax & federal optimization',
    editorialHeading: 'Florida Paychecks Unpacked: Maximizing Net Pay With 0% State Income Tax',
    researchLead:
      'Article VII, Section 5 of the Florida Constitution strictly forbids a state personal income tax, and no county or city—from Miami-Dade and Tampa Bay to Orlando and Jacksonville—levies a municipal wage tax. Florida also charges $0 in mandatory employee SDI or paid family leave assessments.',
    researchBody:
      'Because every withholding dollar on a Florida pay stub goes to the federal government (or your own benefit elections), optimizing take-home pay centers on three federal mechanics: electing pre-tax Section 125 medical/dental/HSA deductions (which dodge both federal income tax AND 7.65% FICA), avoiding dual-income W-4 Step 2 under-withholding, and tracking voluntary tips under the federal Schedule 1-A No Tax on Tips deduction across Florida’s massive hospitality corridor.',
    withholdingForm: 'None — Federal Form W-4 Only (Florida Constitutional 0% Income Tax)',
    supplementalBonusNote:
      'Florida withholds 0% state tax on bonuses, commissions, and RSU vests; only federal 22% flat supplemental withholding (37% above $1M YTD) and applicable FICA apply.',
    spotlightTitle: 'Why Relocating to Florida Still Leaves a 20%–30% Federal + FICA Wedge',
    spotlightBody:
      'New transplants from New York, New Jersey, or California immediately recapture 5%–11% in state/local income tax and SDI/PFL deductions, but federal progressive brackets (10%–37%) and 7.65% FICA remain identical nationwide. At $100,000 Single, federal income tax + FICA still trims roughly $21,000/yr unless offset by pre-tax 401(k)/HSA elections.',
    checkpoints: [
      {
        title: 'Hospitality Auto-Gratuity vs. Voluntary Tips',
        detail:
          'In Miami Beach, Orlando, and Tampa restaurants, mandatory 18%–20% party service charges are regular W-2 wages—NOT eligible for the federal $25,000 Schedule 1-A voluntary tip deduction.',
      },
      {
        title: 'Section 125 Health & HSA Double Savings',
        detail:
          'With 0% FL state tax, Section 125 medical premiums and HSA payroll deferrals become your highest-leverage deduction because they bypass both federal income tax AND 7.65% FICA.',
      },
      {
        title: 'Snowbird & Multi-State Relocation Domicile',
        detail:
          'Moving mid-year from NY, NJ, or IL? Update your employer payroll work/residence address immediately—otherwise prior-state withholding continues until you file a part-year resident return.',
      },
    ],
    benchmarkHeading: `Florida Salary & Hourly Take-Home Pay (${taxYear} 0% FL State Tax)`,
    benchmarkCaption:
      'Reflects Miami finance, Orlando hospitality/aviation, Tampa healthcare, and Jacksonville logistics earnings.',
    referenceSalaries: [42000, 65000, 92000, 135000, 200000],
    referenceHourlyRates: [16, 21, 28, 40, 60],
    faqHeading: `Florida Zero-Tax Paycheck & Hospitality Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Why does a Florida paycheck still lose 18% to 28% with 0% FL state income tax?',
        answer: `Florida levies 0% state and local wage tax, but federal income tax (10%–37%) and FICA payroll taxes (6.2% Social Security up to $${taxYear === 2027 ? '192,300' : '184,500'} plus 1.45% uncapped Medicare) still apply to every Florida W-2 paycheck.`,
      },
      {
        question: 'Do Miami, Orlando, or Tampa charge any local city payroll taxes?',
        answer:
          'No. Florida prohibits local municipal personal income taxes across all 67 counties. Workers also pay $0 for state disability or paid family leave insurance.',
      },
      {
        question: 'How does the federal No Tax on Tips deduction help Florida hospitality workers?',
        answer:
          'Servers, bartenders, and valets in Florida can deduct up to $25,000 of voluntary reported tips on federal Schedule 1-A (phasing out above $150K Single / $300K MFJ MAGI), while still paying FICA on tips. Mandatory restaurant service charges do not qualify.',
      },
      {
        question: 'If I work remotely from Florida for a New York company, do I still owe NY tax?',
        answer:
          'Potentially yes. New York enforces a strict "Convenience of the Employer" rule: unless your employer requires you to work from a bona fide Florida office, NY may source your wages to your assigned NY headquarters—and because FL has 0% tax, there is no FL credit to offset NY.',
      },
    ],
    seoTitle: 'Florida Paycheck Calculator 2026–2027 · 0% FL Take-Home Pay',
    seoDescription:
      'Estimate 2026–2027 Florida salary and hourly take-home pay with 0% FL income tax, IRS Pub 15-T federal brackets, FICA caps, tip rules, and 401(k) impact.',
    alternateNames: ['Miami & Orlando Paycheck Estimator', 'Florida Net Pay Calculator'],
    featureList: [
      '0% FL constitutional state & local income tax',
      'Federal Pub 15-T withholding & Section 125 FICA savings',
      'NY-to-FL remote convenience rule & tip deduction alerts',
    ],
  }),

  GA: (taxYear) => ({
    code: 'GA',
    layoutArchetype: 'rate_reform_focus',
    heroLead:
      'Georgia H.B. 463 cut the flat rate retroactively to 4.99% alongside a $15K/$30K standard deduction—while decoupling from federal OBBBA overtime and tip deductions.',
    editorialKicker: 'georgia payroll brief · h.b. 463 4.99% flat rate & form g-4',
    editorialHeading: 'Georgia After H.B. 463: 4.99% Flat Tax, $15K/$30K Deductions & OBBBA Non-Conformity',
    researchLead:
      taxYear === 2027
        ? 'Use this paycheck estimator GA workbench with the official 2027 Georgia Employer’s Tax Guide, where Georgia withholds at a flat 4.99% rate (further H.B. 463 step-downs depend on statutory revenue triggers). Equally important for middle-income paychecks across Metro Atlanta, Savannah, and Augusta is Georgia’s widened standard deduction: $15,000 for Single/Head of Household and $30,000 for Married Filing Jointly (replacing the old $12K/$24K allowances).'
        : 'Georgia accelerated its flat-tax glide path under H.B. 463, lowering the personal income tax rate from 5.19% to 4.99% retroactive to January 1, 2026. Equally important for middle-income paychecks across Metro Atlanta, Savannah, and Augusta is Georgia’s widened standard deduction: $15,000 for Single/Head of Household and $30,000 for Married Filing Jointly (replacing the old $12K/$24K allowances).',
    researchBody:
      'The single biggest trap for Georgia hourly workers in 2026–2027 is federal-state decoupling. Under O.C.G.A. § 48-7-27 fixed-date IRC conformity, Georgia has NOT adopted federal Schedule 1-A deductions for overtime pay or voluntary tips. That means an Atlanta nurse or logistics worker claiming $10,000 of federal overtime relief still owes 4.99% Georgia state tax on every dollar of that overtime.',
    withholdingForm: 'Form G-4 (Georgia Employee’s Withholding Allowance Certificate)',
    supplementalBonusNote:
      'Georgia uses a tiered supplemental bonus withholding table (2% to 4.99% depending on annual wage level) when bonuses are paid separately from regular payroll.',
    spotlightTitle: 'Zero Municipal Wage Tax in Atlanta — Watch Form G-4 Dependent Allowances',
    spotlightBody:
      'Neither the City of Atlanta nor Fulton, DeKalb, Cobb, or Gwinnett counties levy a local payroll income tax. However, Georgia still grants a $4,000 dependent exemption per qualifying child on Form G-4—leaving Line 4 blank causes families to over-withhold ~$200 per child per year.',
    checkpoints: [
      {
        title: 'H.B. 463 Rate Drop to 4.99% + $15K/$30K Deduction',
        detail:
          'Verify your employer updated payroll software from the older 5.19% / 5.39% GA tables to the enacted 4.99% H.B. 463 rate so you do not give Georgia an interest-free loan.',
      },
      {
        title: 'Georgia Non-Conformity on Overtime & Tips',
        detail:
          'Federal OBBBA Schedule 1-A deductions trim your IRS bill only; Georgia taxes 100% of overtime premiums and tips at 4.99%.',
      },
      {
        title: 'Claim $4,000 Dependent Allowances on Form G-4',
        detail:
          'Unlike the federal W-4 (which uses dollar tax credits), Georgia Form G-4 still uses dependent allowance counts worth $4,000 each (~$200/yr in GA tax savings per dependent).',
      },
    ],
    benchmarkHeading: `Georgia Take-Home Pay Table (${taxYear} H.B. 463 · 4.99% Flat)`,
    benchmarkCaption:
      'Reflects Metro Atlanta corporate/tech, Savannah port logistics, and Georgia manufacturing pay ranges.',
    referenceSalaries: [45000, 68000, 95000, 135000, 195000],
    referenceHourlyRates: [16, 22, 29, 42, 60],
    faqHeading: `Georgia Paycheck, H.B. 463 & Form G-4 Q&A (${taxYear})`,
    faqs: [
      {
        question: 'What is Georgia’s flat income tax rate and standard deduction after H.B. 463?',
        answer:
          'Under H.B. 463 effective January 1, 2026, Georgia levies a flat 4.99% individual income tax (down from 5.19%) with standard deductions of $15,000 for Single/MFS/HOH and $30,000 for Married Filing Jointly, plus $4,000 per dependent.',
      },
      {
        question: 'Does Georgia exempt overtime pay or tips under the federal OBBBA law?',
        answer:
          'No. Georgia uses fixed-date IRC conformity (O.C.G.A. § 48-7-27) and does not conform to federal Schedule 1-A No Tax on Overtime or No Tax on Tips deductions. Both remain taxable at Georgia’s 4.99% flat rate.',
      },
      {
        question: 'Does Atlanta or Fulton County withhold a local city income tax?',
        answer:
          'No. Georgia has zero city or county personal wage taxes anywhere in the state, and imposes no mandatory employee disability or paid family leave payroll deductions.',
      },
      {
        question: 'How does Georgia withhold state tax on year-end bonuses?',
        answer:
          'Georgia DOR uses a graduated supplemental table (2% for lower annual salaries, scaling up to 4.99% for salaries over $15,000) when bonuses are issued separately from regular paychecks.',
      },
    ],
    seoTitle: 'Georgia Paycheck Calculator (2026–2027) · Estimator GA',
    seoDescription:
      'Paycheck estimator GA for 2026–2027 salary and hourly take-home pay: H.B. 463 4.99% flat tax, $15K/$30K deductions, Form G-4, OBBBA, and Pub 15-T.',
    alternateNames: ['Paycheck Estimator GA', 'Atlanta Georgia Net Pay Calculator'],
    featureList: [
      'Georgia H.B. 463 4.99% flat rate & $15K/$30K deductions',
      'GA fixed-date IRC non-conformity for OBBBA overtime/tips',
      'Form G-4 $4,000 dependent allowance & tiered bonus rules',
    ],
  }),

  HI: (taxYear) => ({
    code: 'HI',
    layoutArchetype: 'mandatory_leave_focus',
    heroLead:
      'Hawaii’s Act 46 widened its 12 progressive brackets (1.40%–11.00%) while capping employee Temporary Disability Insurance (HI TDI) at ~$7.25/week.',
    editorialKicker: 'hawaii payroll brief · act 46 bracket expansion & hi tdi cap',
    editorialHeading: 'Navigating Hawaii’s 12 Tax Brackets, Act 46 Relief & Weekly-Capped HI TDI',
    researchLead:
      'Hawaii operates more personal income tax brackets than any other US state—12 tiers spanning 1.40% to 11.00%. Under Act 46 (Hawaii’s landmark multi-year tax relief law), the state aggressively expanded its standard deduction ($4,400 Single / $8,800 MFJ) and stretched lower bracket widths so middle-income workers across Oahu, Maui, Kauai, and Hawaii Island stay out of the 8.25%–11.00% tiers longer.',
    researchBody:
      'On the payroll insurance side, Hawaii mandates both employer-provided healthcare (the Prepaid Health Care Act, capping employee single-coverage health contributions at 1.5% of wages) and Hawaii Temporary Disability Insurance (HI TDI). Employers may either absorb HI TDI or deduct up to 0.50% of wages up to the $75,400 annualized taxable wage cap—roughly $7.25 per week (~$377/year max).',
    withholdingForm: 'Form HW-4 (Hawaii Employee’s Withholding Allowance and Status Certificate)',
    supplementalBonusNote:
      'Hawaii has no fixed flat supplemental percentage; bonuses are typically combined with regular wages using the aggregate method or annualized through HW-4 tables.',
    spotlightTitle: 'Prepaid Health Care 1.5% Cap & Weekly-Capped HI TDI ($377/yr Max)',
    spotlightBody:
      'Unlike California SDI (uncapped) or NJ TDI (annual cap), Hawaii TDI uses a weekly wage ceiling—meaning high earners pay a flat ~$7.25/week all year ($377/yr max) rather than hitting a sudden mid-year stop. Meanwhile, Hawaii’s Prepaid Health Care Act limits what employers can charge full-time staff for base medical plans to 1.5% of gross pay.',
    checkpoints: [
      {
        title: 'Weekly vs. Annual Cap on HI TDI',
        detail:
          'Because HI TDI caps per week (~$7.25/wk max), your deduction stays steady from January to December rather than spiking early and dropping off in July.',
      },
      {
        title: 'Zero County or City Wage Taxes in Honolulu',
        detail:
          'Hawaii’s General Excise Tax (GET) applies to businesses and retail purchases—Honolulu, Maui, Kauai, and Hawaii County levy 0% local paycheck income tax.',
      },
      {
        title: 'Act 46 Multi-Year Bracket Widening',
        detail:
          'Act 46 continues stepping down Hawaii effective tax rates through 2031; confirm your employer updated Form HW-4 withholding tables to reflect the wider lower tiers.',
      },
    ],
    benchmarkHeading: `Hawaii Net Pay Ladder (${taxYear} 12 Brackets + HI TDI)`,
    benchmarkCaption:
      'Reflects Honolulu hospitality, healthcare, military-contractor, and island construction compensation.',
    referenceSalaries: [50000, 75000, 105000, 150000, 225000],
    referenceHourlyRates: [19, 25, 34, 48, 68],
    faqHeading: `Hawaii Act 46, HW-4 & HI TDI Questions (${taxYear})`,
    faqs: [
      {
        question: 'How much can my Hawaii employer deduct for Temporary Disability Insurance (HI TDI)?',
        answer:
          'Employers may deduct up to 0.50% of your weekly wages for HI TDI, capped at half the cost of providing coverage and subject to a weekly wage base limit (~$7.25/week or ~$377/year maximum). Many Hawaii employers pay 100% of TDI themselves.',
      },
      {
        question: 'Why does Hawaii have 12 income tax brackets when most states have 3 to 7?',
        answer:
          'Hawaii’s 12-tier schedule (1.40% up to 11.00% over $325K Single / $650K MFJ) was designed to phase rates in gradually across lower incomes. Act 46 recently widened those lower brackets and raised the standard deduction to reduce take-home drag for working families.',
      },
      {
        question: 'Does the Hawaii Prepaid Health Care Act affect my Section 125 paycheck deduction?',
        answer:
          'Yes. For eligible employees working 20+ hours/week, Hawaii limits your employee share of base single-only medical premiums to 1.5% of gross wages—typically deducted pre-tax under Section 125, lowering federal, FICA, and Hawaii state tax.',
      },
      {
        question: 'Does Hawaii conform to federal OBBBA overtime and tip deductions?',
        answer:
          'No. Hawaii updates IRC conformity selectively each legislative session (HRS § 235-2.3) and has not adopted federal Schedule 1-A overtime or tip deductions for state income tax purposes.',
      },
    ],
    seoTitle: 'Hawaii Paycheck Calculator 2026–2027 · Act 46 Tiers & HI TDI',
    seoDescription:
      'Project 2026–2027 Hawaii salary and hourly take-home pay: 12 Act 46 brackets (1.4%–11%), HI TDI weekly cap, Form HW-4 withholding, and IRS Pub 15-T.',
    alternateNames: ['Honolulu Paycheck Calculator', 'Hawaii HI TDI & Net Pay Estimator'],
    featureList: [
      'Hawaii 12-bracket Act 46 progressive schedule',
      'Weekly-capped 0.50% HI TDI (~$377/yr max) modeling',
      'Prepaid Health Care 1.5% cap & Form HW-4 guidance',
    ],
  }),

  ID: (taxYear) => ({
    code: 'ID',
    layoutArchetype: 'rate_reform_focus',
    heroLead:
      'Idaho H.B. 40 lowered its flat income tax to 5.30% on Federal Taxable Income—giving Boise and Treasure Valley workers rolling OBBBA conformity with zero city wage tax.',
    editorialKicker: 'idaho payroll brief · h.b. 40 5.30% flat rate & form id w-4',
    editorialHeading: 'Idaho’s 5.30% Flat Rate: How Federal Taxable Income Conformity Cuts State Tax',
    researchLead:
      'Idaho’s tax code has undergone one of the sharpest simplifications in the Mountain West. Under H.B. 40, Idaho trimmed its flat rate to 5.30% while anchoring directly to Federal Taxable Income (Idaho Code § 63-3022)—so the full federal standard deduction ($16,100 Single / $32,200 MFJ in 2026; $16,600 / $33,200 in 2027) applies automatically with zero city or county paycheck taxes.',
    researchBody:
      'Because Idaho flows from Federal Taxable Income rather than Federal AGI, federal Schedule 1-A deductions for FLSA overtime premiums and voluntary tips reduce both your federal tax AND your 5.30% Idaho state bill unless legislatively added back. Note also the Boise/Spokane border quirk: Idaho has NO reciprocity treaty with Washington, Oregon, or Utah—meaning Coeur d’Alene residents commuting into zero-tax Washington owe Idaho resident tax on all wages, while Washington residents commuting into Post Falls pay Idaho 5.30% non-resident tax.',
    withholdingForm: 'Form ID W-4 (Idaho Employee’s Withholding Allowance Certificate)',
    supplementalBonusNote:
      'Idaho permits employers to withhold supplemental bonuses at a flat 5.30% rate matching the statutory individual flat rate.',
    spotlightTitle: 'Coeur d’Alene–Spokane Commuter Asymmetry (ID vs. WA)',
    spotlightBody:
      'If you live in Coeur d’Alene, ID and commute across the border to Spokane, WA, Washington withholds 0% income tax (though WA PFML/Cares still apply to WA-situs payroll), and you owe 5.30% to Idaho on your resident return—so set up voluntary Idaho withholding or quarterly estimates to avoid an April surprise.',
    checkpoints: [
      {
        title: 'Idaho Child Tax Credit Offset on Form ID W-4',
        detail:
          'Idaho grants a $205 nonrefundable Child Tax Credit per qualifying child under 17—entering your allowances on Form ID W-4 translates that credit into extra cash on every paycheck.',
      },
      {
        title: 'Rolling FTI Flow-Through for Overtime & Tips',
        detail:
          'Qualifying FLSA overtime and voluntary tips can trim both federal tax and 5.30% Idaho tax because Idaho anchors directly to Federal Taxable Income.',
      },
      {
        title: 'Cross-Border WA–ID Payroll Situs Watchout',
        detail:
          'Spokane employers are not always required to withhold Idaho tax for Idaho-resident commuters, which can create a large year-end Idaho balance due if unaddressed.',
      },
    ],
    benchmarkHeading: `Idaho Salary & Hourly Take-Home Pay (${taxYear} 5.30% Flat Rate)`,
    benchmarkCaption:
      'Spans Boise tech/semiconductor, Idaho Falls lab/energy, and Coeur d’Alene healthcare wages.',
    referenceSalaries: [45000, 68000, 95000, 135000, 190000],
    referenceHourlyRates: [17, 22, 29, 42, 60],
    faqHeading: `Idaho H.B. 40, ID W-4 & Border Commuter Q&A (${taxYear})`,
    faqs: [
      {
        question: 'What is Idaho’s income tax rate on 2026 and 2027 paychecks?',
        answer:
          'Under H.B. 40, Idaho imposes a single flat rate of 5.30% on taxable income above the federal standard deduction, with zero municipal wage taxes and zero mandatory employee SDI or PFML deductions.',
      },
      {
        question: 'If I live in Coeur d’Alene, ID and work in Spokane, WA, do I pay Idaho income tax?',
        answer:
          'Yes. Idaho taxes residents on 100% of worldwide wages regardless of where they are earned. Because Washington levies 0% state income tax, there is no Washington credit to claim—you owe Idaho 5.30% (while Washington still deducts WA PFML and WA Cares on WA-situs payroll).',
      },
      {
        question: 'Do federal OBBBA overtime and tip deductions lower Idaho’s 5.30% state tax?',
        answer:
          'Because Idaho anchors its tax base to Federal Taxable Income (Idaho Code § 63-3022), Schedule 1-A deductions flow through to reduce Idaho taxable income unless the Idaho legislature enacts an explicit add-back.',
      },
      {
        question: 'How does Idaho withhold state tax on bonuses and commissions?',
        answer:
          'Idaho Tax Commission guidance allows employers to withhold separate supplemental wage payments at a flat 5.30%, matching the exact statutory flat rate so bonuses rarely create withholding mismatches.',
      },
    ],
    seoTitle: 'Idaho Paycheck Calculator 2026–2027 · 5.30% Flat ID & HB 40',
    seoDescription:
      'Calculate 2026–2027 Idaho salary and hourly take-home pay: H.B. 40 5.30% flat tax, Form ID W-4, WA border commuter rules, OBBBA conformity, and Pub 15-T.',
    alternateNames: ['Boise Paycheck Calculator', 'Idaho H.B. 40 Net Pay Estimator'],
    featureList: [
      'Idaho H.B. 40 flat 5.30% rate & federal standard deduction',
      'Rolling Federal Taxable Income OBBBA conformity',
      'ID–WA border commuter & Form ID W-4 guidance',
    ],
  }),

  IL: (taxYear) => ({
    code: 'IL',
    layoutArchetype: 'reciprocity_corridor',
    heroLead:
      'Illinois pairs a flat 4.95% tax and personal exemption allowance with zero Chicago city wage tax—plus four-state reciprocity for IA, KY, MI, and WI commuters.',
    editorialKicker: 'illinois payroll brief · 4.95% flat rate, form il-w-4 & midwest reciprocity',
    editorialHeading: 'Why Chicago Has Zero City Wage Tax — And How IL-W-4 Exemptions Drive Net Pay',
    researchLead:
      'Among America’s largest metro hubs, Chicago stands out for one major paycheck advantage: Illinois levies a flat 4.95% state income tax with ZERO municipal city wage tax (unlike NYC, Philadelphia, Detroit, or Columbus). There is also no Illinois standard deduction; instead, every taxpayer claims an inflation-indexed personal exemption allowance ($2,925 in 2026; $3,025 in 2027) on Form IL-W-4, worth roughly $145–$149/year per exemption.',
    researchBody:
      'Illinois anchors to Federal AGI (35 ILCS 5/203), so traditional 401(k), 403(b), HSA, and Section 125 healthcare contributions immediately lower your 4.95% Illinois tax bill—while below-the-line federal Schedule 1-A overtime and tip deductions do not. For Chicagoland commuters crossing the state line from Wisconsin, Iowa, Michigan, or Kentucky, Form IL-W-5-NR eliminates Illinois withholding completely.',
    withholdingForm: 'Form IL-W-4 (Illinois Withholding Allowance) / Form IL-W-5-NR (Reciprocity)',
    supplementalBonusNote:
      'Illinois withholds bonuses and equity vests at the exact flat 4.95% state rate, keeping supplemental withholding tightly aligned with year-end Form IL-1040 liability.',
    spotlightTitle: 'Four-State Reciprocity (WI, IA, MI, KY) — Notice Indiana Is Excluded!',
    spotlightBody:
      'Northwest Indiana commuters (Gary, Hammond, Crown Point, Valparaiso) are frequently shocked to learn Indiana is NOT part of Illinois’s reciprocity pact. Indiana residents working in Chicago pay Illinois 4.95% non-resident tax first and claim a credit on their Indiana return—whereas Wisconsin, Iowa, Michigan, and Kentucky residents file Form IL-W-5-NR to pay 0% to Illinois.',
    checkpoints: [
      {
        title: 'Indiana Is NOT an Illinois Reciprocity State',
        detail:
          'Unlike Kenosha, WI commuters (exempt via Form IL-W-5-NR), Northwest Indiana commuters working in Chicago must pay IL 4.95% and file dual returns to claim the IN resident credit.',
      },
      {
        title: 'No Illinois Standard Deduction — Only Exemptions',
        detail:
          `Every dollar above your $${taxYear === 2027 ? '3,025' : '2,925'} personal exemption (and pre-tax benefits) is taxed at 4.95%. If you leave Line 1 of Form IL-W-4 at 0, you over-withhold ~$${taxYear === 2027 ? '149' : '145'}/yr.`,
      },
      {
        title: 'Exempt Retirement & Pre-Tax 401(k) Advantage',
        detail:
          'Illinois excludes traditional 401(k) contributions upfront AND exempts virtually all qualified retirement distributions later—making pre-tax 401(k) deferrals uniquely tax-efficient for Illinois residents.',
      },
    ],
    benchmarkHeading: `Illinois & Chicago Net Pay Table (${taxYear} 4.95% Flat Rate)`,
    benchmarkCaption:
      'Covers Chicago Loop finance/tech, suburban corporate campuses, and downstate healthcare/manufacturing wages.',
    referenceSalaries: [48000, 75000, 105000, 150000, 225000],
    referenceHourlyRates: [18, 24, 32, 46, 68],
    faqHeading: `Illinois & Chicago Paycheck Questions (${taxYear})`,
    faqs: [
      {
        question: 'Does the City of Chicago withhold a separate local city income tax?',
        answer:
          'No. Neither Chicago nor Cook County levies a personal municipal income tax on W-2 paychecks. Illinois employees pay only the flat 4.95% state rate alongside federal income tax and FICA.',
      },
      {
        question: 'Why do Wisconsin commuters avoid Illinois 4.95% tax while Indiana commuters do not?',
        answer:
          'Illinois has active reciprocity treaties with Wisconsin, Iowa, Michigan, and Kentucky (Form IL-W-5-NR), but NOT with Indiana. Northwest Indiana workers in Chicago pay IL 4.95% non-resident tax and claim a credit on their Indiana return.',
      },
      {
        question: 'How much is the Illinois personal exemption allowance on Form IL-W-4?',
        answer: `For ${taxYear}, the Illinois basic personal exemption is $${taxYear === 2027 ? '3,025' : '2,925'} per taxpayer and dependent (subject to AGI phase-out above $250K Single / $500K MFJ), reducing annual IL tax by ~$${taxYear === 2027 ? '148.50' : '144.79'} per allowance.`,
      },
      {
        question: 'Do federal OBBBA overtime or tip deductions lower Illinois’s 4.95% tax?',
        answer:
          'No. Illinois starts from Federal AGI (35 ILCS 5/203), and federal OBBBA overtime/tips deductions sit below AGI on Schedule 1-A. Those deductions reduce federal tax only, while Illinois continues taxing full W-2 wages at 4.95%.',
      },
    ],
    seoTitle: 'Illinois Paycheck Calculator (2026–2027) · 4.95% Flat',
    seoDescription:
      'Paycheck estimator Illinois for 2026–2027 salary and hourly take-home pay: 4.95% flat rate, zero Chicago wage tax, IL-W-4, WI/IA/MI/KY reciprocity.',
    alternateNames: ['Paycheck Estimator Illinois', 'Chicago Take-Home Pay Calculator'],
    featureList: [
      'Illinois 4.95% flat tax & indexed personal exemption',
      'Zero Chicago / Cook County municipal wage tax verification',
      'Form IL-W-5-NR reciprocity vs. Northwest Indiana commuter rules',
    ],
  }),

  IN: (taxYear) => ({
    code: 'IN',
    layoutArchetype: 'metro_local_focus',
    heroLead: `Indiana combines a declining flat state rate (${taxYear === 2027 ? '2.90%' : '2.95%'}) with mandatory county income taxes (1.10%–2.02%+) that can adjust every January 1 and October 1.`,
    editorialKicker: 'indiana payroll brief · scheduled rate cuts & dual-cycle county taxes',
    editorialHeading: 'Indiana & Indianapolis Paycheck Tax: Shrinking State Rate Meets Mandatory County LIT',
    researchLead: `Indiana is steadily phasing down its flat individual income tax toward 2.90%—sitting at ${taxYear === 2027 ? '2.90% in 2027 (down from 2.95% in 2026)' : '2.95% in 2026 and scheduled to step down to 2.90% in 2027'}. That low headline state rate can be misleading on its own, however, because every single one of Indiana’s 92 counties levies a mandatory Local Income Tax (LIT) on top of state withholding.`,
    researchBody:
      'County rates vary dramatically across the same metro area: living in Marion County (Indianapolis) adds 2.02% (4.97% combined in 2026), while crossing north into Hamilton County (Carmel, Fishers, Noblesville) drops the county layer to 1.10% (4.05% combined). Your January 1 county of residence controls your local tax rate for the entire calendar year—even if you move counties in March.',
    withholdingForm: 'Form WH-4 (Indiana Withholding & County of Residence) / Form WH-47 (Reciprocity)',
    supplementalBonusNote:
      `Indiana withholds bonuses at the combined state flat rate (${taxYear === 2027 ? '2.90%' : '2.95%'}) plus your Form WH-4 county income tax rate.`,
    spotlightTitle: 'The January 1 County Lock-In & October 1 Mid-Year Rate Cycle',
    spotlightBody:
      'Indiana counties are legally authorized to revise local income tax rates twice a year—January 1 and October 1—which explains why an Indiana paycheck can subtly shift on your first October pay stub even when your salary did not change. Meanwhile, your January 1 home county locks in which county rate applies all year.',
    checkpoints: [
      {
        title: 'January 1 Residence Locks Your County Rate All Year',
        detail:
          'Moving from Marion County (2.02%) to Hamilton County (1.10%) in April does not change your county tax rate until next January 1—make sure Form WH-4 reflects your Jan 1 county accurately.',
      },
      {
        title: 'October 1 Mid-Year County Rate Revisions',
        detail:
          'Indiana DOR publishes Departmental Notice #1 twice annually (Jan 1 and Oct 1). Check October pay stubs if your county adopted a mid-year LIT adjustment.',
      },
      {
        title: 'Reciprocity Exempts State Tax, Not Necessarily County Tax',
        detail:
          'KY, MI, OH, PA, and WI residents working in Indiana file Form WH-47 to avoid Indiana state withholding, but out-of-state commuters whose principal place of employment is in an Indiana county on Jan 1 can still owe Indiana county tax.',
      },
    ],
    benchmarkHeading: `Indiana Take-Home Pay Ladder (${taxYear} State + Marion County)`,
    benchmarkCaption:
      'Defaulted to Marion County (Indianapolis, 2.02%)—switch county in the workbench above to compare Hamilton (1.10%), Lake (1.50%), or Allen (1.59%).',
    referenceSalaries: [42000, 62000, 88000, 125000, 175000],
    referenceHourlyRates: [16, 21, 27, 38, 55],
    faqHeading: `Indiana County Tax, WH-4 & Rate Cut Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Why did my Indiana county income tax change on my October pay stub?',
        answer: `Indiana authorizes its 92 counties to adopt Local Income Tax changes twice per year—effective January 1 and October 1. Meanwhile, Indiana’s state flat rate steps down each January (${taxYear === 2027 ? '2.90% in 2027' : '2.95% in 2026 to 2.90% in 2027'}).`,
      },
      {
        question: 'How much difference does living in Hamilton County vs. Marion County make on take-home pay?',
        answer:
          'On a $100,000 salary, Marion County (2.02%) deducts roughly $910/year more in county tax than neighboring Hamilton County (1.10%)—about $35 per biweekly paycheck—even if you commute to the exact same downtown Indianapolis office.',
      },
      {
        question: 'Does Indiana Form WH-47 reciprocity exempt out-of-state commuters from county tax?',
        answer:
          'Form WH-47 exempts KY, MI, OH, PA, and WI residents from Indiana STATE income tax, but Indiana county tax can still apply if your principal place of business or employment is inside an Indiana county on January 1.',
      },
      {
        question: 'Do federal OBBBA overtime and tip deductions reduce Indiana state or county taxes?',
        answer:
          'No. Indiana starts from Federal AGI (IC 6-3-1-3.5), so Schedule 1-A overtime and voluntary tip deductions lower your federal tax bill without reducing Indiana state or county taxable income.',
      },
    ],
    seoTitle: 'Indiana Paycheck Calculator 2026–2027 · IN & County Taxes',
    seoDescription:
      'Project 2026–2027 Indiana & Indianapolis salary and hourly take-home pay: 2.95%/2.90% IN tax, Marion/Hamilton county rates, WH-4, and Pub 15-T.',
    alternateNames: ['Indianapolis Paycheck Calculator', 'Indiana County Tax Estimator'],
    featureList: [
      'Indiana 2.95% (2026) → 2.90% (2027) statutory flat rate',
      'Marion, Lake, Hamilton & Allen county local tax selector',
      'Jan 1 residence lock-in & Oct 1 rate-cycle alerts',
    ],
  }),

  IA: (taxYear) => ({
    code: 'IA',
    layoutArchetype: 'reciprocity_corridor',
    heroLead:
      'Iowa finished its transition to a single 3.80% flat tax anchored to Federal Taxable Income—plus active Quad Cities commuter reciprocity with Illinois via Form 44-016.',
    editorialKicker: 'iowa payroll brief · s.f. 2442 3.80% flat tax & quad cities reciprocity',
    editorialHeading: 'Iowa’s New 3.80% Flat Tax, Rolling FTI Conformity & Illinois Border Rules',
    researchLead:
      'Under Senate File 2442, Iowa compressed what used to be a nine-bracket schedule topping out near 9% into a single flat 3.80% individual income tax rate with zero municipal city wage taxes. Equally significant, Iowa now anchors directly to Federal Taxable Income (Iowa Code § 422.7)—meaning Iowa automatically tracks the federal standard deduction and federal Schedule 1-A deductions.',
    researchBody:
      'Across the Mississippi River in the Quad Cities (Davenport/Bettendorf and Moline/Rock Island), the longstanding Iowa–Illinois Reciprocal Agreement simplifies payroll for thousands of daily commuters: Illinois residents working in Iowa file Form 44-016 to eliminate IA 3.80% withholding, while Iowa residents working in Illinois file Form IL-W-5-NR to stay at Iowa’s lower 3.80% rate instead of Illinois’s 4.95%.',
    withholdingForm: 'Form IA W-4 (Iowa Employee Withholding Allowance) / Form 44-016 (IL Reciprocity)',
    supplementalBonusNote:
      'Iowa updated its flat supplemental withholding rate to match its new lower flat rate (3.80%–6.00% employer table transition; verify payroll software reflects the post-S.F. 2442 3.80% flat schedule).',
    spotlightTitle: 'Quad Cities Commuter Math: Why IA–IL Reciprocity Saves 1.15% for IA Residents',
    spotlightBody:
      'Because Iowa’s 3.80% flat rate now undercuts Illinois’s 4.95% rate by 1.15 percentage points, a Davenport or Bettendorf resident commuting into Moline saves $1,150/year on a $100K salary simply by keeping Form IL-W-5-NR active with their Illinois employer.',
    checkpoints: [
      {
        title: 'IA W-4 Now Uses Dollar Allowances ($40 Credit Baseline)',
        detail:
          'Iowa modernized Form IA W-4 alongside S.F. 2442. Leaving an outdated pre-2024 IA W-4 on file can over-withhold compared to the 3.80% flat schedule.',
      },
      {
        title: 'Rolling FTI Conformity Boosts OBBBA Overtime/Tips Value',
        detail:
          'Because Iowa starts from Federal Taxable Income, qualifying FLSA overtime and voluntary tips trim both your federal bracket AND 3.80% Iowa state tax.',
      },
      {
        title: 'Zero City Tax — Note School District Surtax Only at Filing',
        detail:
          'Iowa employers do not withhold municipal city income taxes on pay stubs; certain school districts levy a small income surtax calculated solely on your annual IA 1040.',
      },
    ],
    benchmarkHeading: `Iowa Net Pay Benchmarks (${taxYear} 3.80% Flat Rate)`,
    benchmarkCaption:
      'Reflects Des Moines insurance/finance, Cedar Rapids aerospace, and Quad Cities manufacturing pay.',
    referenceSalaries: [42000, 62000, 88000, 125000, 175000],
    referenceHourlyRates: [16, 21, 27, 38, 54],
    faqHeading: `Iowa 3.80% Flat Tax & Illinois Reciprocity Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Did Iowa finish moving to a single flat income tax rate for 2026 and 2027?',
        answer:
          'Yes. Under S.F. 2442, Iowa eliminated its remaining progressive brackets and levies a flat 3.80% individual income tax on Federal Taxable Income, with no municipal city wage taxes.',
      },
      {
        question: 'How does the Iowa–Illinois Reciprocal Agreement work for Quad Cities commuters?',
        answer:
          'Illinois residents working in Iowa submit Form 44-016 to stop Iowa withholding and pay IL 4.95% only. Iowa residents working in Illinois submit Form IL-W-5-NR to stop IL 4.95% withholding and pay Iowa’s lower 3.80% rate.',
      },
      {
        question: 'Do federal OBBBA overtime and tip deductions reduce Iowa’s 3.80% tax?',
        answer:
          'Yes. Under Iowa’s rolling Federal Taxable Income conformity (Iowa Code § 422.7), federal Schedule 1-A deductions flow through directly to reduce Iowa 3.80% taxable income.',
      },
      {
        question: 'Does Des Moines or Cedar Rapids withhold a local city wage tax from paychecks?',
        answer:
          'No. Iowa prohibits city payroll wage taxes. A few local school districts assess an Instructional Support or Emergency Management income surtax, which is reconciled annually on Form IA 1040 rather than withheld per check.',
      },
    ],
    seoTitle: 'Iowa Paycheck Calculator 2026–2027 · 3.80% Flat IA Tax',
    seoDescription:
      'See 2026–2027 Iowa salary and hourly take-home pay: S.F. 2442 3.80% flat tax, Form 44-016 Illinois reciprocity, rolling OBBBA conformity, and Pub 15-T.',
    alternateNames: ['Des Moines Paycheck Calculator', 'Quad Cities IA–IL Tax Estimator'],
    featureList: [
      'Iowa S.F. 2442 3.80% flat tax & Federal Taxable Income base',
      'IA–IL Quad Cities reciprocity (Form 44-016 & IL-W-5-NR)',
      'Rolling OBBBA overtime & tips state tax flow-through',
    ],
  }),

  KS: (taxYear) => ({
    code: 'KS',
    layoutArchetype: 'rate_reform_focus',
    heroLead:
      'Kansas S.B. 1 trimmed the state to two brackets (5.20% & 5.58%) while quadrupling the personal exemption to $9,160 Single / $18,320 MFJ—with zero city wage taxes.',
    editorialKicker: 'kansas payroll brief · s.b. 1 two-tier brackets & kc border dynamics',
    editorialHeading: 'How Kansas S.B. 1 Reshaped Take-Home Pay — Plus the KC State-Line Commuter Rule',
    researchLead:
      'Kansas enacted sweeping personal tax simplification under S.B. 1, eliminating its old 3.1%–5.7% three-bracket table in favor of two tiers (5.20% up to $23,000 Single / $46,000 MFJ and 5.58% above) paired with a dramatically larger personal exemption of $9,160 Single / $18,320 MFJ (on top of the $3,605 / $8,240 standard deduction).',
    researchBody:
      'For Johnson County (Overland Park, Olathe, Leawood) and Wyandotte County workers in the Kansas City metro, remember that Kansas and Missouri have NO reciprocity agreement. Kansas residents who commute east across State Line Road into Kansas City, MO face both Missouri non-resident withholding AND the 1.00% Kansas City, MO municipal earnings tax—whereas employees working on the Kansas side pay 0% city wage tax.',
    withholdingForm: 'Form K-4 (Kansas Employee’s Withholding Allowance Certificate)',
    supplementalBonusNote:
      'Kansas allows a 5.00% flat supplemental withholding rate on bonuses and commissions issued separately from regular payroll.',
    spotlightTitle: 'Kansas Side vs. Missouri Side in Greater Kansas City',
    spotlightBody:
      'Working in Overland Park or Lenexa avoids the 1.00% Kansas City, MO municipal earnings tax completely. If you live in Kansas and commute into downtown KCMO, your employer withholds KCMO 1% plus MO state tax, and Kansas credits the MO state tax (but NOT the 1% city tax) on Form K-40.',
    checkpoints: [
      {
        title: 'Large $9,160/$18,320 Personal Exemption Lowers Effective Rate',
        detail:
          'Even though Kansas’s starting bracket looks steep at 5.20%, combining the $3,605 standard deduction and $9,160 exemption shields the first $12,765 Single ($26,560 MFJ) at 0%.',
      },
      {
        title: 'No KS–MO Reciprocity Across Kansas City',
        detail:
          'Commuters crossing State Line Road must file a non-resident return in the work state and claim a resident credit in the home state—budget carefully for KCMO’s 1% earnings tax if working in MO.',
      },
      {
        title: 'Verify Form K-4 Post-S.B. 1 Updates',
        detail:
          'Kansas abolished its old low-bracket withholding tables under S.B. 1; confirm your employer’s payroll system uses the updated 5.20% / 5.58% formulas.',
      },
    ],
    benchmarkHeading: `Kansas Salary & Hourly Take-Home Pay (${taxYear} S.B. 1 Tiers)`,
    benchmarkCaption:
      'Calibrated to Johnson County corporate, Wichita aviation/aerospace, and Topeka/Lawrence public-sector wages.',
    referenceSalaries: [42000, 65000, 92000, 130000, 185000],
    referenceHourlyRates: [16, 21, 28, 40, 56],
    faqHeading: `Kansas S.B. 1, Form K-4 & KC Commuter Q&A (${taxYear})`,
    faqs: [
      {
        question: 'How did Kansas S.B. 1 change 2026 and 2027 paycheck withholding?',
        answer:
          'S.B. 1 collapsed Kansas into two brackets—5.20% up to $23,000 Single ($46,000 MFJ) and 5.58% above—while boosting personal exemptions to $9,160 Single / $18,320 MFJ ($2,320 per dependent), cutting effective tax rates for nearly every Kansas worker.',
      },
      {
        question: 'Do Overland Park or Wichita charge a local city paycheck tax?',
        answer:
          'No. No city or county in Kansas levies a payroll wage tax. Only workers physically commuting across the border into Kansas City, Missouri encounter the 1.00% KCMO earnings tax.',
      },
      {
        question: 'What is the Kansas supplemental withholding rate on bonuses?',
        answer:
          'Kansas DOR permits employers to withhold 5.00% flat on separately paid bonuses and commissions—slightly below the 5.58% top bracket for higher earners.',
      },
      {
        question: 'Does Kansas conform to federal OBBBA overtime or voluntary tip deductions?',
        answer:
          'No. Kansas starts from Federal AGI (K.S.A. § 79-32,117), so below-the-line federal Schedule 1-A overtime and tip deductions reduce federal income tax only and do not lower Kansas taxable wages.',
      },
    ],
    seoTitle: 'Kansas Paycheck Calculator 2026–2027 · S.B. 1 KS Tax & K-4',
    seoDescription:
      'Estimate 2026–2027 Kansas salary and hourly take-home pay: S.B. 1 5.20%–5.58% tiers, $9,160 exemption, KC border commuter rules, and IRS Pub 15-T.',
    alternateNames: ['Wichita & Overland Park Paycheck Calculator', 'Kansas S.B. 1 Net Pay Estimator'],
    featureList: [
      'Kansas S.B. 1 two-tier 5.20% / 5.58% brackets',
      '$9,160 Single / $18,320 MFJ expanded personal exemption',
      'Kansas City state-line commuter & Form K-4 guidance',
    ],
  }),

  KY: (taxYear) => ({
    code: 'KY',
    layoutArchetype: 'metro_local_focus',
    heroLead:
      'Kentucky cut its flat state rate to 3.50% on January 1, 2026—but Louisville (2.20%/1.45%) and Lexington (2.25%) occupational taxes remain a major line item on pay stubs.',
    editorialKicker: 'kentucky payroll brief · 3.50% flat rate & local occupational fees',
    editorialHeading: 'Kentucky’s 3.50% State Cut vs. Mandatory City & County Occupational Taxes',
    researchLead:
      taxYear === 2027
        ? 'For 2027, Kentucky keeps its 3.50% flat individual income tax rate (HB 1 revenue triggers for a 3.00% cut were not met) and adjusts the Kentucky standard deduction for inflation to $3,470 Single / $6,940 MFJ (up from $3,360 / $6,720 in 2026). For workers outside major cities, that keeps Kentucky among the lowest-tax flat-rate states in the Midwest and South.'
        : 'Effective January 1, 2026, Kentucky met its statutory revenue triggers and lowered its flat personal income tax from 4.00% to 3.50% (paired with a $3,360 Single / $6,720 MFJ standard deduction). For workers outside major cities, that puts Kentucky among the lowest-tax flat-rate states in the Midwest and South.',
    researchBody:
      'However, Kentucky authorizes cities, counties, and school districts to impose local occupational license taxes on gross wages—and these local rates often rival the state tax itself. Louisville Metro / Jefferson County withholds 2.20% for residents (1.45% for non-residents), Lexington-Fayette charges 2.25%, and Northern Kentucky cities like Covington and Newport also levy local occupational fees on workplace wages.',
    withholdingForm: 'Form K-4 (Kentucky Exemption Certificate) / Form 42A809 (7-State Reciprocity)',
    supplementalBonusNote:
      'Kentucky withholds separate bonus checks at the flat 3.50% state rate, plus your applicable local occupational license tax rate (2.20% Louisville / 2.25% Lexington) on gross pay.',
    spotlightTitle: '7-State Reciprocity (Form 42A809) Does NOT Exempt Louisville or Lexington Local Tax',
    spotlightBody:
      'Kentucky holds one of the widest reciprocity networks in America—exempting IL, IN, MI, OH, VA, WV, and WI commuters from Kentucky’s 3.50% state tax via Form 42A809. Crucially, Southern Indiana commuters crossing the Ohio River into Louisville still owe Louisville’s 1.45% non-resident occupational tax because local fees sit outside state reciprocity.',
    checkpoints: [
      {
        title: 'Local Occupational Tax Applies to Gross Pay (Including 401(k))',
        detail:
          'While traditional 401(k) contributions reduce Kentucky’s 3.50% state tax, Louisville (2.20%/1.45%) and Lexington (2.25%) occupational license fees are assessed on gross W-2/FICA compensation.',
      },
      {
        title: 'Southern Indiana & Cincinnati Border Commuters',
        detail:
          'File Form 42A809 with your Kentucky employer to stop KY 3.50% state withholding if you live in IN, OH, IL, WV, VA, MI, or WI—but expect workplace local occupational tax to remain.',
      },
      {
        title: `Verify ${taxYear} Payroll Table Uses 3.50% (Down From Legacy 4.00%)`,
        detail:
          'Check that your employer’s KY withholding tables reflect the enacted 3.50% flat rate (down from 4.00% prior to 2026) so you capture the ~$500/yr savings per $100K immediately.',
      },
    ],
    benchmarkHeading: `Kentucky Statewide Net Pay (${taxYear} 3.50% Flat Rate)`,
    benchmarkCaption:
      'Shown statewide before local fees—select Louisville (2.20% / 1.45%) or Lexington (2.25%) in the calculator above to see metro net pay.',
    referenceSalaries: [40000, 58000, 82000, 115000, 165000],
    referenceHourlyRates: [16, 20, 26, 37, 52],
    faqHeading: `Kentucky 3.50% Cut, Occupational Tax & Reciprocity Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Did Kentucky lower its state income tax rate to 3.50% for 2026 and 2027?',
        answer:
          'Yes. Effective January 1, 2026, Kentucky’s flat individual income tax dropped from 4.00% to 3.50%, saving a $80,000 earner roughly $380–$400 per year in state income tax.',
      },
      {
        question: 'How much are Louisville and Lexington local payroll taxes?',
        answer:
          'Louisville Metro / Jefferson County withholds 2.20% on gross wages for county residents (1.45% for non-residents working inside Jefferson County), while Lexington-Fayette levies a 2.25% occupational license fee.',
      },
      {
        question: 'If I live in Indiana or Ohio and work in Louisville, does Form 42A809 waive all Kentucky taxes?',
        answer:
          'Form 42A809 waives Kentucky’s 3.50% STATE income tax under KY reciprocity with IN, OH, IL, MI, VA, WV, and WI—but it does NOT waive local municipal occupational fees such as Louisville’s 1.45% non-resident levy.',
      },
      {
        question: 'Do 401(k) contributions reduce Kentucky local occupational taxes?',
        answer:
          'No. Traditional 401(k) deferrals reduce federal income tax and Kentucky’s 3.50% state income tax, but Kentucky local occupational license fees generally apply to gross compensation before 401(k) deductions.',
      },
    ],
    seoTitle: 'Kentucky Paycheck Calculator 2026–2027 · 3.5% KY & City Tax',
    seoDescription:
      'Break down 2026–2027 Kentucky salary and hourly take-home pay: 3.50% KY tax, Louisville & Lexington fees, 7-state reciprocity, and Pub 15-T.',
    alternateNames: ['Louisville Paycheck Calculator', 'Lexington KY Net Pay Estimator'],
    featureList: [
      'Kentucky 3.50% reduced flat state tax (eff. Jan 1, 2026)',
      'Louisville (2.20%/1.45%) & Lexington (2.25%) occupational fees',
      'Form 42A809 7-state reciprocity vs. local fee distinction',
    ],
  }),

  LA: (taxYear) => ({
    code: 'LA',
    layoutArchetype: 'rate_reform_focus',
    heroLead:
      'Louisiana Act 11 replaced progressive brackets with a flat 3.00% tax and a tripled $12,500/$25,000 standard deduction—cutting state withholding across New Orleans, Baton Rouge, and Lafayette.',
    editorialKicker: 'louisiana payroll brief · act 11 3.00% flat tax & form l-4',
    editorialHeading: 'Louisiana’s Act 11 Overhaul: Flat 3.00% Rate & $12,500/$25,000 Standard Deduction',
    researchLead:
      'In a landmark overhaul under Act 11, Louisiana eliminated its multi-bracket personal income tax and replaced it with a flat 3.00% rate alongside a dramatically expanded standard deduction of $12,500 for Single/MFS/HOH and $25,000 for Married Filing Jointly (with zero city or parish wage taxes anywhere in the state).',
    researchBody:
      'That combination pushes Louisiana’s effective state rate well below 3.00% for working households: a Single earner making $60,000 in Baton Rouge or New Orleans pays an effective Louisiana rate of only ~2.38%, and a Married couple earning $90,000 pays roughly 2.17%. Because Louisiana eliminated the old personal exemption allowance structure on Form L-4 in favor of the new deduction tiers, submitting an updated Form L-4 ensures your employer uses the new Act 11 withholding formula.',
    withholdingForm: 'Form L-4 (Louisiana Employee Withholding Exemption Certificate)',
    supplementalBonusNote:
      'Louisiana’s flat 3.00% individual rate aligns cleanly with supplemental withholding—check that payroll does not still apply legacy 4.25% bonus tables.',
    spotlightTitle: 'Zero Parish Wage Taxes & Repealed Federal Tax Deduction Trade-Off',
    spotlightBody:
      'Alongside adopting the 3.00% flat rate and $12.5K/$25K standard deduction, Louisiana operates cleanly off Federal AGI without parish income taxes or employee disability levies. For offshore and energy workers splitting days in Gulf waters, verify Louisiana sourcing rules with payroll.',
    checkpoints: [
      {
        title: 'Confirm Payroll Uses Act 11 3.00% Tables (Not Old 4.25%)',
        detail:
          'Act 11 reduced top marginal withholding by 1.25 percentage points and tripled the Single deduction—audit your pay stub if state tax still exceeds 3.0% of gross pay.',
      },
      {
        title: 'Zero New Orleans or Parish Payroll Income Tax',
        detail:
          'Louisiana relies on local parish sales taxes rather than wage taxes—no parish or city deducts local income tax from W-2 paychecks.',
      },
      {
        title: 'OBBBA Overtime & Tips Apply Federally Only',
        detail:
          'Because Act 11 anchors to Federal AGI (La. R.S. 47:293), federal Schedule 1-A overtime and tip deductions lower IRS liability while remaining taxable at Louisiana’s 3.00% rate.',
      },
    ],
    benchmarkHeading: `Louisiana Take-Home Pay Ladder (${taxYear} Act 11 · 3.00% Flat)`,
    benchmarkCaption:
      'Calibrated to New Orleans hospitality/port, Baton Rouge petrochemical, and Lafayette energy compensation.',
    referenceSalaries: [38000, 56000, 80000, 115000, 165000],
    referenceHourlyRates: [15, 20, 26, 38, 55],
    faqHeading: `Louisiana Act 11 & Form L-4 Questions (${taxYear})`,
    faqs: [
      {
        question: 'How did Act 11 change Louisiana paycheck taxes for 2026 and 2027?',
        answer:
          'Act 11 replaced Louisiana’s progressive brackets with a single flat 3.00% individual income tax and expanded the standard deduction to $12,500 (Single/MFS/HOH) and $25,000 (MFJ), lowering state withholding for the vast majority of W-2 workers.',
      },
      {
        question: 'Does New Orleans or Baton Rouge charge a local city or parish income tax?',
        answer:
          'No. Louisiana prohibits municipal and parish personal income taxes on wages, and has no employee-paid SDI or paid family leave payroll deductions.',
      },
      {
        question: 'Do federal OBBBA overtime and tip deductions reduce Louisiana’s 3.00% income tax?',
        answer:
          'No. Louisiana starts from Federal AGI (La. R.S. 47:293), so Schedule 1-A overtime and voluntary tip deductions reduce your federal tax bill while Louisiana taxes full W-2 wages at 3.00%.',
      },
      {
        question: 'Why is my effective Louisiana state tax rate noticeably below 3.00%?',
        answer:
          'The $12,500 Single ($25,000 MFJ) standard deduction shields a large slice of wages at 0% before the 3.00% rate applies, bringing effective Louisiana tax down to ~2.1%–2.6% for most $50K–$100K earners.',
      },
    ],
    seoTitle: 'Louisiana Paycheck Calculator 2026–2027 · 3.00% Flat LA Tax',
    seoDescription:
      'Estimate 2026–2027 Louisiana salary and hourly take-home pay: Act 11 3.00% flat tax, $12.5K/$25K deductions, Form L-4, zero parish wage tax, and Pub 15-T.',
    alternateNames: ['New Orleans Paycheck Calculator', 'Louisiana Act 11 Tax Estimator'],
    featureList: [
      'Louisiana Act 11 flat 3.00% tax & $12.5K/$25K standard deduction',
      'Zero New Orleans / parish municipal wage taxes',
      'Form L-4 withholding & federal AGI conformity notes',
    ],
  }),

  ME: (taxYear) => ({
    code: 'ME',
    layoutArchetype: 'mandatory_leave_focus',
    heroLead:
      'Maine pairs three progressive brackets (5.80%–7.15%) with mandatory 0.50% Maine PFML payroll deductions—plus key tax planning for New Hampshire border commuters.',
    editorialKicker: 'maine payroll brief · 5.80%–7.15% brackets & 0.50% maine pfml',
    editorialHeading: 'Maine Paychecks: Mandatory 0.50% PFML, High Starting Bracket & NH Border Traps',
    researchLead:
      'Maine’s income tax starts higher than almost any neighboring state: the very first dollar of taxable income pays 5.80%, climbing to 6.75% above $26,800 Single ($53,600 MFJ) and 7.15% above $63,450 ($126,900 MFJ). Partially softening that entry rate, Maine matches the federal standard deduction and adds a $5,150 personal exemption per filer ($10,300 MFJ).',
    researchBody:
      'Every covered Maine worker also sees the Maine Paid Family & Medical Leave (ME PFML) payroll deduction—up to 0.50% employee share (half of the 1.00% statutory premium) capped at the annual Social Security wage ceiling. Along the Piscataqua River, note that Maine and New Hampshire have no reciprocity treaty (since NH has 0% tax): Kittery/York residents commuting into Portsmouth, NH owe full Maine resident tax, while Portsmouth residents working at Portsmouth Naval Shipyard (located in Kittery, ME) owe Maine non-resident tax.',
    withholdingForm: 'Form W-4ME (Maine Employee’s Withholding Allowance Certificate)',
    supplementalBonusNote:
      'Maine permits a 5.00% flat supplemental withholding rate on bonuses and commissions—noticeably lower than the 6.75%–7.15% marginal brackets for most full-time earners.',
    spotlightTitle: '0.50% Maine PFML Cap & Portsmouth–Kittery Shipyard Sourcing',
    spotlightBody: `Maine PFML deducts up to 0.50% employee share up to $${taxYear === 2027 ? '192,300' : '184,500'} (max ~$${taxYear === 2027 ? '962' : '923'}/yr). Small employers under 15 workers still deduct the 0.50% employee share even though the employer half is waived.`,
    checkpoints: [
      {
        title: '5.00% Bonus Withholding Under-Withholds Above $63K',
        detail:
          'If your employer uses Maine’s 5.00% flat supplemental rate on a $15,000 bonus while you sit in the 7.15% bracket, you will owe roughly $322 extra on your Form 1040ME.',
      },
      {
        title: '0.50% ME PFML Applies Even at Small Employers (<15 Staff)',
        detail:
          'Small Maine businesses under 15 employees are exempt from paying the 0.50% employer half of ME PFML, but employees still contribute their 0.50% share.',
      },
      {
        title: 'Portsmouth, NH vs. Kittery, ME Commuter Rules',
        detail:
          'Maine residents working in New Hampshire should ask payroll for voluntary Maine withholding or pay quarterly estimates so they do not face an underpayment penalty.',
      },
    ],
    benchmarkHeading: `Maine Salary & Hourly Take-Home Pay (${taxYear} ME Tax + PFML)`,
    benchmarkCaption:
      'Reflects Greater Portland healthcare/finance, Bath shipbuilding, and Bangor public-sector earnings.',
    referenceSalaries: [45000, 68000, 95000, 135000, 190000],
    referenceHourlyRates: [18, 23, 30, 42, 60],
    faqHeading: `Maine PFML, Form W-4ME & NH Border Q&A (${taxYear})`,
    faqs: [
      {
        question: 'How much does Maine Paid Family & Medical Leave (ME PFML) deduct from paychecks?',
        answer: `Maine employers may deduct up to 0.50% of gross wages for ME PFML up to the ${taxYear} Social Security cap ($${taxYear === 2027 ? '192,300' : '184,500'}), capping annual employee deductions at $${taxYear === 2027 ? '961.50' : '922.50'}.`,
      },
      {
        question: 'Do Portland or Bangor charge a local city paycheck tax?',
        answer:
          'No. Maine levies zero municipal or county income taxes on W-2 wages; all local tax revenue comes from property and excise taxes.',
      },
      {
        question: 'If I live in New Hampshire and work in Kittery or Portland, ME, do I owe Maine income tax?',
        answer:
          'Yes. Because New Hampshire has 0% personal income tax, non-residents who physically work in Maine owe Maine non-resident income tax (5.80%–7.15%) and ME PFML on Maine-sourced wages.',
      },
      {
        question: 'Why does Maine’s 5.00% bonus withholding sometimes leave a small balance due?',
        answer:
          'Maine’s lowest bracket starts at 5.80% and rises to 7.15% above $63,450 Single. When employers withhold bonuses at Maine’s optional 5.00% flat supplemental rate, the 0.80%–2.15% gap settles up on Form 1040ME.',
      },
    ],
    seoTitle: 'Maine Paycheck Calculator 2026–2027 · ME 5.8%–7.15% & PFML',
    seoDescription:
      'Model 2026–2027 Maine salary and hourly take-home pay: 5.80%–7.15% ME brackets, 0.50% Maine PFML cap, Form W-4ME, NH commuter rules, and Pub 15-T.',
    alternateNames: ['Portland ME Paycheck Calculator', 'Maine PFML Net Pay Estimator'],
    featureList: [
      'Maine 5.80% / 6.75% / 7.15% brackets + $5,150 exemption',
      'Mandatory 0.50% Maine PFML employee cap modeling',
      'ME–NH border commuter & 5.00% supplemental bonus gap',
    ],
  }),

  MD: (taxYear) => ({
    code: 'MD',
    layoutArchetype: 'metro_local_focus',
    heroLead:
      taxYear === 2027
        ? 'Every 2027 Maryland paycheck stacks progressive state brackets (2.00%–6.50%), mandatory county or Baltimore City tax (2.25%–3.30%), and 0.45% MD FAMLI paid leave.'
        : 'Every 2026 Maryland paycheck stacks HB 352 progressive state brackets (2.00%–6.50%) and flat $3,350/$6,700 standard deduction with mandatory county or Baltimore City tax (2.25%–3.30%).',
    editorialKicker:
      taxYear === 2027
        ? 'maryland payroll brief · brfa brackets, county tax & 2027 md famli'
        : 'maryland payroll brief · dual state + county tax & mw507 reciprocity',
    editorialHeading:
      taxYear === 2027
        ? 'Maryland & Baltimore 2027: Upper 6.25%/6.50% Brackets, County Tax & MD FAMLI'
        : 'Maryland & Baltimore Mandatory County Tax Layer: Why Zip Codes Swing Take-Home by 1.05%',
    researchLead:
      taxYear === 2027
        ? 'Maryland is the only state where every county plus Baltimore City imposes a mandatory local income tax on your state paycheck line—ranging from 2.25% in Worcester County to 3.20% in Montgomery County and Baltimore City and 3.30% in Dorchester and Kent counties. Effective Jan 1, 2025 under HB 352 / BRFA, Maryland replaced its 15%-capped deduction with a flat $3,350 Single / $6,700 MFJ standard deduction and added 6.25% and 6.50% top brackets above $500K/$1M Single; 2027 launches MD FAMLI payroll contributions (0.45% employee share up to $192,300).'
        : 'Maryland is the only state where every single county plus Baltimore City imposes a mandatory local income tax collected directly on your state paycheck line—ranging from 2.25% in Worcester County up to 3.20% in Montgomery County and Baltimore City and the statutory ceiling of 3.30% in Dorchester and Kent counties. Combined with Maryland’s HB 352 progressive state brackets (2.00%–6.50%), top earners face an effective state+local marginal rate between 7.5% and 9.80%.',
    researchBody:
      'Maryland’s Form MW507 is also the linchpin of the Mid-Atlantic commuter corridor. Under active reciprocity treaties with DC, Pennsylvania, Virginia, and West Virginia, residents of those four jurisdictions who commute into Maryland file Form MW507 to pay $0 Maryland state AND $0 county tax—whereas non-residents from non-reciprocal states (like Delaware) pay Maryland’s 2.25% Special Non-Resident Local Tax on top of MD state tax.',
    withholdingForm: 'Form MW507 (Maryland Employee’s Withholding & Reciprocity Exemption)',
    supplementalBonusNote:
      taxYear === 2027
        ? 'Maryland supplemental bonus withholding combines the 6.50% top state rate (HB 352) plus your county local rate (up to 9.80% combined) and 0.45% MD FAMLI if under the $192,300 SSA cap.'
        : 'Maryland supplemental bonus withholding combines the 6.50% top state rate (HB 352) plus your county local rate (up to 9.80% combined when paid separately).',
    spotlightTitle:
      taxYear === 2027
        ? 'MD FAMLI (0.45%), Flat $3,350 Std Deduction & County Rate Spread'
        : 'County Rate Spread (2.25% to 3.30%) & DC/VA/PA/WV Reciprocity',
    spotlightBody:
      taxYear === 2027
        ? 'MD FAMLI contributions begin January 1, 2027 at 0.45% employee share (0.90% total) capped at $192,300 ($865.35/yr max; benefits open Jan 2028). County tax follows your county of residence on Dec 31.'
        : `Unlike Pennsylvania or Ohio where local taxes follow your workplace, Maryland county income tax follows your county of residence on December 31. In ${taxYear}, moving from Montgomery County (3.20%) to Anne Arundel (2.81%) saves ~$390/yr per $100K of taxable income.`,
    checkpoints: [
      {
        title:
          taxYear === 2027
            ? '2027 Flat Standard Deduction ($3,350 / $6,700) & Upper Tiers'
            : 'HB 352 Flat Standard Deduction ($3,350 / $6,700) & Upper Tiers',
        detail:
          taxYear === 2027
            ? 'Maryland moved to a flat $3,350 Single / $6,700 MFJ standard deduction and added 6.25% ($500K–$1M Single) and 6.50% (>$1M Single) state brackets alongside the $3,200 personal exemption.'
            : 'Effective Jan 1, 2025 under HB 352, Maryland applies a flat $3,350 Single / $6,700 MFJ standard deduction (still smaller than Virginia’s $8,750 or federal $16,100) alongside 6.25% and 6.50% upper brackets and the $3,200 personal exemption.',
      },
      {
        title: 'Reciprocity Waives BOTH MD State & County Tax',
        detail:
          'DC, PA, VA, and WV residents working in Bethesda, Silver Spring, or Baltimore owe $0 MD state and $0 MD county tax after filing Form MW507.',
      },
      {
        title:
          taxYear === 2027
            ? 'MD FAMLI Contributions Effective Jan 1, 2027 (Benefits 2028)'
            : 'Delaware Commuters Pay MD’s 2.25% Special Non-Resident Rate',
        detail:
          taxYear === 2027
            ? 'Maryland deducts 0.45% employee MD FAMLI up to the $192,300 SSA wage base starting Jan 1, 2027 ($865.35 max), funding paid leave benefits launching January 1, 2028.'
            : 'Because Delaware is not in Maryland’s reciprocity group, DE residents working in MD pay MD state tax plus the 2.25% Special Non-Resident local rate.',
      },
    ],
    benchmarkHeading: `Maryland Net Pay Benchmarks (${taxYear} Montgomery County 3.20%${taxYear === 2027 ? ' + FAMLI' : ''})`,
    benchmarkCaption:
      'Shown for Montgomery County (3.20%)—use the local selector above to compare Baltimore City (3.20%), Anne Arundel (2.81%), Dorchester/Kent (3.30%), or Worcester (2.25%).',
    referenceSalaries: [55000, 82000, 115000, 165000, 240000],
    referenceHourlyRates: [19, 25, 34, 48, 70],
    faqHeading: `Maryland County Tax, MW507 & DMV Reciprocity Q&A (${taxYear})`,
    faqs: [
      {
        question: 'How high can Maryland county local income tax go in 2026 and 2027?',
        answer: `Maryland county local taxes range from 2.25% (Worcester County and Special Non-Resident) up to 3.20% (Montgomery County, Prince George’s, Howard, and Baltimore City) and the 3.30% ceiling in Dorchester and Kent counties in ${taxYear}.`,
      },
      {
        question: 'Does Maryland county tax depend on where I live or where my office is located?',
        answer:
          'For Maryland residents, local income tax always follows your county of residence—never your office county. If you live in Anne Arundel (2.81%) and commute to Baltimore City (3.20%), you pay Anne Arundel’s 2.81% rate.',
      },
      {
        question: 'How do Virginia, DC, or Pennsylvania residents working in Maryland avoid double withholding?',
        answer:
          'File Maryland Form MW507 (claiming non-resident reciprocity exemption) with your Maryland employer. That halts both Maryland state and county withholding so you pay tax solely to VA, DC, or PA.',
      },
      {
        question:
          taxYear === 2027
            ? 'When do Maryland FAMLI payroll deductions start and what is the 2027 employee rate?'
            : 'Does Maryland conform to federal OBBBA overtime and voluntary tip deductions?',
        answer:
          taxYear === 2027
            ? 'MD FAMLI payroll contributions start January 1, 2027 at 0.45% employee share (0.90% total) capped at the $192,300 SSA wage base ($865.35/yr max). Paid leave benefits open January 1, 2028.'
            : 'No. Maryland starts from Federal AGI (Md. Code Tax-Gen. § 10-203), so Schedule 1-A overtime and tip deductions reduce federal tax only and do not lower Maryland state or county income tax.',
      },
    ],
    seoTitle: 'Maryland Paycheck Calculator 2026–2027 · MD & County Taxes',
    seoDescription:
      taxYear === 2027
        ? 'Audit 2027 Maryland & Baltimore salary and hourly take-home pay: MD 2%–6.5% tiers, county tax (2.25%–3.30%), 0.45% FAMLI, MW507, and Pub 15-T.'
        : 'Audit 2026 Maryland & Baltimore salary and hourly take-home pay: MD 2%–6.5% tiers, county tax (2.25%–3.30%), Form MW507, and IRS Pub 15-T.',
    alternateNames: ['Baltimore & Montgomery County Paycheck Calculator', 'Maryland MW507 Estimator'],
    featureList:
      taxYear === 2027
        ? [
            'Maryland 2.00%–6.50% brackets + flat $3,350/$6,700 std deduction',
            'County & Baltimore City local tax selector (2.25%–3.30%)',
            '0.45% MD FAMLI employee share ($192,300 cap) & MW507',
          ]
        : [
            'Maryland 2.00%–5.75% brackets + $3,200 personal exemption',
            'County & Baltimore City local tax selector (2.25%–3.30%)',
            'Form MW507 DC/VA/PA/WV commuter reciprocity guidance',
          ],
  }),

  MA: (taxYear) => ({
    code: 'MA',
    layoutArchetype: 'mandatory_leave_focus',
    heroLead: `Massachusetts taxes wages at a flat 5.00% plus a 4.00% Fair Share Surtax above $${taxYear === 2027 ? '1.14M' : '1.108M'}—alongside mandatory 0.46% MA PFML employee deductions.`,
    editorialKicker: 'massachusetts payroll brief · 5% flat rate, fair share surtax & ma pfml',
    editorialHeading: 'Boston & Massachusetts Pay Stubs: 5% Flat Tax, 0.46% PFML & the 4% Millionaire Surtax',
    researchLead:
      'Massachusetts combines a straightforward 5.00% flat wage tax (with zero Boston or Cambridge city income taxes) with two high-impact payroll features: the 4.00% Fair Share Surtax on annual taxable income above the inflation-indexed millionaire threshold ($1,107,750 in 2026; $1,143,700 in official 2027 MA Circular M), and mandatory Massachusetts Paid Family and Medical Leave (MA PFML).',
    researchBody:
      taxYear === 2027
        ? 'For employees at firms with 25+ Massachusetts workers, 2027 MA PFML deducts 0.46% of wages (reallocated under Ch. 101 of Acts of 2026 to 0.28% Family Leave + 0.18% Medical Leave) up to the $192,300 Social Security cap. Also note Massachusetts allows a deduction on Form 1 for employee FICA taxes paid (up to $2,000 per taxpayer), which lowers actual year-end MA tax slightly below raw 5.00% withholding.'
        : 'For employees at firms with 25+ Massachusetts workers, MA PFML deducts 0.46% of wages (0.18% Family Leave + 0.28% Medical Leave) up to the Social Security cap. Also note a unique Massachusetts tax break: Massachusetts allows a deduction on Form 1 for employee FICA/Social Security/Medicare taxes paid (up to $2,000 per taxpayer), which lowers actual year-end MA tax slightly below raw 5.00% withholding.',
    withholdingForm: 'Form M-4 (Massachusetts Employee’s Withholding Exemption Certificate)',
    supplementalBonusNote:
      'Massachusetts withholds separate bonuses and RSU vests at a flat 5.00% state rate (plus 0.46% MA PFML if under the SSA wage cap; high earners crossing the Fair Share threshold must plan for the extra 4% at filing or via W-4/M-4 extra withholding).',
    spotlightTitle: '0.46% MA PFML Split (Family + Medical) & NH Commuter Sourcing',
    spotlightBody: `Employee MA PFML (0.46%) caps at $${taxYear === 2027 ? '192,300' : '184,500'} (max $${taxYear === 2027 ? '884.58' : '848.70'}/yr). Meanwhile, Southern New Hampshire commuters driving south into Greater Boston owe Massachusetts 5.00% non-resident tax and MA PFML strictly on days physically worked in MA—days worked from a NH home office are generally exempt from MA tax!`,
    checkpoints: [
      {
        title: 'NH Commuters Can Apportion Remote Days Out of MA Tax',
        detail:
          'Unlike New York’s strict Convenience Rule, Massachusetts generally allows New Hampshire residents working hybrid schedules to apportion non-resident income by actual physical days worked inside Massachusetts.',
      },
      {
        title: 'Fair Share 4% Surtax Applies to High Equity/Bonus Years',
        detail:
          `If a large IPO, RSU vest, or executive bonus pushes annual MA taxable income over $${taxYear === 2027 ? '1,143,700' : '1,107,750'}, standard 5.00% supplemental withholding will NOT cover the extra 4.00% surtax.`,
      },
      {
        title: '$2,000 Annual FICA Deduction on Form 1',
        detail:
          'Massachusetts grants a unique up-to-$2,000 deduction for Social Security and Medicare taxes paid when you file Form 1, frequently yielding a small ~$100 state refund.',
      },
    ],
    benchmarkHeading: `Massachusetts & Boston Net Pay (${taxYear} 5.00% + MA PFML)`,
    benchmarkCaption:
      'Covers Greater Boston biotech, Cambridge tech, finance, and academic medical center pay ranges.',
    referenceSalaries: [62000, 95000, 135000, 200000, 300000],
    referenceHourlyRates: [20, 27, 38, 55, 78],
    faqHeading: `Massachusetts MA PFML, Surtax & NH Commuter Q&A (${taxYear})`,
    faqs: [
      {
        question: 'How is the 0.46% Massachusetts PFML paycheck deduction calculated?',
        answer:
          taxYear === 2027
            ? 'For employers with 25+ covered workers, employees pay 0.46% (0.28% Family + 0.18% Medical per Ch. 101 of Acts of 2026) of gross wages up to the 2027 Social Security ceiling ($192,300), capping annual employee deductions at $884.58.'
            : 'For employers with 25+ covered workers, employees pay 0.46% (0.18% Family + 0.28% Medical) of gross wages up to the 2026 Social Security ceiling ($184,500), capping annual employee deductions at $848.70.',
      },
      {
        question: 'When does the Massachusetts 4.00% Fair Share Millionaire Surtax kick in?',
        answer: `The 4.00% surtax applies solely to annual Massachusetts taxable income exceeding $${taxYear === 2027 ? '1,143,700' : '1,107,750'} in ${taxYear} (bringing the marginal rate above that threshold to 9.00%). Ordinary wages below that threshold stay at 5.00%.`,
      },
      {
        question: 'If I live in New Hampshire and work hybrid for a Boston company, do I pay MA tax on WFH days?',
        answer:
          'Generally no. Non-residents who physically work part of the week from New Hampshire only owe Massachusetts 5.00% income tax on days worked physically inside Massachusetts, provided you keep accurate workday logs for Form 1-NR/PY.',
      },
      {
        question: 'Does Boston or Cambridge charge a municipal wage tax?',
        answer:
          'No. No city or town in Massachusetts levies a local personal income tax on W-2 paychecks.',
      },
    ],
    seoTitle: 'Massachusetts Paycheck Calculator 2026–2027 · MA PFML & 5%',
    seoDescription:
      'Estimate 2026–2027 Massachusetts salary and hourly take-home pay: 5% flat MA tax, 4% Fair Share surtax, 0.46% MA PFML cap, Form M-4, and Pub 15-T.',
    alternateNames: ['Boston Paycheck Calculator', 'Massachusetts PFML & Surtax Estimator'],
    featureList: [
      'Massachusetts 5.00% flat tax + $4,400/$8,800 exemptions',
      `4.00% Fair Share Surtax ($${taxYear === 2027 ? '1,143,700' : '1,107,750'} threshold)`,
      '0.46% MA PFML employee cap & NH hybrid day apportionment',
    ],
  }),

  MI: (taxYear) => ({
    code: 'MI',
    layoutArchetype: 'metro_local_focus',
    heroLead: `Michigan combines a flat 4.25% state tax and $${taxYear === 2027 ? '6,100' : '5,900'} personal exemption with 24 taxing cities—led by Detroit (2.40% Res / 1.20% Non-Res) and Grand Rapids (1.50% / 0.75%).`,
    editorialKicker: 'michigan payroll brief · 4.25% flat rate & 24 municipal city taxes',
    editorialHeading: 'Michigan’s City Tax Map: Detroit 2.40%/1.20%, Grand Rapids & 6-State Reciprocity',
    researchLead: `Michigan levies a flat 4.25% state income tax with an inflation-adjusted personal exemption of $${taxYear === 2027 ? '6,100' : '5,900'} per person ($${taxYear === 2027 ? '12,200' : '11,800'} MFJ). Outside of Michigan’s 24 taxing cities—for instance in Ann Arbor, Troy, Novi, or Kalamazoo—that 4.25% state rate is the entire local/state burden.`,
    researchBody:
      'Inside the 24 taxing cities, however, municipal withholding changes paycheck math dramatically. Detroit charges 2.40% for city residents and 1.20% for suburban or out-of-state commuters working inside city limits; Grand Rapids charges 1.50% residents / 0.75% non-residents; Lansing, Flint, and Saginaw generally charge 1.00% / 0.50%. Importantly, Michigan’s 6-state reciprocity pact (IL, IN, KY, MN, OH, WI) covers ONLY the 4.25% state tax—NEVER Detroit or Grand Rapids non-resident city taxes.',
    withholdingForm: 'Form MI-W4 (Michigan Employee’s Withholding & Reciprocity Certificate)',
    supplementalBonusNote:
      'Michigan withholds bonuses at a flat 4.25% state rate, plus applicable Detroit or Grand Rapids city income tax on qualifying wages.',
    spotlightTitle: 'Toledo–Detroit Commuter Trap: Reciprocity Skips State Tax, Not Detroit 1.20%',
    spotlightBody:
      'An Ohio resident commuting from Toledo into downtown Detroit files Form MI-W4 to stop Michigan’s 4.25% state tax, but Detroit still legally withholds 1.20% non-resident city tax on every workday spent inside Detroit city limits (remote days worked from Ohio can be excluded on Form 5119).',
    checkpoints: [
      {
        title: 'Detroit Non-Residents Can Exclude Remote Workdays',
        detail:
          'Suburban Oakland/Macomb County commuters working hybrid schedules for a downtown Detroit employer only owe Detroit’s 1.20% non-resident tax on days physically worked inside the city—track WFH days for your Detroit Form 5119 refund.',
      },
      {
        title: 'Big Personal Exemption ($5,900 / $6,100 Per Person)',
        detail:
          `Because Michigan has no standard deduction, claiming your full exemptions on Form MI-W4 saves ~$${taxYear === 2027 ? '259' : '251'}/yr per household member.`,
      },
      {
        title: 'Zero Mandatory Employee Disability or Paid Leave Tax',
        detail:
          'Michigan imposes no employee-paid SDI or PFML payroll deductions, keeping statutory lines limited to Federal, FICA, MI 4.25%, and any applicable city tax.',
      },
    ],
    benchmarkHeading: `Michigan Statewide Take-Home Pay (${taxYear} 4.25% Flat Rate)`,
    benchmarkCaption:
      'Shown statewide outside taxing cities—select Detroit (2.40% / 1.20%) or Grand Rapids (1.50% / 0.75%) above to model city payroll deductions.',
    referenceSalaries: [45000, 68000, 95000, 130000, 185000],
    referenceHourlyRates: [17, 22, 29, 41, 58],
    faqHeading: `Michigan, Detroit & Grand Rapids Paycheck Q&A (${taxYear})`,
    faqs: [
      {
        question: 'How do Detroit and Grand Rapids city taxes work for suburban commuters?',
        answer:
          'Detroit charges 2.40% for city residents and 1.20% for non-residents on wages earned physically inside Detroit. Grand Rapids charges 1.50% for residents and 0.75% for non-residents. Hybrid commuters can claim a refund for days worked outside city limits.',
      },
      {
        question: 'Does Michigan reciprocity with Ohio or Indiana exempt Detroit’s 1.20% city tax?',
        answer:
          'No. Filing Form MI-W4 exempts OH, IN, IL, WI, KY, and MN commuters from Michigan’s 4.25% state tax only. Municipal city income taxes in Detroit, Grand Rapids, and Lansing are not covered by state reciprocity.',
      },
      {
        question: 'How much is Michigan’s personal exemption in 2026 and 2027?',
        answer: `Michigan’s indexed personal exemption is $${taxYear === 2027 ? '6,100' : '5,900'} per taxpayer and dependent in ${taxYear} ($${taxYear === 2027 ? '12,200' : '11,800'} for Married Filing Jointly), directly reducing 4.25% taxable wages.`,
      },
      {
        question: 'Do federal OBBBA overtime and tip deductions lower Michigan’s 4.25% tax?',
        answer:
          'No. Michigan starts from Federal AGI (MCL § 206.30), so Schedule 1-A overtime and voluntary tip deductions reduce federal tax only and do not alter Michigan 4.25% or Detroit city taxable income.',
      },
    ],
    seoTitle: 'Michigan Paycheck Calculator 2026–2027 · 4.25% MI & Detroit',
    seoDescription:
      'Audit 2026–2027 Michigan salary and hourly take-home pay: 4.25% flat MI tax, Detroit (2.40%/1.20%) & Grand Rapids city tax, MI-W4, and IRS Pub 15-T.',
    alternateNames: ['Detroit Paycheck Calculator', 'Grand Rapids MI Net Pay Estimator'],
    featureList: [
      'Michigan 4.25% flat tax & indexed personal exemptions',
      'Detroit (2.40%/1.20%) & Grand Rapids (1.50%/0.75%) city tax',
      '6-state reciprocity vs. municipal city tax rules',
    ],
  }),

  MN: (taxYear) => ({
    code: 'MN',
    layoutArchetype: 'mandatory_leave_focus',
    heroLead:
      'Minnesota launches mandatory MN Paid Leave (up to 0.44% employee share) in 2026 alongside 5.35%–9.85% brackets, zero city wage taxes, and ND/MI reciprocity.',
    editorialKicker: 'minnesota payroll brief · 2026 mn paid leave & 5.35%–9.85% tiers',
    editorialHeading: 'Minnesota’s 2026 Paid Leave Rollout, Four Steep Brackets & Border Reciprocity',
    researchLead:
      'Starting January 1, 2026, Minnesota pay stubs carry a brand-new statutory line item: Minnesota Paid Leave (PFML). Funded at 0.88% total payroll, employers can deduct up to 50%—0.44% of employee wages—capped at the Social Security wage ceiling. That sits on top of four progressive brackets starting at 5.35% and stepping sharply to 6.80% ($32,570 Single), 7.85% ($106,990), and 9.85% ($198,630).',
    researchBody:
      'Unlike neighboring Wisconsin (which terminated MN–WI reciprocity back in 2010), Minnesota still maintains active reciprocity treaties with North Dakota and Michigan via Form MWR. Note the key Twin Cities–Hudson, WI consequence: Western Wisconsin commuters working in Minneapolis–St. Paul pay Minnesota non-resident income tax AND MN Paid Leave, then reconcile via a Wisconsin resident credit.',
    withholdingForm: 'Form W-4MN (Minnesota Withholding) / Form MWR (ND & MI Reciprocity)',
    supplementalBonusNote:
      'Minnesota mandates a 6.25% flat supplemental withholding rate on bonuses and commissions paid separately from regular wages—plus 0.44% MN Paid Leave up to the SSA cap.',
    spotlightTitle: 'MN Paid Leave (0.44% Max) & the Missing MN–WI Reciprocity Treaty',
    spotlightBody: `MN Paid Leave deducts up to 0.44% up to $${taxYear === 2027 ? '192,300' : '184,500'} (max ~$${taxYear === 2027 ? '846' : '812'}/yr). Even Fargo–Moorhead commuters from North Dakota who file Form MWR to skip MN income tax still pay MN Paid Leave when physically employed in Minnesota.`,
    checkpoints: [
      {
        title: '6.25% Bonus Withholding Under-Withholds Above $33K',
        detail:
          'Because Minnesota’s 6.80%–9.85% brackets cover most full-time salaries, the statutory 6.25% supplemental rate on large bonuses or RSUs can leave a balance due on Form M1.',
      },
      {
        title: 'No Reciprocity With Wisconsin Since 2010',
        detail:
          'Hudson and River Falls, WI commuters driving into Minneapolis or St. Paul must file dual MN non-resident + WI resident returns each spring.',
      },
      {
        title: 'Zero Minneapolis or St. Paul City Wage Tax',
        detail:
          'Neither Minneapolis, St. Paul, Duluth, nor Rochester imposes a local municipal income tax on paychecks.',
      },
    ],
    benchmarkHeading: `Minnesota & Twin Cities Net Pay (${taxYear} MN Tax + Paid Leave)`,
    benchmarkCaption:
      'Calibrated to Twin Cities Fortune 500/medtech, Rochester healthcare, and Duluth regional pay bands.',
    referenceSalaries: [50000, 76000, 108000, 155000, 225000],
    referenceHourlyRates: [18, 24, 33, 46, 66],
    faqHeading: `Minnesota Paid Leave, W-4MN & Reciprocity Q&A (${taxYear})`,
    faqs: [
      {
        question: 'When did Minnesota Paid Leave paycheck deductions begin and what is the cap?',
        answer: `Minnesota Paid Leave payroll deductions began January 1, 2026. The total premium is 0.88%, with employees paying up to half (0.44%) on wages up to $${taxYear === 2027 ? '192,300' : '184,500'} (max ~$${taxYear === 2027 ? '846' : '812'}/yr).`,
      },
      {
        question: 'Does Minnesota have income tax reciprocity with Wisconsin?',
        answer:
          'No—MN–WI reciprocity ended in 2010. Minnesota currently has active reciprocity agreements ONLY with North Dakota and Michigan (Form MWR). Wisconsin residents working in Minnesota pay MN tax and claim a WI credit.',
      },
      {
        question: 'What is Minnesota’s flat withholding rate on year-end bonuses?',
        answer:
          'Minnesota Revenue sets a 6.25% flat supplemental withholding rate for bonuses paid separately from regular payroll, plus 0.44% MN Paid Leave if below the annual SSA wage ceiling.',
      },
      {
        question: 'Does Minnesota conform to federal OBBBA overtime or tip deductions?',
        answer:
          'No. Minnesota maintains fixed-date IRC conformity anchored to Federal AGI (Minn. Stat. § 290.01), so federal Schedule 1-A overtime and tip deductions do not reduce Minnesota income tax or MN Paid Leave.',
      },
    ],
    seoTitle: 'Minnesota Paycheck Calculator 2026–2027 · MN Tax & PFML',
    seoDescription:
      'Check 2026–2027 Minnesota salary and hourly take-home pay: 5.35%–9.85% MN tiers, 0.44% MN Paid Leave cap, ND/MI Form MWR reciprocity, and Pub 15-T.',
    alternateNames: ['Minneapolis Paycheck Calculator', 'Minnesota Paid Leave Tax Estimator'],
    featureList: [
      'Minnesota 5.35%–9.85% brackets & indexed standard deduction',
      '2026–2027 Minnesota Paid Leave (0.44% employee share) cap',
      'Form MWR ND/MI reciprocity & 6.25% bonus withholding',
    ],
  }),

  MS: (taxYear) => ({
    code: 'MS',
    layoutArchetype: 'rate_reform_focus',
    heroLead: `Mississippi exempts your first $10,000 of taxable income (on top of exemptions and deductions) and taxes the rest at ${taxYear === 2027 ? '3.75% in 2027' : '4.00% in 2026, stepping down to 3.75% in 2027'}.`,
    editorialKicker: 'mississippi payroll brief · $10,000 zero bracket & multi-year rate phase-down',
    editorialHeading: 'Mississippi’s $10,000 Zero Bracket & Scheduled Drop From 4.00% to 3.75%',
    researchLead: `Mississippi’s paycheck math hides an unusually generous tax-free cushion. Before a single penny of state income tax is owed, a Single worker clears a $2,300 standard deduction, a $6,000 personal exemption, AND Mississippi’s $10,000 statutory 0% bracket—shielding the first $18,300 of Single wages ($26,600 MFJ) at 0%. Every dollar above that threshold is taxed at a flat ${taxYear === 2027 ? '3.75%' : '4.00% in 2026 (stepping down to 3.75% in 2027)'}.`,
    researchBody:
      'With zero municipal city wage taxes in Jackson, Gulfport, Biloxi, or Hattiesburg—and zero mandatory state disability or paid leave payroll fees—Mississippi delivers surprisingly low effective state tax rates: a $50,000 Single earner pays barely ~2.5% effective state tax in 2026 and ~2.38% in 2027. Note the Memphis border dynamic: DeSoto County (Southaven, Olive Branch) commuters working in Tennessee pay 0% TN tax and owe full Mississippi resident tax, so set up voluntary MS withholding to avoid an April balance due.',
    withholdingForm: 'Form 89-350 (Mississippi Employee’s Withholding Exemption Certificate)',
    supplementalBonusNote:
      `Mississippi withholds supplemental bonuses at the active flat rate (${taxYear === 2027 ? '3.75%' : '4.00%'}) when paid separately from regular wages.`,
    spotlightTitle: 'DeSoto County–Memphis Commuters: Mind the TN 0% / MS Resident Gap',
    spotlightBody:
      'Tens of thousands of workers live in Olive Branch, Hernando, or Southaven, MS and commute north into Memphis, TN. Because Tennessee has 0% personal income tax, Memphis employers do not always withhold Mississippi tax automatically—making Form 89-350 voluntary MS withholding or quarterly payments essential.',
    checkpoints: [
      {
        title: 'Automatic Rate Drop Between 2026 (4.00%) and 2027 (3.75%)',
        detail:
          'Toggle between 2026 and 2027 in the workbench above to see how Mississippi’s scheduled 0.25-point statutory cut boosts annual net pay automatically.',
      },
      {
        title: '$18,300 Single / $26,600 MFJ Combined 0% Floor',
        detail:
          'Combining Mississippi’s standard deduction, personal exemption, and $10K zero bracket shields nearly $19K–$27K before state tax begins.',
      },
      {
        title: 'Memphis Commuters Must Watch MS Withholding',
        detail:
          'If your Memphis pay stub shows $0 state tax while you reside in DeSoto County, set aside 3%–4% monthly or request MS withholding from payroll.',
      },
    ],
    benchmarkHeading: `Mississippi Net Pay Benchmarks (${taxYear} ${taxYear === 2027 ? '3.75%' : '4.00%'} Above $10K)`,
    benchmarkCaption:
      'Calibrated to Jackson healthcare/government, Gulf Coast shipbuilding/hospitality, and North MS logistics pay.',
    referenceSalaries: [34000, 48000, 68000, 95000, 135000],
    referenceHourlyRates: [15, 18, 24, 34, 48],
    faqHeading: `Mississippi Rate Cut, Zero Bracket & Memphis Commuter Q&A (${taxYear})`,
    faqs: [
      {
        question: 'How much income is completely exempt from Mississippi state income tax?',
        answer:
          'A Single worker combines a $2,300 standard deduction, a $6,000 personal exemption, and Mississippi’s $10,000 0% bracket—shielding the first $18,300 of wages ($26,600 for Married Filing Jointly) at 0% state tax.',
      },
      {
        question: 'How does Mississippi’s flat rate change between 2026 and 2027?',
        answer:
          'Mississippi levies a flat 4.00% rate on taxable income above the $10,000 zero bracket in 2026, stepping down to 3.75% effective January 1, 2027 under the state’s ongoing tax reduction schedule.',
      },
      {
        question: 'If I live in Southaven or Olive Branch, MS and work in Memphis, TN, do I owe MS tax?',
        answer:
          'Yes. Mississippi taxes residents on all wages regardless of work location. Because Tennessee levies 0% income tax, you owe full Mississippi resident tax on Memphis earnings and should confirm MS withholding on your stub.',
      },
      {
        question: 'Does Mississippi conform to federal OBBBA overtime or tip deductions?',
        answer:
          'No. Mississippi defines gross income under its own statutory code (Miss. Code Ann. § 27-7-15) and does not conform to federal Schedule 1-A overtime or tip deductions.',
      },
    ],
    seoTitle: 'Mississippi Paycheck Calculator 2026–2027 · 4% / 3.75% MS',
    seoDescription:
      'Calculate 2026–2027 Mississippi salary and hourly take-home pay: 4.00%→3.75% flat MS rate, $10K zero bracket, Form 89-350, and IRS Pub 15-T tables.',
    alternateNames: ['Jackson MS Paycheck Calculator', 'Mississippi 3.75% Tax Estimator'],
    featureList: [
      'Mississippi 4.00% (2026) → 3.75% (2027) statutory rate drop',
      '$10,000 zero bracket + $6K/$12K personal exemption floor',
      'DeSoto County–Memphis commuter & Form 89-350 rules',
    ],
  }),

  MO: (taxYear) => ({
    code: 'MO',
    layoutArchetype: 'metro_local_focus',
    heroLead:
      taxYear === 2027
        ? 'Missouri retains its 4.70% top bracket in 2027 with wider $1,392 bracket steps, while Kansas City and St. Louis City levy a 1.00% earnings tax on gross wages.'
        : 'Missouri tops out at 4.70% in 2026 ($1,313 bracket steps), while Kansas City and St. Louis City levy a 1.00% earnings tax on gross wages.',
    editorialKicker: 'missouri payroll brief · indexed brackets & kc / st. louis 1% earnings tax',
    editorialHeading: 'Missouri Pay Stubs: Rapid Bracket Compression Plus Kansas City & St. Louis 1% Tax',
    researchLead:
      taxYear === 2027
        ? 'Missouri’s eight-bracket schedule stays at a 4.70% top rate in 2027 (the statutory revenue trigger did not fire), reaching 4.70% above $9,744 of taxable income with indexed $1,392 bracket steps across every filing status. Fortunately, Missouri matches the full federal standard deduction ($16,600 Single / $33,200 MFJ in 2027), keeping effective state rates moderate.'
        : 'Missouri’s eight-bracket schedule tops out at 4.70% in 2026 above $9,191 of taxable income ($1,313 bracket steps across every filing status). Fortunately, Missouri matches the full federal standard deduction ($16,100 Single / $32,200 MFJ in 2026), keeping effective state rates moderate.',
    researchBody:
      'The decisive paycheck swing in Missouri is municipal: both Kansas City and St. Louis City charge a flat 1.00% Earnings Tax on gross wages earned by city residents OR by suburban/out-of-state commuters physically working inside city limits. Cross the border into St. Louis County (Clayton, Chesterfield) or Overland Park, KS, and that 1.00% city levy vanishes completely.',
    withholdingForm: 'Form MO W-4 (Missouri Employee’s Withholding Certificate)',
    supplementalBonusNote:
      'Missouri sets a flat supplemental bonus withholding rate aligned with its 4.70% top bracket, plus 1.00% earnings tax if earned in Kansas City or St. Louis City.',
    spotlightTitle: 'St. Louis & Kansas City 1% Earnings Tax: Remote-Work Refund Rules',
    spotlightBody:
      'Non-residents working for a St. Louis City or Kansas City, MO employer who work remotely from St. Louis County, Illinois, or Kansas can claim an annual refund of the 1.00% earnings tax for days physically worked outside city limits (Form E-1R in St. Louis / Form RD-109 in Kansas City).',
    checkpoints: [
      {
        title: '1.00% Earnings Tax Applies to Gross Pay (No 401(k) Shield)',
        detail:
          'Traditional 401(k) deferrals reduce Missouri state tax, but both Kansas City and St. Louis City calculate their 1.00% earnings tax on gross compensation including 401(k) contributions.',
      },
      {
        title: 'St. Louis City vs. St. Louis County Distinction',
        detail:
          'St. Louis City is an independent jurisdiction separate from St. Louis County. Living and working in Clayton, Kirkwood, or Chesterfield carries 0% municipal earnings tax.',
      },
      {
        title: 'Non-Resident Hybrid Commuter Refund Claim',
        detail:
          'Keep an employer-signed log of work-from-home days outside KCMO or St. Louis City limits—non-residents can recover the 1% withheld on remote days.',
      },
    ],
    benchmarkHeading: `Missouri Statewide Take-Home Pay (${taxYear} 4.70% Top Rate)`,
    benchmarkCaption:
      'Shown outside KC and St. Louis City—toggle Kansas City (1.00%) or St. Louis (1.00%) in the calculator above to add city earnings tax.',
    referenceSalaries: [42000, 64000, 90000, 128000, 180000],
    referenceHourlyRates: [16, 21, 28, 40, 56],
    faqHeading: `Missouri, Kansas City & St. Louis Paycheck Q&A (${taxYear})`,
    faqs: [
      {
        question: 'Who owes the 1.00% Kansas City and St. Louis earnings tax?',
        answer:
          'All residents of Kansas City, MO or St. Louis City owe 1.00% on gross wages regardless of where they work. Non-residents owe 1.00% strictly on wages earned while physically working inside Kansas City or St. Louis City limits.',
      },
      {
        question: 'How does Missouri’s top income tax rate change from 2026 to 2027?',
        answer:
          'Per the Missouri DOR 2027 Withholding Tax Formula, the top marginal bracket stays at 4.70% in 2027 (the revenue trigger did not fire), while bracket widths expand from $1,313 to $1,392 per tier alongside the $16,600/$33,200 standard deduction.',
      },
      {
        question: 'Can suburban St. Louis or Kansas commuters get a refund of the 1% tax for WFH days?',
        answer:
          'Yes. Non-residents whose employers withheld 1.00% on all paychecks can file an annual refund form (Form E-1R for St. Louis; Form RD-109 for Kansas City) with employer verification for days worked physically outside city limits.',
      },
      {
        question: 'Does Missouri conform to federal OBBBA overtime and voluntary tip deductions?',
        answer:
          'No. Missouri begins with Federal AGI (RSMo § 143.121), so Schedule 1-A overtime and tip deductions trim federal income tax only and do not reduce Missouri state tax or the 1% KC/St. Louis earnings tax.',
      },
    ],
    seoTitle: 'Missouri Paycheck Calculator 2026–2027 · MO, KC & STL Tax',
    seoDescription:
      'Estimate 2026–2027 Missouri salary and hourly take-home pay: 4.70% MO top rate, Kansas City & St. Louis 1% earnings tax, Form MO W-4, and Pub 15-T.',
    alternateNames: ['Kansas City Paycheck Calculator', 'St. Louis Earnings Tax Estimator'],
    featureList: [
      'Missouri 4.70% top bracket with 2027 $1,392 indexed steps',
      'Kansas City & St. Louis City 1.00% earnings tax selector',
      'Non-resident remote workday refund & Form MO W-4 rules',
    ],
  }),
};
