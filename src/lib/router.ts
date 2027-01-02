import { getCityPageBySlug } from './tax/cityPages';
import { getStateDossierMeta } from './tax/stateDossierMeta';
import { getAllStates, getStateBySlug } from './tax/states';
import type { StateCode } from './tax/types';

export const ALL_CANONICAL_PATHS: readonly string[] = [
  '/',
  '/hourly-paycheck-calculator/',
  '/net-to-gross-calculator/',
  '/pay-stub-calculator/',
  '/1099-vs-w2-calculator/',
  '/overtime-tax-calculator/',
  '/tip-tax-calculator/',
  '/bonus-tax-calculator/',
  '/w4-calculator/',
  '/compare/',
  '/methodology/',
  '/about/',
  '/privacy/',
  '/terms/',
  '/contact/',
  ...getAllStates(2027).map((st) => `/paycheck-calculator/${st.slug}/`),
];

export type AppRoute =
  | { page: 'home'; initialMode?: 'stub' | 'verify' | 'reverse'; search?: string }
  | { page: 'hourly'; search?: string }
  | { page: 'reverse'; search?: string }
  | { page: 'paystub'; search?: string }
  | { page: 'contractor'; search?: string }
  | { page: 'state'; stateCode: StateCode; slug: string; initialMode?: 'stub' | 'verify' | 'reverse'; search?: string }
  | { page: 'overtime'; search?: string }
  | { page: 'tips'; search?: string }
  | { page: 'bonus'; search?: string }
  | { page: 'w4'; search?: string }
  | { page: 'compare'; search?: string }
  | { page: 'methodology' }
  | { page: 'about' }
  | { page: 'privacy' }
  | { page: 'terms' }
  | { page: 'contact' }
  | { page: 'not-found'; path: string };

export function parseRoute(pathname: string, search = ''): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);
  const modeParam = params.get('mode');
  const initialMode =
    modeParam === 'verify' || modeParam === 'reverse' || modeParam === 'stub'
      ? modeParam
      : undefined;

  if (clean === '/' || clean === '') {
    return { page: 'home', initialMode, search };
  }
  if (clean === '/hourly-paycheck-calculator') {
    return { page: 'hourly', search };
  }
  if (clean === '/net-to-gross-calculator') {
    return { page: 'reverse', search };
  }
  if (clean === '/pay-stub-calculator') {
    return { page: 'paystub', search };
  }
  if (clean === '/1099-vs-w2-calculator') {
    return { page: 'contractor', search };
  }
  if (clean === '/overtime-tax-calculator') {
    return { page: 'overtime', search };
  }
  if (clean === '/tip-tax-calculator') {
    return { page: 'tips', search };
  }
  if (clean === '/bonus-tax-calculator') {
    return { page: 'bonus', search };
  }
  if (clean === '/w4-calculator') {
    return { page: 'w4', search };
  }
  if (clean === '/compare') {
    return { page: 'compare', search };
  }
  if (clean === '/methodology') {
    return { page: 'methodology' };
  }
  if (clean === '/about') {
    return { page: 'about' };
  }
  if (clean === '/privacy') {
    return { page: 'privacy' };
  }
  if (clean === '/terms') {
    return { page: 'terms' };
  }
  if (clean === '/contact') {
    return { page: 'contact' };
  }

  const stateMatch = clean.match(/^\/paycheck-calculator\/([a-z-]+)$/i);
  if (stateMatch) {
    const found = getStateBySlug(stateMatch[1], 2027);
    if (found) {
      return { page: 'state', stateCode: found.code, slug: found.slug, initialMode, search };
    }
    const foundCity = getCityPageBySlug(stateMatch[1]);
    if (foundCity) {
      const parentState = getAllStates(2027).find((st) => st.code === foundCity.stateCode)!;
      const mergedParams = new URLSearchParams(search);
      if (!mergedParams.has('loc')) {
        mergedParams.set('loc', foundCity.localId);
      }
      const qs = mergedParams.toString();
      return {
        page: 'state',
        stateCode: foundCity.stateCode,
        slug: parentState.slug,
        initialMode,
        search: qs ? `?${qs}` : '',
      };
    }
  }

  return { page: 'not-found', path: pathname };
}

export interface SeoMeta {
  title: string;
  description: string;
  canonicalPath: string;
  robots?: string;
  breadcrumbs: Array<{ name: string; path: string }>;
}

