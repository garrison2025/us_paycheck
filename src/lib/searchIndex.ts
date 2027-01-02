import { CITY_LANDING_PAGES } from './tax/cityPages';
import { getLocalOptionsForState } from './tax/locals';
import { getStateDossierMeta } from './tax/stateDossierMeta';
import { getAllStates } from './tax/states';
import type { StateCode, StateTaxRules, SupportedTaxYear } from './tax/types';

export interface StudioSearchEntry {
  id: string;
  title: string;
  subtitle: string;
  category: 'State' | 'Local Tax' | 'Policy Tool' | 'Reference';
  path: string;
  stateCode?: StateCode;
  localId?: string;
  keywords: string;
}

/**
 * Shared state-directory matcher used by both Header navigation dropdowns and the HomePage
 * 50-state + DC matrix. Supports state names, abbreviations, cities/localities, mandatory
 * payroll insurance programs (e.g., CASDI, WA Cares, PFML), and state withholding forms (e.g., DE 4).
 */
export function matchesStateDirectoryQuery(
  state: StateTaxRules,
  rawQuery: string,
  year: SupportedTaxYear = 2027
): boolean {
  const normalized = rawQuery.trim().toLowerCase();
  if (!normalized) return true;

  void year;
  const dossier = getStateDossierMeta(state.code);
  const localNames = getLocalOptionsForState(state.code)
    .filter((opt) => opt.type !== 'none')
    .map((opt) => opt.label);
  const programText = state.mandatoryPrograms.map(
    (p) => `${p.name} ${p.shortLabel} ${p.shortLabel.replace(/\s+/g, '')} ${p.id} ${p.id.replace(/_/g, '')}`
  );
  const compactForm = dossier.withholdingForm.replace(/[\s-]+/g, '');

  const haystack = [
    state.name,
    state.code,
    state.slug,
    state.summaryNote,
    dossier.editorialKicker,
    dossier.withholdingForm,
    compactForm,
    dossier.heroLead,
    ...dossier.alternateNames,
    ...localNames,
    ...programText,
  ]
    .join(' ')
    .toLowerCase();

  const tokens = normalized.split(/\s+/).filter(Boolean);
  return tokens.every((tok) => haystack.includes(tok));
}

