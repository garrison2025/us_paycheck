import assert from 'node:assert/strict';
import test from 'node:test';
import {
  decodeCompareQuery,
  encodeCompareQuery,
  evaluateTotalCompOffer,
  resolveInitialCompareOffers,
} from './compare';
import { getStateFaqItems } from '../tax/stateFaq';
import { getAllStates } from '../tax/states';
import type { SupportedTaxYear } from '../tax/types';

test('evaluateTotalCompOffer stacks annual bonus at marginal rates and adds employer 401(k) match to Total Wealth', () => {
  const offer = {
    id: 'offer-tx',
    label: 'Austin TX',
    annualSalary: 120000,
    annualBonus: 20000,
    employerMatchPct: 5,
    workState: 'TX' as const,
    residenceState: 'TX' as const,
    isRelocating: true,
    localId: 'TX_NONE',
    section125Annual: 2400,
    contrib401k: 12000,
    contrib457b: 0,
  };

  const ev = evaluateTotalCompOffer(offer, 2026, 'single');

  assert.equal(ev.grossTotalCash, 140000);
  assert.equal(ev.employerMatchAnnual, 6000);
  assert.equal(ev.employeeRetirementAnnual, 12000);
  assert.ok(ev.bonusNetAfterTax > 10000 && ev.bonusNetAfterTax < 20000);
  assert.ok(ev.bonusEffectiveTaxRate > 0.25 && ev.bonusEffectiveTaxRate < 0.4);
  assert.equal(
    Number(
      (ev.totalNetCashAnnual + ev.employeeRetirementAnnual + ev.employerMatchAnnual).toFixed(2)
    ),
    ev.totalWealthAnnual
  );
  assert.ok(ev.totalNetCashAnnual > ev.baseResult.netPayAnnual);
});

test('evaluateTotalCompOffer handles zero bonus, zero match, and NYC local tax cleanly', () => {
  const ev = evaluateTotalCompOffer(
    {
      id: 'offer-nyc',
      label: 'NYC',
      annualSalary: 150000,
      annualBonus: 0,
      employerMatchPct: 0,
      workState: 'NY',
      residenceState: 'NY',
      isRelocating: true,
      localId: 'NY_NYC',
      section125Annual: 0,
      contrib401k: 0,
      contrib457b: 0,
    },
    2026,
    'single'
  );

  assert.equal(ev.bonusNetAfterTax, 0);
  assert.equal(ev.bonusEffectiveTaxRate, 0);
  assert.equal(ev.employerMatchAnnual, 0);
  assert.equal(ev.totalWealthAnnual, ev.totalNetCashAnnual);
  assert.ok(ev.combinedResult.localTaxAnnual > 5000);
});

test('resolveInitialCompareOffers pre-populates Offer A from ?a=PA deep link and falls back safely', () => {
  const paOffers = resolveInitialCompareOffers('?a=PA', 2026);
  assert.equal(paOffers.length, 2);
  assert.equal(paOffers[0].workState, 'PA');
  assert.equal(paOffers[0].residenceState, 'PA');
  assert.notEqual(paOffers[1].workState, 'PA');

  const pairOffers = resolveInitialCompareOffers('?a=CA&b=TX', 2026);
  assert.equal(pairOffers[0].workState, 'CA');
  assert.equal(pairOffers[1].workState, 'TX');

  const invalidOffers = resolveInitialCompareOffers('?a=ZZ', 2026);
  assert.equal(invalidOffers[0].workState, 'TX');
  assert.equal(invalidOffers[1].workState, 'NY');

  const pa2027Offers = resolveInitialCompareOffers('?a=PA', 2027);
  assert.equal(pa2027Offers[0].workState, 'PA');
  assert.equal(pa2027Offers[0].localId, 'PA_PHILA_RES');
  assert.notEqual(pa2027Offers[1].workState, 'PA');
});

test('getStateFaqItems returns 4 clean, state-specific statutory Q&A items for all 51 jurisdictions (50 states + DC) across 2026 & 2027', () => {
  const years: SupportedTaxYear[] = [2026, 2027];
  for (const yr of years) {
    const states = getAllStates(yr);
    assert.equal(states.length, 51);
    for (const st of states) {
      const items = getStateFaqItems(st.code, yr);
      assert.equal(items.length, 4, `${st.code} (${yr}) should return 4 FAQ items`);
      for (const item of items) {
        assert.ok(item.question.length > 20, `${st.code} question too short`);
        assert.ok(item.answer.length > 60, `${st.code} answer too short`);
        assert.ok(!item.question.includes('undefined') && !item.answer.includes('undefined'));
        assert.ok(!item.question.includes('NaN') && !item.answer.includes('NaN'));
      }
    }
  }
});