export function getSeoMetaForRoute(route: AppRoute): SeoMeta {
  switch (route.page) {
    case 'home':
      return {
        title: 'US Paycheck Calculator (2027) – Salary & Hourly Net Pay',
        description:
          'Calculate 2027 US take-home pay for salary and hourly wages with IRS Pub 15-T withholding, annual tax, pay stub checks, and state rules where available.',
        canonicalPath: '/',
        breadcrumbs: [{ name: 'Home', path: '/' }],
      };
    case 'state': {
      const state = getStateBySlug(route.slug, 2027)!;
      const dossier = getStateDossierMeta(state.code);
      const title = dossier.seoTitle.replace(/2026(?:–2027| and 2027| & 2027)?/g, '2027');
      const description =
        state.status === 'verified'
          ? dossier.seoDescription
          : dossier.seoDescription.replace(/2026–2027/g, 'verified 2026');
      return {
        title:
          state.status === 'verified'
            ? title
            : `${state.code === 'DC' ? 'Washington DC' : state.name} Paycheck Calculator 2027 – ${state.code} Payroll Guide`,
        description,
        canonicalPath: `/paycheck-calculator/${state.slug}/`,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: `${state.name} Paycheck Calculator`, path: `/paycheck-calculator/${state.slug}/` },
        ],
      };
    }
    case 'hourly':
      return {
        title: 'Hourly Paycheck Calculator (2027) – Wage & Overtime',
        description:
          'Calculate 2027 US hourly take-home pay with 1.5x and 2.0x overtime, weekly or biweekly paychecks, FICA, and state rules where available.',
        canonicalPath: '/hourly-paycheck-calculator/',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Hourly Paycheck Calculator', path: '/hourly-paycheck-calculator/' },
        ],
      };
    case 'reverse':
      return {
        title: 'Net-to-Gross Paycheck Calculator (2027) – Reverse Tax',
        description:
          'Reverse-calculate the exact 2027 gross salary needed for your target annual or biweekly net take-home pay for supported US jurisdictions.',
        canonicalPath: '/net-to-gross-calculator/',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Net-to-Gross Salary Calculator', path: '/net-to-gross-calculator/' },
        ],
      };
    case 'paystub':
      return {
        title: 'Pay Stub Calculator & Verifier (2027) – Check Net Pay',
        description:
          'Verify your actual 2027 pay stub line by line, diagnose W-4, FICA, HSA, and state withholding variances, and print an itemized stub preview.',
        canonicalPath: '/pay-stub-calculator/',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Pay Stub Calculator & Verifier', path: '/pay-stub-calculator/' },
        ],
      };
    case 'contractor':
      return {
        title: '1099 vs. W-2 Tax Calculator (2027) – SE Tax & QBI',
        description:
          'Compare 1099 independent contractor vs. W-2 employee take-home pay for 2027 with 15.3% SE tax, 20% QBI, Solo 401(k), and break-even rate solver.',
        canonicalPath: '/1099-vs-w2-calculator/',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: '1099 vs. W-2 Tax Calculator', path: '/1099-vs-w2-calculator/' },
        ],
      };
    case 'overtime':
      return {
        title: 'Overtime Tax Calculator (2027) – No Tax on Overtime',
        description:
          'Calculate federal No Tax on Overtime savings under OBBBA & IRS Notice 2025-69 (W-2 Box 12 Code TT or 1.5x/2.0x pay), Schedule 1-A phase-out, and state rules.',
        canonicalPath: '/overtime-tax-calculator/',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Overtime Tax Calculator', path: '/overtime-tax-calculator/' },
        ],
      };
    case 'tips':
      return {
        title: 'No Tax on Tips Calculator (2027) – Tip Tax Deduction',
        description:
          'Estimate federal tax savings under the OBBBA No Tax on Tips deduction ($25K cap) with qualified occupation checks, voluntary tips rules, MAGI cap, and FICA.',
        canonicalPath: '/tip-tax-calculator/',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'No Tax on Tips Calculator', path: '/tip-tax-calculator/' },
        ],
      };
    case 'bonus':
      return {
        title: 'Bonus Tax Calculator (2027) – 22% Flat vs. Aggregate',
        description:
          'Compare IRS Pub 15 supplemental bonus withholding (22% flat, 37% over $1M, and Aggregate method) with precondition checks, YTD FICA caps, and refund impact.',
        canonicalPath: '/bonus-tax-calculator/',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Bonus Tax Calculator', path: '/bonus-tax-calculator/' },
        ],
      };
    case 'w4':
      return {
        title: 'W-4 Withholding Calculator (2027) – Refund & Step 4(c)',
        description:
          'Calculate 2027 IRS Form W-4 Step 3, 4(a), 4(b), and 4(c) entries with Pub 15-T payroll math to forecast April refunds, bonus gaps, and break-even tax.',
        canonicalPath: '/w4-calculator/',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'W-4 Withholding Calculator', path: '/w4-calculator/' },
        ],
      };
    case 'compare':
      return {
        title: 'Job Offer & Relocation Salary Calculator – State Comparison',
        description:
          'Compare up to 3 job offers across supported US states: take-home pay, bonus tax, 401(k)/457(b), employer match, reciprocity forms, and dual-state credits.',
        canonicalPath: '/compare/',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Job Offer & Relocation Comparison', path: '/compare/' },
        ],
      };
    case 'methodology':
      return {
        title: '2027 Federal Tax Brackets & IRS Pub 15-T Methodology',
        description:
          'Inspect 2027 IRS Rev. Proc. 2026-35 tax brackets, 401(k) limits, SSA wage bases, Pub 15-T rules, and our 50-state + DC reciprocity registry.',
        canonicalPath: '/methodology/',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'IRS Tax Tables & Methodology', path: '/methodology/' },
        ],
      };
    case 'about':
      return {
        title: 'About US Paycheck Studio – Local-First Tax Engineering',
        description:
          'Learn how US Paycheck Studio builds browser-local 2027 payroll and annual tax models verified against official IRS, SSA, and state revenue tables.',
        canonicalPath: '/about/',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'About', path: '/about/' },
        ],
      };
    case 'privacy':
      return {
        title: 'Privacy Policy – Zero Salary Telemetry | US Paycheck Studio',
        description:
          'All salary, tax, YTD, and deduction calculations execute strictly inside your browser with zero backend storage and zero financial telemetry.',
        canonicalPath: '/privacy/',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Privacy Policy', path: '/privacy/' },
        ],
      };
    case 'terms':
      return {
        title: 'Terms of Use & Tax Disclaimer – US Paycheck Studio',
        description:
          'Read the terms of use, educational estimate disclaimer, local-only processing policy, and verification-hold rules for US Paycheck Studio.',
        canonicalPath: '/terms/',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Terms of Use', path: '/terms/' },
        ],
      };
    case 'contact':
      return {
        title: 'Contact & Tax Rule Corrections – US Paycheck Studio',
        description:
          'Submit official IRS, SSA, or state payroll tax table corrections, source citation updates, or technical feedback for US Paycheck Studio.',
        canonicalPath: '/contact/',
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Contact & Corrections', path: '/contact/' },
        ],
      };
    case 'not-found':
      return {
        title: 'Page Not Found (404) – US Paycheck Studio',
        description:
          'The requested paycheck calculator URL could not be found. Browse our 2027 US Paycheck Calculator, all 50 state + DC calculators, and specialized tools.',
        canonicalPath: '/',
        robots: 'noindex, nofollow',
        breadcrumbs: [{ name: 'Home', path: '/' }],
      };
  }
}