export function buildStudioSearchCatalog(): StudioSearchEntry[] {
  const states = getAllStates(2027);

  const toolEntries: StudioSearchEntry[] = [
    {
      id: 'tool-contractor',
      title: '1099 vs. W-2 Tax & Take-Home Calculator',
      subtitle: 'Schedule SE 15.3%, § 199A QBI, Solo 401(k) & Break-Even Rate',
      category: 'Policy Tool',
      path: '/1099-vs-w2-calculator/',
      keywords:
        '1099 w2 w-2 self employed contractor freelance schedule se qbi 199a solo 401k quarterly 1040-es break even',
    },
    {
      id: 'tool-hourly',
      title: 'Hourly Paycheck Calculator (2027)',
      subtitle: 'Hourly wage to biweekly net pay + 1.5× / 2.0× overtime',
      category: 'Policy Tool',
      path: '/hourly-paycheck-calculator/',
      keywords: 'hourly wage paycheck overtime 1.5x 2x biweekly 2080 hours time and a half',
    },
    {
      id: 'tool-reverse',
      title: 'Net-to-Gross Salary Calculator',
      subtitle: 'Reverse solver: target take-home pay to required gross salary',
      category: 'Policy Tool',
      path: '/net-to-gross-calculator/',
      keywords: 'net to gross reverse salary gross up take home target negotiation',
    },
    {
      id: 'tool-paystub',
      title: 'Pay Stub Calculator & Withholding Verifier',
      subtitle: 'Audit real pay stubs, diagnose W-4/FICA/HSA variances & print',
      category: 'Policy Tool',
      path: '/pay-stub-calculator/',
      keywords:
        'pay stub paystub verify real paycheck difference mismatch w-4 adp workday gusto diagnostic hsa',
    },
    {
      id: 'tool-overtime',
      title: 'OBBBA Overtime Tax Calculator',
      subtitle: 'Notice 2025-69 · Schedule 1-A FLSA qualified premium',
      category: 'Policy Tool',
      path: '/overtime-tax-calculator/',
      keywords: 'overtime obbba flsa schedule 1-a box 12 code tt no tax on overtime georgia',
    },
    {
      id: 'tool-tips',
      title: 'No Tax on Tips Calculator',
      subtitle: 'IRS Final Regs · $25K cap & FICA breakdown',
      category: 'Policy Tool',
      path: '/tip-tax-calculator/',
      keywords: 'tips gratuity hospitality server obbba 25000 cap fica',
    },
    {
      id: 'tool-bonus',
      title: 'Bonus Tax Calculator (22% vs. Aggregate)',
      subtitle: 'IRS Pub 15 · Supplemental withholding & $1M 37% tier',
      category: 'Policy Tool',
      path: '/bonus-tax-calculator/',
      keywords: 'bonus supplemental 22% 37% aggregate rsu commission severance pto payout refund',
    },
    {
      id: 'tool-w4',
      title: 'W-4 Withholding & Refund Calculator (2027)',
      subtitle: 'IRS Form W-4 Step 2(c), Step 3 & Step 4(c) extra withholding planner',
      category: 'Policy Tool',
      path: '/w4-calculator/',
      keywords:
        'w-4 w4 withholding calculator refund tax bill step 2c step 3 step 4a 4b 4c child tax credit pub 15-t safe harbor',
    },
    {
      id: 'tool-compare',
      title: 'Multi-Offer & Cross-State Compare',
      subtitle: 'Compare up to 3 job offers & relocation net pay',
      category: 'Policy Tool',
      path: '/compare/',
      keywords: 'compare job offers relocation cross state 401k 457b salary',
    },
    {
      id: 'tool-roth-catchup',
      title: 'SECURE 2.0 Mandatory Roth Catch-Up (Age 50+)',
      subtitle: '2026–2027 401(k) catch-up & high-earner Roth routing ($150K/$155K)',
      category: 'Policy Tool',
      path: '/#scenario=y=2027&st=TX&fs=single&freq=biweekly&sal=180000&k401=37250&age=age60to63&rothc=1',
      keywords:
        'roth catch up catchup catch-up secure 2.0 603 401k 403b age 50 60 63 super catchup notice 2026-66 high earner after tax',
    },
    {
      id: 'ref-methodology',
      title: '2027 IRS Tax Tables & Methodology',
      subtitle: 'Rev. Proc. 2025-32, 2026-35, HSA limits & reciprocity matrix',
      category: 'Reference',
      path: '/methodology/',
      keywords:
        'irs tables methodology rev proc 2025-32 2026-35 brackets standard deduction fica hsa reciprocity roth secure 2.0 603 catch-up 401k',
    },
  ];

  const statesByCode = new Map(states.map((st) => [st.code, st]));
  const cityEntries: StudioSearchEntry[] = CITY_LANDING_PAGES.map((city) => {
    const parentState = statesByCode.get(city.stateCode);
    const parentSlug = parentState?.slug ?? city.stateCode.toLowerCase();
    return {
      id:
        city.slug === 'nyc'
          ? 'local-nyc'
          : city.slug === 'philadelphia'
            ? 'local-philly'
            : `city-${city.slug}`,
      title: `${city.primaryKeyword} (${city.shortName})`,
      subtitle: city.featureList[0],
      category: 'Local Tax',
      path: `/paycheck-calculator/${parentSlug}/`,
      stateCode: city.stateCode,
      localId: city.localId,
      keywords: `${city.cityName} ${city.slug} ${city.searchKeywords}`,
    };
  });

  const localEntries: StudioSearchEntry[] = [
    ...cityEntries,
    {
      id: 'local-ca-sdi',
      title: 'California SDI (1.40% Uncapped) & HSA Add-Back',
      subtitle: 'CA progressive brackets · Form DE 4 · 1.40% uncapped SDI & HSA add-back',
      category: 'Local Tax',
      path: '/paycheck-calculator/california/',
      stateCode: 'CA',
      keywords:
        'california ca sdi casdi disability 1.40 1.30 uncapped san francisco los angeles de 4 de4 form de 4 hsa add back',
    },
    {
      id: 'local-wa-cares',
      title: 'Washington WA Cares (0.58%) & PFML',
      subtitle: '0% income tax + mandatory WA payroll insurance',
      category: 'Local Tax',
      path: '/paycheck-calculator/washington/',
      stateCode: 'WA',
      keywords: 'washington wa seattle cares pfml 0.58 payroll insurance no income tax',
    },
    {
      id: 'local-md-county',
      title: 'Maryland County Piggyback Taxes',
      subtitle: 'Montgomery, Baltimore, Howard counties (up to 3.30%)',
      category: 'Local Tax',
      path: '/paycheck-calculator/maryland/',
      stateCode: 'MD',
      keywords: 'maryland md montgomery baltimore howard county local tax 3.30 mw507',
    },
  ];

  const stateEntries: StudioSearchEntry[] = states.map((st) => {
    const dossier = getStateDossierMeta(st.code);
    const localNames = getLocalOptionsForState(st.code)
      .filter((opt) => opt.type !== 'none')
      .map((opt) => opt.label);
    const programText = st.mandatoryPrograms.map(
      (p) => `${p.name} ${p.shortLabel} ${p.shortLabel.replace(/\s+/g, '')}`
    );
    const compactForm = dossier.withholdingForm.replace(/[\s-]+/g, '');
    return {
      id: `state-${st.code.toLowerCase()}`,
      title: `${st.name} (${st.code}) Paycheck Calculator`,
      subtitle:
        st.taxType === 'none'
          ? st.code === 'WA'
            ? '0% State Income Tax · WA Cares & PFML'
            : '0% State Income Tax · Federal + FICA only'
          : st.taxType === 'flat' && st.flatRate
            ? `Flat ${(st.flatRate * 100).toFixed(2)}% State Income Tax`
            : 'Progressive State Brackets & Payroll Rules',
      category: 'State',
      path: `/paycheck-calculator/${st.slug}/`,
      stateCode: st.code,
      keywords: [
        st.name,
        st.code,
        st.slug,
        st.taxType,
        dossier.withholdingForm,
        compactForm,
        ...dossier.alternateNames,
        ...localNames,
        ...programText,
        st.code === 'CA' || st.code === 'NJ' ? 'hsa add back non-conforming' : '',
        'state paycheck calculator',
      ]
        .filter(Boolean)
        .join(' '),
    };
  });

  return [...toolEntries, ...localEntries, ...stateEntries];
}

