import type { StateCode } from './types';

export interface CityLandingPageConfig {
  slug: string;
  cityName: string;
  shortName: string;
  stateCode: StateCode;
  localId: string;
  primaryKeyword: string;
  seoTitle: string;
  seoDescription: string;
  editorialKicker: string;
  heroLead: string;
  alternateNames: string[];
  featureList: string[];
  searchKeywords: string;
}

export const CITY_LANDING_PAGES: readonly CityLandingPageConfig[] = [
  {
    slug: 'nyc',
    cityName: 'New York City (NYC)',
    shortName: 'NYC, NY',
    stateCode: 'NY',
    localId: 'NY_NYC',
    primaryKeyword: 'NYC Paycheck Calculator',
    seoTitle: 'NYC Paycheck Calculator 2026–2027 · NY + City Tax & PFL',
    seoDescription:
      'Calculate 2026–2027 New York City take-home pay with NYC 3.078%–3.876% resident tax, NY state brackets, NY PFL/SDI, FICA, and IRS Pub 15-T withholding.',
    editorialKicker: 'new york city payroll brief · nyc 3.078%–3.876% resident tax & ny pfl',
    heroLead:
      'Model all five boroughs (Manhattan, Brooklyn, Queens, Bronx, Staten Island) with progressive NYC resident brackets, NY state income tax, NY PFL/SDI, and Pub 15-T.',
    alternateNames: [
      'New York City Paycheck Calculator',
      'NYC Take-Home Pay Calculator',
      'Manhattan & Brooklyn Salary Estimator',
    ],
    featureList: [
      'NYC 4-bracket progressive resident tax (3.078%–3.876%) on top of NY state tax',
      'NY Paid Family Leave (PFL) & statutory SDI payroll deductions',
      'NYC 4.25% + NY 11.70% supplemental bonus withholding and IRS Pub 15-T',
    ],
    searchKeywords:
      'nyc new york city manhattan brooklyn queens bronx staten island local resident tax it-2104',
  },
  {
    slug: 'philadelphia',
    cityName: 'Philadelphia',
    shortName: 'Philadelphia, PA',
    stateCode: 'PA',
    localId: 'PA_PHILA_RES',
    primaryKeyword: 'Philadelphia Paycheck Calculator',
    seoTitle: 'Philadelphia Paycheck Calculator 2026–2027 · Wage Tax',
    seoDescription:
      'Calculate 2026–2027 Philadelphia take-home pay with 3.74%/3.735% resident and 3.43%/3.425% non-resident wage tax, 3.07% PA flat tax, and IRS Pub 15-T.',
    editorialKicker: 'philadelphia payroll brief · mid-year wage tax shift & 3.07% pa flat tax',
    heroLead:
      'Calculate Philadelphia resident (3.74% → 3.735% on Jul 1, 2026) and commuter non-resident (3.43% → 3.425%) wage taxes alongside PA’s 3.07% flat state tax.',
    alternateNames: [
      'Philly Wage Tax Calculator',
      'Philadelphia Take-Home Pay Calculator',
      'Philadelphia Resident & Non-Resident Paycheck Estimator',
    ],
    featureList: [
      'Date-versioned Philadelphia Wage Tax (Jul 1, 2026 rate step-down)',
      'Resident vs. NJ/DE/suburban commuter non-resident wage tax toggle',
      'PA 3.07% flat tax, non-deductible 401(k) state base, and NJ REV-419 reciprocity',
    ],
    searchKeywords:
      'philadelphia philly pa wage tax resident nonresident commuter july 2026 rev-419',
  },
  {
    slug: 'detroit',
    cityName: 'Detroit',
    shortName: 'Detroit, MI',
    stateCode: 'MI',
    localId: 'MI_DETROIT_RES',
    primaryKeyword: 'Detroit Paycheck Calculator',
    seoTitle: 'Detroit Paycheck Calculator 2026–2027 · 2.40% City Tax',
    seoDescription:
      'Estimate 2026–2027 Detroit salary and hourly take-home pay with 2.40% resident or 1.20% non-resident city tax, 4.25% Michigan flat tax, and Pub 15-T.',
    editorialKicker: 'detroit payroll brief · 2.40% resident / 1.20% non-resident city tax',
    heroLead:
      'Compare Detroit’s 2.40% resident and 1.20% non-resident municipal income tax alongside Michigan’s 4.25% flat state income tax and Form MI-W4 exemptions.',
    alternateNames: [
      'Detroit City Tax Paycheck Calculator',
      'Detroit Take-Home Pay Estimator',
      'Michigan & Detroit Wage Calculator',
    ],
    featureList: [
      'Detroit 2.40% resident and 1.20% non-resident municipal income tax toggle',
      'Michigan 4.25% flat state tax and personal exemption modeling',
      'IRS Pub 15-T federal withholding and FICA wage cap tracking',
    ],
    searchKeywords: 'detroit michigan mi city income tax 2.40 1.20 resident nonresident mi-w4',
  },
  {
    slug: 'baltimore',
    cityName: 'Baltimore',
    shortName: 'Baltimore, MD',
    stateCode: 'MD',
    localId: 'MD_BALTIMORE_CITY',
    primaryKeyword: 'Baltimore Paycheck Calculator',
    seoTitle: 'Baltimore Paycheck Calculator 2026–2027 · 3.20% MD Tax',
    seoDescription:
      'Calculate 2026–2027 Baltimore City take-home pay with 3.20% local piggyback tax, Maryland progressive brackets, FICA caps, and IRS Pub 15-T withholding.',
    editorialKicker: 'baltimore city payroll brief · 3.20% local piggyback tax & form mw507',
    heroLead:
      'Account for Baltimore City’s 3.20% local piggyback income tax stacked directly on Maryland’s progressive state brackets, plus DC/VA/PA reciprocity checks.',
    alternateNames: [
      'Baltimore City Take-Home Pay Calculator',
      'Baltimore MD Local Tax Estimator',
      'Maryland Baltimore Paycheck Calculator',
    ],
    featureList: [
      'Baltimore City 3.20% county/city piggyback tax on Maryland taxable income',
      'Maryland progressive state brackets and Form MW507 withholding baseline',
      'DC, VA, PA, and WV commuter reciprocity rules and IRS Pub 15-T math',
    ],
    searchKeywords: 'baltimore city maryland md piggyback local tax 3.20 mw507',
  },
  {
    slug: 'columbus',
    cityName: 'Columbus',
    shortName: 'Columbus, OH',
    stateCode: 'OH',
    localId: 'OH_COLUMBUS',
    primaryKeyword: 'Columbus Paycheck Calculator',
    seoTitle: 'Columbus Paycheck Calculator 2026–2027 · 2.50% OH Tax',
    seoDescription:
      'Estimate 2026–2027 Columbus, Ohio salary and hourly take-home pay with 2.50% municipal income tax, Ohio 2.75% flat tax, FICA, and IRS Pub 15-T tables.',
    editorialKicker: 'columbus ohio payroll brief · 2.50% municipal wage tax & 2.75% oh flat tax',
    heroLead:
      'Calculate Columbus’s 2.50% municipal income tax on gross qualifying wages alongside Ohio’s 2.75% flat state rate above $26,050 and border-state reciprocity.',
    alternateNames: [
      'Columbus Ohio Paycheck Calculator',
      'Columbus City Tax Estimator',
      'Franklin County OH Take-Home Pay Calculator',
    ],
    featureList: [
      'Columbus 2.50% municipal income tax applied on workplace/resident wages',
      'Ohio 2.75% flat state income tax with $26,050 zero-tax floor',
      'OH reciprocity with IN, KY, MI, PA, and WV plus IRS Pub 15-T withholding',
    ],
    searchKeywords: 'columbus ohio oh city municipal tax 2.50 franklin county it-4',
  },
  {
    slug: 'cleveland',
    cityName: 'Cleveland',
    shortName: 'Cleveland, OH',
    stateCode: 'OH',
    localId: 'OH_CLEVELAND',
    primaryKeyword: 'Cleveland Paycheck Calculator',
    seoTitle: 'Cleveland Paycheck Calculator 2026–2027 · 2.50% OH Tax',
    seoDescription:
      'Calculate 2026–2027 Cleveland, Ohio salary and hourly take-home pay with 2.50% city income tax, Ohio 2.75% flat tax, FICA caps, and IRS Pub 15-T math.',
    editorialKicker: 'cleveland ohio payroll brief · 2.50% cca municipal tax & 2.75% oh flat tax',
    heroLead:
      'Estimate Cleveland take-home pay with the 2.50% CCA municipal income tax, Ohio’s 2.75% flat state income tax above $26,050, FICA, and 401(k)/HSA deductions.',
    alternateNames: [
      'Cleveland Ohio Paycheck Calculator',
      'Cleveland CCA City Tax Estimator',
      'Cuyahoga County OH Net Pay Calculator',
    ],
    featureList: [
      'Cleveland 2.50% municipal wage tax (CCA) alongside Ohio state tax',
      'Ohio 2.75% flat rate with $26,050 zero-tax threshold and Form IT 4',
      'Full 26-period paycheck schedule, W-4 verification, and FICA cap tracking',
    ],
    searchKeywords: 'cleveland ohio oh cca city tax 2.50 cuyahoga county it-4',
  },
  {
    slug: 'cincinnati',
    cityName: 'Cincinnati',
    shortName: 'Cincinnati, OH',
    stateCode: 'OH',
    localId: 'OH_CINCINNATI',
    primaryKeyword: 'Cincinnati Paycheck Calculator',
    seoTitle: 'Cincinnati Paycheck Calculator 2026–2027 · 1.80% Tax',
    seoDescription:
      'Estimate 2026–2027 Cincinnati, Ohio salary and hourly net pay with 1.80% city income tax, Ohio 2.75% flat tax, KY/IN reciprocity, and IRS Pub 15-T.',
    editorialKicker: 'cincinnati ohio payroll brief · 1.80% city earnings tax & ky/in commuters',
    heroLead:
      'Model Cincinnati’s 1.80% municipal income tax alongside Ohio’s 2.75% flat state tax—plus Northern Kentucky and Indiana cross-border reciprocity rules.',
    alternateNames: [
      'Cincinnati Ohio Paycheck Calculator',
      'Cincinnati 1.80% City Tax Estimator',
      'Greater Cincinnati Take-Home Pay Calculator',
    ],
    featureList: [
      'Cincinnati 1.80% municipal wage tax on qualifying gross compensation',
      'Ohio 2.75% flat state rate and KY/IN cross-river commuter reciprocity',
      'Pre-tax 401(k), HSA, FICA wage caps, and IRS Pub 15-T withholding',
    ],
    searchKeywords: 'cincinnati ohio oh city tax 1.80 hamilton county kentucky commuter',
  },
  {
    slug: 'portland',
    cityName: 'Portland',
    shortName: 'Portland, OR',
    stateCode: 'OR',
    localId: 'OR_PORTLAND_METRO',
    primaryKeyword: 'Portland Paycheck Calculator',
    seoTitle: 'Portland Paycheck Calculator 2026–2027 · OR Metro Tax',
    seoDescription:
      'Calculate 2026–2027 Portland, Oregon take-home pay with Oregon brackets, Paid Leave Oregon, Metro SHS 1.0% and Multnomah PFA surtaxes, and Pub 15-T.',
    editorialKicker: 'portland oregon payroll brief · metro shs, multnomah pfa & paid leave oregon',
    heroLead:
      'Calculate Portland & Multnomah County take-home pay with Oregon’s 4.75%–9.90% brackets, Paid Leave Oregon, Statewide Transit Tax, and Metro SHS/PFA surtaxes.',
    alternateNames: [
      'Portland Oregon Paycheck Calculator',
      'Multnomah County PFA & Metro SHS Tax Calculator',
      'Portland OR Take-Home Pay Estimator',
    ],
    featureList: [
      'Portland Metro SHS (1.0%) and Multnomah County PFA (1.5%/3.0%) high-earner surtaxes',
      'Oregon 4.75%–9.90% brackets, Paid Leave Oregon, and Statewide Transit Tax',
      'WA/OR cross-Columbia commuter comparison and IRS Pub 15-T withholding',
    ],
    searchKeywords:
      'portland oregon or multnomah county metro shs pfa preschool for all paid leave oregon',
  },
  {
    slug: 'kansas-city',
    cityName: 'Kansas City',
    shortName: 'Kansas City, MO',
    stateCode: 'MO',
    localId: 'MO_KC',
    primaryKeyword: 'Kansas City Paycheck Calculator',
    seoTitle: 'Kansas City Paycheck Calculator 2026–2027 · 1% E-Tax',
    seoDescription:
      'Calculate 2026–2027 Kansas City, MO salary and hourly take-home pay with the 1.00% KC earnings tax, Missouri income tax brackets, FICA, and Pub 15-T.',
    editorialKicker: 'kansas city mo payroll brief · 1.00% earnings tax & missouri brackets',
    heroLead:
      'Factor in Kansas City’s 1.00% municipal earnings tax (resident and workplace) on top of Missouri’s income tax brackets, FICA caps, and IRS Pub 15-T.',
    alternateNames: [
      'Kansas City MO Paycheck Calculator',
      'KC 1% Earnings Tax Calculator',
      'Kansas City Take-Home Pay Estimator',
    ],
    featureList: [
      'Kansas City 1.00% municipal earnings tax on gross wages',
      'Missouri progressive state brackets and Form MO W-4 baseline',
      'KS/MO metro commuter dual-state credit modeling and IRS Pub 15-T',
    ],
    searchKeywords: 'kansas city kc missouri mo 1% earnings tax e-tax local wage tax',
  },
  {
    slug: 'st-louis',
    cityName: 'St. Louis',
    shortName: 'St. Louis, MO',
    stateCode: 'MO',
    localId: 'MO_STL',
    primaryKeyword: 'St. Louis Paycheck Calculator',
    seoTitle: 'St. Louis Paycheck Calculator 2026–2027 · 1% City Tax',
    seoDescription:
      'Estimate 2026–2027 St. Louis, MO salary and hourly take-home pay with the 1.00% St. Louis earnings tax, Missouri brackets, FICA, and IRS Pub 15-T.',
    editorialKicker: 'st. louis mo payroll brief · 1.00% city earnings tax & missouri withholding',
    heroLead:
      'Calculate St. Louis City’s 1.00% earnings tax alongside Missouri state income tax, FICA payroll caps, pre-tax 401(k)/HSA deferrals, and Pub 15-T.',
    alternateNames: [
      'St. Louis MO Paycheck Calculator',
      'Saint Louis 1% Earnings Tax Calculator',
      'STL Take-Home Pay Estimator',
    ],
    featureList: [
      'St. Louis City 1.00% earnings tax for residents and in-city workers',
      'Missouri state income tax brackets and Form MO W-4 baseline',
      'IL/MO cross-river commuter modeling and IRS Pub 15-T withholding',
    ],
    searchKeywords: 'st louis saint louis stl missouri mo 1% city earnings tax',
  },
  {
    slug: 'louisville',
    cityName: 'Louisville',
    shortName: 'Louisville, KY',
    stateCode: 'KY',
    localId: 'KY_LOUISVILLE',
    primaryKeyword: 'Louisville Paycheck Calculator',
    seoTitle: 'Louisville Paycheck Calculator 2026–2027 · 2.20% Tax',
    seoDescription:
      'Calculate 2026–2027 Louisville, KY salary and hourly net pay with 2.20% Jefferson County occupational tax, 3.50% Kentucky flat tax, and IRS Pub 15-T.',
    editorialKicker: 'louisville ky payroll brief · 2.20% jefferson county tax & 3.50% ky flat tax',
    heroLead:
      'Model Louisville/Jefferson County’s 2.20% resident (1.45% non-resident) occupational tax alongside Kentucky’s 3.50% flat state income tax and IN/OH reciprocity.',
    alternateNames: [
      'Louisville KY Paycheck Calculator',
      'Jefferson County Occupational Tax Calculator',
      'Louisville Take-Home Pay Estimator',
    ],
    featureList: [
      'Louisville/Jefferson County 2.20% resident & 1.45% non-resident occupational tax',
      'Kentucky 3.50% flat state income tax (reduced for 2026) and Form K-4',
      'Southern Indiana & Ohio commuter reciprocity plus IRS Pub 15-T math',
    ],
    searchKeywords:
      'louisville jefferson county kentucky ky occupational tax 2.20 1.45 flat 3.50',
  },
  {
    slug: 'indianapolis',
    cityName: 'Indianapolis',
    shortName: 'Indianapolis, IN',
    stateCode: 'IN',
    localId: 'IN_MARION',
    primaryKeyword: 'Indianapolis Paycheck Calculator',
    seoTitle: 'Indianapolis Paycheck Calculator 2026–2027 · Marion LIT',
    seoDescription:
      'Calculate 2026–2027 Indianapolis salary and hourly take-home pay with 2.02% Marion County local income tax, 2.90% Indiana flat tax, and IRS Pub 15-T.',
    editorialKicker: 'indianapolis payroll brief · 2.02% marion county lit & 2.90% in flat tax',
    heroLead:
      'Calculate Indianapolis take-home pay with Marion County’s 2.02% local income tax (LIT) stacked on Indiana’s 2.90% flat state income tax and Form WH-4.',
    alternateNames: [
      'Indianapolis IN Paycheck Calculator',
      'Marion County Local Income Tax Calculator',
      'Indy Take-Home Pay Estimator',
    ],
    featureList: [
      'Marion County 2.02% Local Income Tax (LIT) plus surrounding county switcher',
      'Indiana 2.90% flat state tax and Form WH-4 exemption modeling',
      'IRS Pub 15-T withholding, FICA caps, and 26-period paycheck calendar',
    ],
    searchKeywords: 'indianapolis indy marion county indiana in lit local income tax 2.02 wh-4',
  },
];

const CITY_BY_SLUG = new Map<string, CityLandingPageConfig>(
  CITY_LANDING_PAGES.map((city) => [city.slug.toLowerCase(), city])
);

export function getCityPageBySlug(slug: string | undefined): CityLandingPageConfig | undefined {
  if (!slug) return undefined;
  return CITY_BY_SLUG.get(slug.toLowerCase());
}

export function getCityPagesForState(stateCode: StateCode): CityLandingPageConfig[] {
  return CITY_LANDING_PAGES.filter((city) => city.stateCode === stateCode);
}