test('encodeCompareQuery / decodeCompareQuery round-trips 3 offers, rankMetric, taxYear, filingStatus, and sanitizes bad inputs', () => {
  const offers = [
    {
      id: 'offer-a',
      label: 'Offer A — Philly PA',
      annualSalary: 140000,
      annualBonus: 15000,
      employerMatchPct: 4.5,
      workState: 'PA' as const,
      residenceState: 'PA' as const,
      isRelocating: true,
      localId: 'PA_PHILA_RES',
      section125Annual: 0,
      contrib401k: 24500,
      contrib457b: 5000,
    },
    {
      id: 'offer-b',
      label: 'Offer B — NYC Commuter',
      annualSalary: 185000,
      annualBonus: 25000,
      employerMatchPct: 6,
      workState: 'NY' as const,
      residenceState: 'NJ' as const,
      isRelocating: false,
      localId: 'NJ_NONE',
      section125Annual: 3000,
      contrib401k: 0,
      contrib457b: 0,
    },
    {
      id: 'offer-c',
      label: 'Offer C — Seattle WA',
      annualSalary: 165000,
      annualBonus: 18000,
      employerMatchPct: 5,
      workState: 'WA' as const,
      residenceState: 'WA' as const,
      isRelocating: true,
      localId: 'WA_NONE',
      section125Annual: 2400,
      contrib401k: 20000,
      contrib457b: 0,
    },
  ];

  const query = encodeCompareQuery(offers, 2027, 'mfj', 'totalWealth');
  const decoded = decodeCompareQuery(query);

  assert.equal(decoded.hasParams, true);
  assert.equal(decoded.taxYear, 2027);
  assert.equal(decoded.filingStatus, 'mfj');
  assert.equal(decoded.rankMetric, 'totalWealth');
  assert.equal(decoded.offers?.length, 3);
  assert.equal(decoded.offers?.[0].localId, 'PA_PHILA_RES');
  assert.equal(decoded.offers?.[0].section125Annual, 0);
  assert.equal(decoded.offers?.[0].contrib457b, 5000);
  assert.equal(decoded.offers?.[1].isRelocating, false);
  assert.equal(decoded.offers?.[1].workState, 'NY');
  assert.equal(decoded.offers?.[1].residenceState, 'NJ');
  assert.equal(decoded.offers?.[1].contrib401k, 0);
  assert.equal(decoded.offers?.[2].workState, 'WA');

  // Deep-link ?a=PA&b=TX should NOT trigger full decodeCompareQuery
  assert.equal(decodeCompareQuery('?a=PA&b=TX').hasParams, false);

  // Over-cap 401(k) & PA conformity surface warnings/notes on evaluated offer
  const overCapPa = evaluateTotalCompOffer(
    { ...offers[0], contrib401k: 40000 },
    2026,
    'single'
  );
  assert.ok(overCapPa.combinedResult.retirementLimitWarnings.length > 0);
  assert.ok(overCapPa.combinedResult.conformityNotes.some((n) => n.includes('PA')));
});