function matchesSearchToken(haystack: string, tok: string): boolean {
  if (tok.length <= 2 || /^\d+$/.test(tok)) {
    const escaped = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(haystack);
  }
  return haystack.includes(tok);
}

export function searchStudioCatalog(
  query: string,
  catalog: StudioSearchEntry[] = buildStudioSearchCatalog(),
  limit = 8
): StudioSearchEntry[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return catalog.slice(0, limit);
  }
  const tokens = normalized.split(/\s+/).filter(Boolean);
  const scored: Array<{ entry: StudioSearchEntry; score: number }> = [];

  for (const entry of catalog) {
    const titleLower = entry.title.toLowerCase();
    const haystack = `${titleLower} ${entry.subtitle.toLowerCase()} ${entry.category.toLowerCase()} ${entry.keywords.toLowerCase()}`;
    if (!tokens.every((tok) => matchesSearchToken(haystack, tok))) continue;

    let score = 0;
    if (entry.stateCode && entry.stateCode.toLowerCase() === normalized) score += 100;
    if (titleLower.startsWith(normalized)) score += 60;
    else if (titleLower.includes(normalized)) score += 35;
    if (tokens.length > 1 && haystack.includes(normalized)) score += 40;
    if (entry.category === 'Policy Tool') score += 12;
    if (entry.category === 'Local Tax') score += 8;
    scored.push({ entry, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.entry);
}
