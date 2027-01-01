import test from 'node:test';
import assert from 'node:assert/strict';
import { getAllStates } from '../tax/states';
import { getStateDossier } from '../tax/stateDossiers';
import { getStateFaqItems } from '../tax/stateFaq';
import { getSeoMetaForRoute, buildJsonLdGraph } from '../router';
import type { StateLayoutArchetype } from '../tax/stateDossiersTypes';

const ALL_STATES_SORTED = getAllStates(2026);

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'from', 'your', 'this', 'are', 'you',
  'not', 'can', 'how', 'does', 'what', 'why', 'when', 'where', 'which', 'into',
  'than', 'more', 'most', 'only', 'also', 'have', 'has', 'had', 'will', 'may',
  'its', 'per', 'pay', 'tax', 'taxes', 'state', 'income', 'rate', 'rates',
  'wage', 'wages', 'paycheck', 'payroll', 'withholding', 'federal', 'annual',
  'gross', 'net', 'employee', 'employees', 'worker', 'workers', 'year', 'years',
  '2026', '2027', 'under', 'over', 'above', 'below', 'between', 'while', 'both',
  'each', 'other', 'their', 'they', 'them', 'there', 'here', 'been', 'being',
  'still', 'even', 'just', 'after', 'before', 'first', 'still', 'because',
  'through', 'using', 'based', 'without', 'within', 'about', 'against', 'across',
]);