test('evaluateTotalCompOffer isolates incremental bonus taxes from pre-tax deferrals and caps employer match at employee 401(k)', () => {
  // Commission/bonus-heavy offer where base ($20K) < pre-tax deferrals ($28.5K)
  const commissionOffer = evaluateTotalCompOffer(
    {
      id: 'offer-comm',
      label: 'Commission Role',
      annualSalary: 20000,
      annualBonus: 100000,
      employerMatchPct: 4,
      workState: 'CA',
      residenceState: 'CA',
      isRelocating: true,
      localId: 'CA_NONE',
      section125Annual: 4000,
      contrib401k: 24500,
      contrib457b: 0,
    },
    2026,
    'single'
  );
  const expectedBonusTaxDelta = Number(
    (commissionOffer.combinedResult.totalTaxesAnnual - commissionOffer.baseResult.totalTaxesAnnual).toFixed(2)
  );
  assert.equal(commissionOffer.bonusNetAfterTax, Number((100000 - expectedBonusTaxDelta).toFixed(2)));
  assert.ok(
    Math.abs(commissionOffer.bonusEffectiveTaxRate - expectedBonusTaxDelta / 100000) < 0.001,
    `Expected bonusEffectiveTaxRate ~${(expectedBonusTaxDelta / 100000).toFixed(4)}, got ${commissionOffer.bonusEffectiveTaxRate}`
  );
  // Pre-tax deferrals must NOT inflate bonus marginal tax rate above ~26%
  assert.ok(commissionOffer.bonusEffectiveTaxRate < 0.27);

  // Employer 401(k) match must be $0 when employee 401(k) contribution is $0
  const zero401k = evaluateTotalCompOffer(
    {
      id: 'offer-zero-401k',
      label: 'No 401k Contrib',
      annualSalary: 120000,
      annualBonus: 0,
      employerMatchPct: 4,
      workState: 'TX',
      residenceState: 'TX',
      isRelocating: true,
      localId: 'TX_NONE',
      section125Annual: 0,
      contrib401k: 0,
      contrib457b: 0,
    },
    2026,
    'single'
  );
  assert.equal(zero401k.employerMatchAnnual, 0);

  // Partial 401(k) contribution ($2,000 < 4% × $120K = $4,800) caps employer match at $2,000
  const partial401k = evaluateTotalCompOffer(
    {
      id: 'offer-partial-401k',
      label: 'Partial 401k',
      annualSalary: 120000,
      annualBonus: 0,
      employerMatchPct: 4,
      workState: 'TX',
      residenceState: 'TX',
      isRelocating: true,
      localId: 'TX_NONE',
      section125Annual: 0,
      contrib401k: 2000,
      contrib457b: 0,
    },
    2026,
    'single'
  );
  assert.equal(partial401k.employerMatchAnnual, 2000);
});

test('evaluateTotalCompOffer and compare URL codec support cross-state work-city local tax (workLocalId) and reject invalid resident-only workLocalId', () => {
  const withoutWorkLocal = evaluateTotalCompOffer(
    {
      id: 'offer-a',
      label: 'NJ Home / PA Work (No City)',
      annualSalary: 120000,
      annualBonus: 0,
      employerMatchPct: 4,
      workState: 'PA',
      residenceState: 'NJ',
      isRelocating: false,
      localId: 'NJ_NONE',
      section125Annual: 0,
      contrib401k: 0,
      contrib457b: 0,
    },
    2026,
    'single'
  );

  const withPhilaNonRes = evaluateTotalCompOffer(
    {
      id: 'offer-b',
      label: 'NJ Home / Philly Non-Res',
      annualSalary: 120000,
      annualBonus: 0,
      employerMatchPct: 4,
      workState: 'PA',
      residenceState: 'NJ',
      isRelocating: false,
      localId: 'NJ_NONE',
      workLocalId: 'PA_PHILA_NONRES',
      section125Annual: 0,
      contrib401k: 0,
      contrib457b: 0,
    },
    2026,
    'single'
  );

  // Effective 2026-07-15 Philadelphia Non-Resident Wage Tax is 3.425% of $120,000 = $4,110
  assert.equal(withoutWorkLocal.combinedResult.localTaxAnnual, 0);
  assert.equal(withPhilaNonRes.combinedResult.localTaxAnnual, 4110);
  assert.equal(withPhilaNonRes.combinedResult.crossStateSummary?.mode, 'reciprocity');
  assert.equal(withPhilaNonRes.combinedResult.crossStateSummary?.workLocalTaxAnnual, 4110);
  assert.equal(
    Number((withoutWorkLocal.totalNetCashAnnual - withPhilaNonRes.totalNetCashAnnual).toFixed(2)),
    4110
  );

  // Resident-only PA_PHILA_RES must be ignored as a workLocalId for a NJ commuter
  const invalidWorkLocal = evaluateTotalCompOffer(
    {
      ...withPhilaNonRes.offer,
      workLocalId: 'PA_PHILA_RES',
    },
    2026,
    'single'
  );
  assert.equal(invalidWorkLocal.combinedResult.localTaxAnnual, 0);

  // Compare URL round-trips wloc2 and strips resident-only wloc
  const encoded = encodeCompareQuery(
    [withoutWorkLocal.offer, withPhilaNonRes.offer],
    2026,
    'single',
    'netCash'
  );
  assert.match(encoded, /wloc2=PA_PHILA_NONRES/);
  const decoded = decodeCompareQuery(encoded);
  assert.equal(decoded.offers?.[0].workLocalId, undefined);
  assert.equal(decoded.offers?.[1].workLocalId, 'PA_PHILA_NONRES');

  const badQueryDecoded = decodeCompareQuery(`${encoded}&wloc1=PA_PHILA_RES`);
  assert.equal(badQueryDecoded.offers?.[0].workLocalId, undefined);
});