function getRouteStructuredMetadata(route: AppRoute): {
  appName: string;
  alternateNames: string[];
  featureList: string[];
} {
  switch (route.page) {
    case 'home':
      return {
        appName: 'US Paycheck Calculator — US Paycheck Studio',
        alternateNames: [
          'US Paycheck Studio',
          'Take-Home Pay Calculator',
          'Salary and Hourly Paycheck Estimator',
          'Pay Stub Verification & Net-to-Gross Calculator',
        ],
        featureList: [
          'Dual IRS Pub 15-T payroll withholding and annual tax liability engines',
          '2027 federal tax brackets and state coverage by jurisdiction',
          'Salary, hourly overtime, reverse net-to-gross, and pay stub verification modes',
          'Multi-state reciprocity agreements, dual-state resident tax credits, and 26-period schedule',
        ],
      };
    case 'hourly':
      return {
        appName: 'Hourly Paycheck Calculator — US Paycheck Studio',
        alternateNames: ['Hourly Wage Take-Home Calculator', 'Biweekly Hourly Paycheck Estimator'],
        featureList: [
          'Hourly to weekly, biweekly, semi-monthly, and annual net pay conversion',
          '1.5x FLSA time-and-a-half and 2.0x double-time overtime payroll math',
          '2027 Federal, FICA, HSA, 401(k), and 50-state + DC tax tables',
        ],
      };
    case 'reverse':
      return {
        appName: 'Net-to-Gross Paycheck Calculator — US Paycheck Studio',
        alternateNames: ['Reverse Paycheck Calculator', 'Gross-Up Salary Calculator'],
        featureList: [
          'Monotonic binary search reverse solver with under $0.05 round-trip error',
          'Annual or per-paycheck net target to required gross salary across 50 states + DC',
          'Supports coupled 401(k) percentages, HSA, and Social Security wage cap transitions',
        ],
      };
    case 'paystub':
      return {
        appName: 'Pay Stub Calculator & Withholding Verifier — US Paycheck Studio',
        alternateNames: ['Real Pay Stub Checker', 'Paycheck Variance Diagnostic Tool'],
        featureList: [
          'Actual vs. expected pay stub reconciliation for ADP, Workday, and Gusto checks',
          'Diagnoses W-4 Step 2, Section 125 vs. 401(k) FICA, CA/NJ HSA add-backs, and YTD caps',
          'Printable itemized pay stub preview and 26-period annual cashflow calendar',
        ],
      };
    case 'contractor':
      return {
        appName: '1099 vs. W-2 Tax Calculator — US Paycheck Studio',
        alternateNames: ['Self-Employed vs W-2 Calculator', 'Independent Contractor Tax & Rate Parity Calculator'],
        featureList: [
          'Schedule SE 15.3% self-employment tax (92.35% net earnings) with SS wage cap',
          '50% SE tax adjustment, Section 199A 20% QBI deduction with SSTB phase-out, and Solo 401(k)',
          'Quarterly Form 1040-ES payments and exact break-even 1099 rate parity solver',
        ],
      };
    case 'state': {
      const state = getStateBySlug(route.slug, 2027)!;
      const dossier = getStateDossierMeta(state.code);
      return {
        appName: `${state.primaryKeyword} — US Paycheck Studio`,
        alternateNames: [
          `${state.name} Paycheck Calculator`,
          ...dossier.alternateNames,
        ],
        featureList:
          state.status === 'verified'
            ? dossier.featureList
            : [
                `Verified 2026 ${state.name} paycheck and annual tax calculations`,
                `${state.name} 2027 gross pay benchmarks and withholding forms`,
                `2027 ${state.code} state tax table updates pending official publication`,
              ],
      };
    }
    case 'overtime':
      return {
        appName: 'Overtime Tax Calculator (No Tax on Overtime) — US Paycheck Studio',
        alternateNames: ['OBBBA Overtime Tax Calculator', 'No Tax on Overtime Estimator', 'W-2 Box 12 Code TT Calculator'],
        featureList: [
          'FLSA Section 7 qualified 0.5x overtime premium extraction (1.5x, 2.0x, or Box 12 TT)',
          'Schedule 1-A $12,500 / $25,000 cap and MAGI phase-out calculation',
          'FICA payroll tax impact and 50-state + DC OBBBA conformity check',
        ],
      };
    case 'tips':
      return {
        appName: 'No Tax on Tips Calculator — US Paycheck Studio',
        alternateNames: ['OBBBA Tip Tax Calculator', 'Qualified Tips Deduction Estimator'],
        featureList: [
          'OBBBA $25,000 annual qualified voluntary tip deduction calculation',
          'Qualified occupation, voluntary tip, and Schedule C net income cap checks',
          'MAGI phase-out, FICA continuation, and 50-state + DC conformity check',
        ],
      };
    case 'bonus':
      return {
        appName: 'Bonus Tax Calculator (22% Flat vs. Aggregate) — US Paycheck Studio',
        alternateNames: ['Supplemental Wage Tax Calculator', 'Bonus Paycheck Withholding Calculator'],
        featureList: [
          'IRS Pub 15 22% Flat vs. Aggregate method comparison with 3 precondition checks',
          '37% mandatory federal withholding tier above $1M YTD supplemental wages',
          'YTD Social Security / Additional Medicare caps and year-end refund projection',
        ],
      };
    case 'w4':
      return {
        appName: 'W-4 Withholding Calculator — US Paycheck Studio',
        alternateNames: ['IRS Form W-4 Calculator', 'Tax Withholding & Refund Estimator'],
        featureList: [
          'Exact 2027 IRS Form W-4 Step 2(c), Step 3, Step 4(a), 4(b), and 4(c) calibration',
          'Pub 15-T payroll withholding vs. Rev. Proc. 2026-35 Form 1040 annual liability reconciliation',
          'Bonus 22% withholding gap adjustment, $2,300 Child Tax Credit phase-out, and mid-year paycheck planning',
        ],
      };
    case 'compare':
      return {
        appName: 'Job Offer & Relocation Salary Calculator — US Paycheck Studio',
        alternateNames: ['State-to-State Salary Comparison Calculator', 'Total Compensation Offer Compare'],
        featureList: [
          'Side-by-side comparison of up to 3 job offers across supported US states',
          'Marginal bonus tax, employer 401(k) match, and independent 401(k)/457(b) pools',
          'Interstate reciprocity exemption forms, dual-state resident tax credits, and work-state PFML situs',
        ],
      };
    case 'methodology':
      return {
        appName: '2027 IRS Tax Tables & Methodology — US Paycheck Studio',
        alternateNames: ['Federal Income Tax Brackets', '2027 Federal Tax Brackets', 'IRS Pub 15-T Reference'],
        featureList: [
          'Official IRS Rev. Proc. 2025-32 (2026) and Rev. Proc. 2026-35 (2027) tax brackets',
          'SSA wage base, 401(k)/457(b) limits, 50-state + DC registry, and US Reciprocity Matrix',
        ],
      };
    case 'about':
      return {
        appName: 'About US Paycheck Studio',
        alternateNames: ['US Paycheck Studio Engineering'],
        featureList: ['Local-first deterministic payroll and annual tax computation'],
      };
    case 'privacy':
      return {
        appName: 'US Paycheck Studio Privacy Policy',
        alternateNames: ['Zero Salary Telemetry Paycheck Calculator'],
        featureList: ['100% browser-local tax computation with zero external data transmission'],
      };
    case 'terms':
      return {
        appName: 'US Paycheck Studio Terms of Use',
        alternateNames: ['US Paycheck Studio Tax Disclaimer'],
        featureList: ['Educational payroll estimation terms and verification-hold policy'],
      };
    case 'contact':
      return {
        appName: 'Contact US Paycheck Studio',
        alternateNames: ['US Paycheck Studio Rule Corrections'],
        featureList: ['Official tax rule update reporting and technical feedback channel'],
      };
    case 'not-found':
      return {
        appName: 'US Paycheck Studio',
        alternateNames: ['US Paycheck Calculator'],
        featureList: ['2027 US paycheck and state tax calculators'],
      };
  }
}