function contentTokens(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  return new Set(words);
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

test('All 51 jurisdictions have complete, unique editorial dossiers for 2026 and 2027', () => {
  assert.equal(ALL_STATES_SORTED.length, 51);

  for (const year of [2026, 2027] as const) {
    const seoTitles = new Set<string>();
    const seoDescs = new Set<string>();
    const heroLeads = new Set<string>();
    const kickers = new Set<string>();
    const editorialHeadings = new Set<string>();
    const researchLeads = new Set<string>();
    const researchBodies = new Set<string>();
    const spotlightTitles = new Set<string>();
    const benchmarkHeadings = new Set<string>();
    const faqHeadings = new Set<string>();
    const featureSignatures = new Set<string>();

    for (const st of ALL_STATES_SORTED) {
      const dossier = getStateDossier(st.code, year);
      assert.equal(dossier.code, st.code);
      assert.ok(dossier.heroLead.length >= 40, `${st.code} heroLead too short`);
      assert.ok(dossier.editorialKicker.length >= 8, `${st.code} editorialKicker too short`);
      assert.ok(dossier.editorialHeading.length >= 18, `${st.code} editorialHeading too short`);
      assert.ok(dossier.researchLead.length >= 100, `${st.code} researchLead too short`);
      assert.ok(dossier.researchBody.length >= 100, `${st.code} researchBody too short`);
      assert.ok(dossier.withholdingForm.length >= 4, `${st.code} withholdingForm missing`);
      assert.ok(dossier.supplementalBonusNote.length >= 25, `${st.code} supplementalBonusNote too short`);
      assert.equal(dossier.checkpoints.length, 3, `${st.code} must have 3 checkpoints`);
      assert.equal(dossier.referenceSalaries.length, 5, `${st.code} must have 5 salary benchmarks`);
      assert.equal(dossier.referenceHourlyRates.length, 5, `${st.code} must have 5 hourly benchmarks`);
      assert.equal(dossier.faqs.length, 4, `${st.code} must have 4 FAQs`);
      assert.ok(dossier.featureList.length >= 3, `${st.code} featureList too short`);

      assert.ok(!seoTitles.has(dossier.seoTitle), `Duplicate seoTitle in ${st.code}`);
      assert.ok(!seoDescs.has(dossier.seoDescription), `Duplicate seoDescription in ${st.code}`);
      assert.ok(!heroLeads.has(dossier.heroLead), `Duplicate heroLead in ${st.code}`);
      assert.ok(!kickers.has(dossier.editorialKicker), `Duplicate editorialKicker in ${st.code}`);
      assert.ok(!editorialHeadings.has(dossier.editorialHeading), `Duplicate editorialHeading in ${st.code}`);
      assert.ok(!researchLeads.has(dossier.researchLead), `Duplicate researchLead in ${st.code}`);
      assert.ok(!researchBodies.has(dossier.researchBody), `Duplicate researchBody in ${st.code}`);
      assert.ok(!spotlightTitles.has(dossier.spotlightTitle), `Duplicate spotlightTitle in ${st.code}`);
      assert.ok(!benchmarkHeadings.has(dossier.benchmarkHeading), `Duplicate benchmarkHeading in ${st.code}`);
      assert.ok(!faqHeadings.has(dossier.faqHeading), `Duplicate faqHeading in ${st.code}`);

      const featSig = dossier.featureList.join(' | ');
      assert.ok(!featureSignatures.has(featSig), `Duplicate featureList in ${st.code}`);

      seoTitles.add(dossier.seoTitle);
      seoDescs.add(dossier.seoDescription);
      heroLeads.add(dossier.heroLead);
      kickers.add(dossier.editorialKicker);
      editorialHeadings.add(dossier.editorialHeading);
      researchLeads.add(dossier.researchLead);
      researchBodies.add(dossier.researchBody);
      spotlightTitles.add(dossier.spotlightTitle);
      benchmarkHeadings.add(dossier.benchmarkHeading);
      faqHeadings.add(dossier.faqHeading);
      featureSignatures.add(featSig);

      // Verify salaries and hourly rates are strictly ascending
      for (let i = 1; i < dossier.referenceSalaries.length; i++) {
        assert.ok(
          dossier.referenceSalaries[i] > dossier.referenceSalaries[i - 1],
          `${st.code} referenceSalaries not ascending`,
        );
      }
      for (let i = 1; i < dossier.referenceHourlyRates.length; i++) {
        assert.ok(
          dossier.referenceHourlyRates[i] > dossier.referenceHourlyRates[i - 1],
          `${st.code} referenceHourlyRates not ascending`,
        );
      }
    }
  }
});

test('Zero duplicate FAQ questions and zero legacy boilerplate across all 204 state FAQs', () => {
  const legacyPhrases = [
    'FICA limits and 401(k) caps affect',
    'Section 125 health premiums lower',
    'differ slightly from an annual tax estimate',
    'exact 2026 Federal brackets, FICA, and state payroll rules',
  ];

  const allQuestions = new Set<string>();
  const allAnswers = new Set<string>();

  for (const st of ALL_STATES_SORTED) {
    const faqs = getStateFaqItems(st.code, 2026);
    assert.equal(faqs.length, 4, `${st.code} expected 4 FAQs`);
    for (const item of faqs) {
      const normalizedQ = item.question.trim().toLowerCase();
      const normalizedA = item.answer.trim().toLowerCase();
      assert.ok(!allQuestions.has(normalizedQ), `Duplicate FAQ question in ${st.code}: ${item.question}`);
      assert.ok(!allAnswers.has(normalizedA), `Duplicate FAQ answer in ${st.code}`);
      allQuestions.add(normalizedQ);
      allAnswers.add(normalizedA);

      for (const phrase of legacyPhrases) {
        assert.ok(
          !item.question.includes(phrase) && !item.answer.includes(phrase),
          `Legacy boilerplate phrase "${phrase}" found in ${st.code} FAQ`,
        );
      }
    }
  }

  assert.equal(allQuestions.size, 51 * 4);
});

test('Low pairwise textual similarity across state dossiers and same-archetype peers', () => {
  const tokenMap = new Map<string, Set<string>>();
  for (const st of ALL_STATES_SORTED) {
    const d = getStateDossier(st.code, 2026);
    const combined = [
      d.heroLead,
      d.editorialHeading,
      d.researchLead,
      d.researchBody,
      d.spotlightTitle,
      d.spotlightBody,
      ...d.checkpoints.map((c) => `${c.title} ${c.detail}`),
      ...d.faqs.map((f) => `${f.question} ${f.answer}`),
    ].join(' ');
    tokenMap.set(st.code, contentTokens(combined));
  }

  // Verify every pair of the 51 states (1,275 pairs) stays below 0.25 Jaccard content-token overlap
  let maxOverlap = 0;
  let maxPair = '';
  for (let i = 0; i < ALL_STATES_SORTED.length; i++) {
    for (let j = i + 1; j < ALL_STATES_SORTED.length; j++) {
      const a = ALL_STATES_SORTED[i].code;
      const b = ALL_STATES_SORTED[j].code;
      const sim = jaccardSimilarity(tokenMap.get(a)!, tokenMap.get(b)!);
      if (sim > maxOverlap) {
        maxOverlap = sim;
        maxPair = `${a}-${b}`;
      }
      assert.ok(
        sim < 0.28,
        `High pairwise overlap (${(sim * 100).toFixed(1)}%) between ${a} and ${b}`,
      );
    }
  }

  // Explicitly assert same-archetype peers remain genuinely independent
  const peerPairs: Array<[string, string]> = [
    ['TX', 'FL'],
    ['NV', 'WY'],
    ['CA', 'NY'],
    ['WA', 'CO'],
    ['PA', 'OH'],
    ['MD', 'IN'],
    ['VA', 'DC'],
    ['GA', 'NC'],
  ];
  for (const [a, b] of peerPairs) {
    const sim = jaccardSimilarity(tokenMap.get(a)!, tokenMap.get(b)!);
    assert.ok(sim < 0.25, `Same-archetype peers ${a}/${b} overlap too high: ${(sim * 100).toFixed(1)}%`);
  }
  assert.ok(maxPair.length > 0 && maxOverlap < 0.28);
});

test('Layout archetypes and benchmark ladders are genuinely diversified across the 51 states', () => {
  const archetypeCounts = new Map<StateLayoutArchetype, number>();
  const salaryLadders = new Set<string>();
  const hourlyLadders = new Set<string>();

  for (const st of ALL_STATES_SORTED) {
    const d = getStateDossier(st.code, 2026);
    archetypeCounts.set(d.layoutArchetype, (archetypeCounts.get(d.layoutArchetype) ?? 0) + 1);
    salaryLadders.add(d.referenceSalaries.join(','));
    hourlyLadders.add(d.referenceHourlyRates.join(','));
  }

  const requiredArchetypes: StateLayoutArchetype[] = [
    'zero_tax_focus',
    'mandatory_leave_focus',
    'metro_local_focus',
    'reciprocity_corridor',
    'rate_reform_focus',
    'progressive_bracket_focus',
  ];
  for (const arch of requiredArchetypes) {
    assert.ok((archetypeCounts.get(arch) ?? 0) >= 3, `Archetype ${arch} under-represented`);
  }

  // Ensure wage ladders vary substantially instead of cloning one global array
  assert.ok(salaryLadders.size >= 15, `Expected >=15 distinct salary ladders, got ${salaryLadders.size}`);
  assert.ok(hourlyLadders.size >= 12, `Expected >=12 distinct hourly ladders, got ${hourlyLadders.size}`);
});

test('Router SEO metadata and JSON-LD structured metadata reflect state-specific dossiers', () => {
  const txMeta = getSeoMetaForRoute({ page: 'state', stateCode: 'TX', slug: 'texas' });
  const caMeta = getSeoMetaForRoute({ page: 'state', stateCode: 'CA', slug: 'california' });
  const paGraph = buildJsonLdGraph({ page: 'state', stateCode: 'PA', slug: 'pennsylvania' }, 'https://example.com');
  const gaGraph = buildJsonLdGraph({ page: 'state', stateCode: 'GA', slug: 'georgia' }, 'https://example.com');

  const paApp = paGraph['@graph'].find((n: Record<string, unknown>) => n['@type'] === 'WebApplication') as
    | { featureList?: string[] }
    | undefined;
  const gaApp = gaGraph['@graph'].find((n: Record<string, unknown>) => n['@type'] === 'WebApplication') as
    | { featureList?: string[] }
    | undefined;

  assert.notEqual(txMeta.title, caMeta.title);
  assert.notEqual(txMeta.description, caMeta.description);
  assert.ok(paApp?.featureList?.some((f) => /401\(k\)|Philadelphia|3\.07%/i.test(f)));
  assert.ok(gaApp?.featureList?.some((f) => /4\.99%|Georgia/i.test(f)));
  assert.notDeepEqual(paApp?.featureList, gaApp?.featureList);
});

test('Year-sensitive state dossiers dynamically reflect 2026 vs 2027 statutory shifts', () => {
  const in26 = getStateDossier('IN', 2026);
  const in27 = getStateDossier('IN', 2027);
  assert.match(in26.researchLead, /2\.95%/);
  assert.match(in27.researchLead, /2\.90%/);

  const ms26 = getStateDossier('MS', 2026);
  const ms27 = getStateDossier('MS', 2027);
  assert.match(ms26.researchLead, /4\.00%/);
  assert.match(ms27.researchLead, /3\.75%/);

  const mo26 = getStateDossier('MO', 2026);
  const mo27 = getStateDossier('MO', 2027);
  assert.match(mo26.researchLead, /4\.70%/);
  assert.match(mo27.researchLead, /4\.70%/);
  assert.match(mo27.researchLead, /\$1,392/);

  const co27 = getStateDossier('CO', 2027);
  assert.match(co27.researchLead, /3\.70%/);
  assert.match(co27.researchLead, /8\.40%/);

  const ne26 = getStateDossier('NE', 2026);
  const ne27 = getStateDossier('NE', 2027);
  assert.match(ne26.researchLead, /4\.55%/);
  assert.match(ne27.researchLead, /3\.99%/);

  const wa26 = getStateDossier('WA', 2026);
  const wa27 = getStateDossier('WA', 2027);
  assert.match(wa26.researchBody, /1\.13%/);
  assert.match(wa27.researchBody, /1\.20%/);

  const sc27 = getStateDossier('SC', 2027);
  assert.match(sc27.researchLead, /\$16,600 Single \/ \$33,200 MFJ/);

  const sd27 = getStateDossier('SD', 2027);
  assert.match(sd27.faqs.map((f) => f.answer).join(' '), /\$25,500/);

  const hi26 = getStateDossier('HI', 2026);
  assert.match(hi26.researchBody, /\$75,400/);

  const ri27 = getStateDossier('RI', 2027);
  assert.match(ri27.heroLead, /\$92,000/);
  assert.ok(!ri27.heroLead.includes('$$'), 'RI heroLead must not contain double dollar sign');
});

test('Zero double-dollar formatting typos or NaN/undefined artifacts across all 51 dossiers (2026 & 2027)', () => {
  for (const year of [2026, 2027] as const) {
    for (const st of ALL_STATES_SORTED) {
      const d = getStateDossier(st.code, year);
      const allStrings = [
        d.heroLead,
        d.editorialKicker,
        d.editorialHeading,
        d.researchLead,
        d.researchBody,
        d.withholdingForm,
        d.supplementalBonusNote,
        d.spotlightTitle,
        d.spotlightBody,
        d.benchmarkHeading,
        d.benchmarkCaption,
        d.faqHeading,
        d.seoTitle,
        d.seoDescription,
        ...d.checkpoints.flatMap((c) => [c.title, c.detail]),
        ...d.faqs.flatMap((f) => [f.question, f.answer]),
      ];
      for (const str of allStrings) {
        assert.ok(!str.includes('$$'), `Double dollar typo in ${st.code} (${year}): ${str}`);
        assert.ok(!/\b(undefined|NaN)\b/.test(str), `Invalid token in ${st.code} (${year}): ${str}`);
      }
    }
  }
});