export function buildJsonLdGraph(route: AppRoute, origin: string) {
  const meta = getSeoMetaForRoute(route);
  const structured = getRouteStructuredMetadata(route);
  const canonicalUrl = `${origin}${meta.canonicalPath}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: structured.appName,
        alternateName: structured.alternateNames,
        url: canonicalUrl,
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'All',
        description: meta.description,
        featureList: structured.featureList,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: meta.breadcrumbs.map((b, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: b.name,
          item: `${origin}${b.path}`,
        })),
      },
    ],
  };
}

/**
 * Updates document title, meta description, OpenGraph, Twitter cards, canonical URL,
 * and WebApplication + BreadcrumbList JSON-LD.
 * Intentionally omits deprecated FAQPage rich-snippet markup per V1.3 SEO specification.
 */
export function applyDocumentSeo(route: AppRoute): void {
  const meta = getSeoMetaForRoute(route);
  document.title = meta.title;

  const setMeta = (selector: string, attrName: 'name' | 'property', key: string, content: string) => {
    let el = document.querySelector(selector);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attrName, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  const origin = window.location.origin;
  const canonicalUrl = `${origin}${meta.canonicalPath}`;
  const ogImageUrl = `${origin}/og-card.png`;

  setMeta('meta[name="description"]', 'name', 'description', meta.description);
  setMeta('meta[name="robots"]', 'name', 'robots', meta.robots ?? 'index, follow');
  setMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
  setMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
  setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  setMeta('meta[property="og:image"]', 'property', 'og:image', ogImageUrl);
  setMeta('meta[property="og:image:alt"]', 'property', 'og:image:alt', meta.title);
  setMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);
  setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', ogImageUrl);

  if (route.page === 'not-found') {
    document.querySelector('link[rel="canonical"]')?.remove();
    document.getElementById('studio-jsonld')?.remove();
    return;
  }

  let canonicalEl = document.querySelector('link[rel="canonical"]');
  if (!canonicalEl) {
    canonicalEl = document.createElement('link');
    canonicalEl.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalEl);
  }
  canonicalEl.setAttribute('href', canonicalUrl);

  let jsonLdScript = document.getElementById('studio-jsonld') as HTMLScriptElement | null;
  if (!jsonLdScript) {
    jsonLdScript = document.createElement('script');
    jsonLdScript.id = 'studio-jsonld';
    jsonLdScript.type = 'application/ld+json';
    document.head.appendChild(jsonLdScript);
  }
  jsonLdScript.textContent = JSON.stringify(buildJsonLdGraph(route, origin));
}
