import { calculateAnnualTaxLiability } from './engines';
import { createDefaultPaycheckInput, round2 } from './helpers';
import { checkCrossStateScope } from '../tax/conformity';
import { getLocalOptionsForState, getWorkLocalOptionsForState } from '../tax/locals';
import { getAllStates, getStateRules, isStateVerifiedForYear } from '../tax/states';
import type { FilingStatus, PaycheckEngineResult, StateCode, SupportedTaxYear } from '../tax/types';

export interface TotalCompOfferInput {
  id: string;
  label: string;
  annualSalary: number;
  annualBonus: number;
  employerMatchPct: number; // e.g., 4 means 4% of base salary matched into 401(k)
  workState: StateCode;
  residenceState: StateCode;
  isRelocating: boolean;
  localId: string;
  workLocalId?: string;
  section125Annual: number;
  contrib401k: number;
  contrib457b: number;
}

export interface TotalCompOfferEvaluation {
  offer: TotalCompOfferInput;
  effectiveState: StateCode;
  scope: ReturnType<typeof checkCrossStateScope>;
  baseResult: PaycheckEngineResult;
  combinedResult: PaycheckEngineResult;
  grossTotalCash: number;
  bonusNetAfterTax: number;
  bonusEffectiveTaxRate: number;
  employerMatchAnnual: number;
  employeeRetirementAnnual: number;
  totalNetCashAnnual: number;
  totalWealthAnnual: number; // Total Net Cash + Employee Retirement + Employer 401(k) Match
}

/**
 * Evaluates a complete job offer including base salary, annual bonus (stacked at
 * true marginal federal/FICA/state/local/mandatory rates), employee retirement deferrals,
 * and employer 401(k) match into Total Net Cash & Total Comp Wealth Value.
 */
export function evaluateTotalCompOffer(
  offer: TotalCompOfferInput,
  taxYear: SupportedTaxYear,
  filingStatus: FilingStatus
): TotalCompOfferEvaluation {
  const scope = checkCrossStateScope(offer.workState, offer.residenceState, offer.isRelocating);
  const effectiveState = offer.isRelocating ? offer.workState : offer.residenceState;
  const workStateCode =
    !offer.isRelocating && offer.workState !== offer.residenceState ? offer.workState : undefined;
  const validWorkLocals = workStateCode ? getWorkLocalOptionsForState(workStateCode) : [];
  const resolvedWorkLocalId =
    workStateCode &&
    offer.workLocalId &&
    validWorkLocals.some((opt) => opt.id === offer.workLocalId) &&
    !offer.workLocalId.endsWith('_NONE')
      ? offer.workLocalId
      : undefined;
  const safeBase = Math.max(0, Number.isFinite(offer.annualSalary) ? offer.annualSalary : 0);
  const safeBonus = Math.max(0, Number.isFinite(offer.annualBonus) ? offer.annualBonus : 0);
  const safeMatchPct = Math.max(
    0,
    Math.min(25, Number.isFinite(offer.employerMatchPct) ? offer.employerMatchPct : 0)
  );

  const baseInput = createDefaultPaycheckInput({
    taxYear,
    payDate: taxYear === 2027 ? '2027-02-15' : '2026-07-15',
    stateCode: effectiveState,
    workStateCode,
    localId: offer.localId,
    workLocalId: resolvedWorkLocalId,
    filingStatus,
    payFrequency: 'biweekly',
    annualSalary: safeBase,
    section125Annual: offer.section125Annual,
    retirement401k403b: { annualContribution: offer.contrib401k, ytdAmount: 0 },
    retirement457b: { annualContribution: offer.contrib457b, ytdAmount: 0 },
  });

  const baseResult = calculateAnnualTaxLiability(baseInput);
  const combinedResult =
    safeBonus > 0
      ? calculateAnnualTaxLiability({
          ...baseInput,
          annualSalary: safeBase + safeBonus,
        })
      : baseResult;

  const grossTotalCash = round2(safeBase + safeBonus);
  const totalNetCashAnnual = combinedResult.netPayAnnual;
  const bonusMarginalTaxAnnual =
    safeBonus > 0
      ? round2(Math.max(0, combinedResult.totalTaxesAnnual - baseResult.totalTaxesAnnual))
      : 0;
  const bonusNetAfterTax =
    safeBonus > 0 ? round2(Math.max(0, safeBonus - bonusMarginalTaxAnnual)) : 0;
  const bonusEffectiveTaxRate =
    safeBonus > 0
      ? Number(Math.max(0, Math.min(1, bonusMarginalTaxAnnual / safeBonus)).toFixed(4))
      : 0;

  const employeeRetirementAnnual = round2(
    combinedResult.preTax401kAnnual + combinedResult.preTax457bAnnual
  );
  const maxScheduledEmployerMatch = round2(safeBase * (safeMatchPct / 100));
  const employerMatchAnnual = round2(
    Math.min(combinedResult.preTax401kAnnual, maxScheduledEmployerMatch)
  );
  const totalWealthAnnual = round2(
    totalNetCashAnnual + employeeRetirementAnnual + employerMatchAnnual
  );

  return {
    offer,
    effectiveState,
    scope,
    baseResult,
    combinedResult,
    grossTotalCash,
    bonusNetAfterTax,
    bonusEffectiveTaxRate,
    employerMatchAnnual,
    employeeRetirementAnnual,
    totalNetCashAnnual,
    totalWealthAnnual,
  };
}

const VALID_STATE_CODES = new Set<string>(getAllStates(2027).map((s) => s.code));

const VALID_FILING_STATUSES: ReadonlySet<string> = new Set<FilingStatus>([
  'single',
  'mfj',
  'mfs',
  'hoh',
]);

function parseBounded(raw: string | null, min: number, max: number): number | undefined {
  if (raw === null || raw.trim() === '') return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n)) return undefined;
  return Math.min(max, Math.max(min, n));
}

export interface DecodedCompareQuery {
  hasParams: boolean;
  taxYear?: SupportedTaxYear;
  filingStatus?: FilingStatus;
  rankMetric?: 'netCash' | 'totalWealth';
  offers?: TotalCompOfferInput[];
}

/**
 * Encodes a 2–3 offer comparison configuration into a compact browser-local query string.
 */
export function encodeCompareQuery(
  offers: TotalCompOfferInput[],
  taxYear: SupportedTaxYear,
  filingStatus: FilingStatus,
  rankMetric: 'netCash' | 'totalWealth'
): string {
  const params = new URLSearchParams();
  params.set('y', String(taxYear));
  params.set('fs', filingStatus);
  params.set('rk', rankMetric === 'totalWealth' ? 'wealth' : 'cash');
  const capped = offers.slice(0, 3);
  params.set('n', String(capped.length));
  capped.forEach((offer, idx) => {
    const k = idx + 1;
    params.set(`l${k}`, offer.label.slice(0, 60));
    params.set(`s${k}`, String(Math.round(Math.max(0, offer.annualSalary))));
    params.set(`b${k}`, String(Math.round(Math.max(0, offer.annualBonus))));
    params.set(`m${k}`, String(Math.round(Math.max(0, Math.min(25, offer.employerMatchPct)) * 100) / 100));
    params.set(`w${k}`, offer.workState);
    params.set(`r${k}`, offer.residenceState);
    params.set(`rel${k}`, offer.isRelocating ? '1' : '0');
    params.set(`loc${k}`, offer.localId);
    if (!offer.isRelocating && offer.workState !== offer.residenceState && offer.workLocalId) {
      params.set(`wloc${k}`, offer.workLocalId);
    }
    params.set(`s125_${k}`, String(Math.round(Math.max(0, offer.section125Annual))));
    params.set(`k401_${k}`, String(Math.round(Math.max(0, offer.contrib401k))));
    params.set(`k457_${k}`, String(Math.round(Math.max(0, offer.contrib457b))));
  });
  return `?${params.toString()}`;
}

/**
 * Safely decodes a shared comparison query string back into validated offers and settings.
 */
export function decodeCompareQuery(search: string): DecodedCompareQuery {
  const params = new URLSearchParams(search);
  const countRaw = parseBounded(params.get('n'), 2, 3);
  const hasFullCompare = countRaw !== undefined || (params.has('w1') && params.has('s1'));
  if (!hasFullCompare) {
    return { hasParams: false };
  }

  const yRaw = params.get('y');
  const taxYear: SupportedTaxYear = yRaw === '2026' ? 2026 : 2027;
  const fsRaw = params.get('fs');
  const filingStatus: FilingStatus =
    fsRaw && VALID_FILING_STATUSES.has(fsRaw) ? (fsRaw as FilingStatus) : 'single';
  const rkRaw = params.get('rk');
  const rankMetric: 'netCash' | 'totalWealth' = rkRaw === 'wealth' ? 'totalWealth' : 'netCash';

  const count = Math.round(countRaw ?? (params.has('w3') ? 3 : 2));
  const defaults = resolveInitialCompareOffers('', taxYear);
  const offers: TotalCompOfferInput[] = [];

  for (let i = 0; i < count; i++) {
    const k = i + 1;
    const fallback = defaults[i] ?? {
      id: `offer-${k}`,
      label: `Offer ${String.fromCharCode(64 + k)}`,
      annualSalary: 140000,
      annualBonus: 12000,
      employerMatchPct: 4,
      workState: 'WA' as StateCode,
      residenceState: 'WA' as StateCode,
      isRelocating: true,
      localId: 'WA_NONE',
      section125Annual: 2400,
      contrib401k: 10000,
      contrib457b: 0,
    };

    const wRaw = params.get(`w${k}`)?.toUpperCase();
    const workState: StateCode =
      wRaw && VALID_STATE_CODES.has(wRaw) ? (wRaw as StateCode) : fallback.workState;
    const rRaw = params.get(`r${k}`)?.toUpperCase();
    const residenceState: StateCode =
      rRaw && VALID_STATE_CODES.has(rRaw) ? (rRaw as StateCode) : workState;
    const relRaw = params.get(`rel${k}`);
    const isRelocating = relRaw === '0' ? false : true;
    const effectiveState = isRelocating ? workState : residenceState;
    const validLocals = getLocalOptionsForState(effectiveState);
    const locRaw = params.get(`loc${k}`);
    const localId =
      locRaw && validLocals.some((opt) => opt.id === locRaw)
        ? locRaw
        : getStateRules(effectiveState, taxYear).defaultLocalId;
    const validWorkLocals =
      !isRelocating && workState !== residenceState ? getWorkLocalOptionsForState(workState) : [];
    const wlocRaw = params.get(`wloc${k}`);
    const workLocalId =
      wlocRaw && validWorkLocals.some((opt) => opt.id === wlocRaw) && !wlocRaw.endsWith('_NONE')
        ? wlocRaw
        : undefined;

    const labelRaw = params.get(`l${k}`)?.trim();
    offers.push({
      id: i === 0 ? 'offer-a' : i === 1 ? 'offer-b' : 'offer-c',
      label: labelRaw ? labelRaw.slice(0, 60) : fallback.label,
      annualSalary: parseBounded(params.get(`s${k}`), 0, 50_000_000) ?? fallback.annualSalary,
      annualBonus: parseBounded(params.get(`b${k}`), 0, 50_000_000) ?? fallback.annualBonus,
      employerMatchPct: parseBounded(params.get(`m${k}`), 0, 25) ?? fallback.employerMatchPct,
      workState,
      residenceState,
      isRelocating,
      localId,
      workLocalId,
      section125Annual: parseBounded(params.get(`s125_${k}`), 0, 100_000) ?? fallback.section125Annual,
      contrib401k: parseBounded(params.get(`k401_${k}`), 0, 100_000) ?? fallback.contrib401k,
      contrib457b: parseBounded(params.get(`k457_${k}`), 0, 100_000) ?? fallback.contrib457b,
    });
  }

  return {
    hasParams: true,
    taxYear,
    filingStatus,
    rankMetric,
    offers,
  };
}

/**
 * Parses optional ?a=PA&b=TX deep-link query params on /compare/ so internal links
 * from any of the 51 US state & DC calculators pre-populate Offer A with that state.
 */
export function resolveInitialCompareOffers(
  search: string,
  taxYear: SupportedTaxYear = 2027
): TotalCompOfferInput[] {
  const params = new URLSearchParams(search);
  const rawA = params.get('a')?.toUpperCase();
  const rawB = params.get('b')?.toUpperCase();

  if (rawA && VALID_STATE_CODES.has(rawA)) {
    const stateA = getStateRules(rawA as StateCode, taxYear);
    const fallbackPeer =
      rawB && VALID_STATE_CODES.has(rawB) && rawB !== rawA
        ? (rawB as StateCode)
        : stateA.neighborStates.find((n) => isStateVerifiedForYear(n, taxYear)) ??
          (stateA.code === 'TX' ? 'WA' : 'TX');
    const stateB = getStateRules(fallbackPeer, taxYear);

    return [
      {
        id: 'offer-a',
        label: `Offer A — ${stateA.name}`,
        annualSalary: 125000,
        annualBonus: 10000,
        employerMatchPct: 4,
        workState: stateA.code,
        residenceState: stateA.code,
        isRelocating: true,
        localId: stateA.defaultLocalId,
        section125Annual: 2800,
        contrib401k: 10000,
        contrib457b: 0,
      },
      {
        id: 'offer-b',
        label: `Offer B — ${stateB.name}`,
        annualSalary: 145000,
        annualBonus: 15000,
        employerMatchPct: 5,
        workState: stateB.code,
        residenceState: stateB.code,
        isRelocating: true,
        localId: stateB.defaultLocalId,
        section125Annual: 2800,
        contrib401k: 10000,
        contrib457b: 0,
      },
    ];
  }

  return [
    {
      id: 'offer-a',
      label: 'Offer A — Austin, TX',
      annualSalary: 125000,
      annualBonus: 10000,
      employerMatchPct: 4,
      workState: 'TX',
      residenceState: 'TX',
      isRelocating: true,
      localId: 'TX_NONE',
      section125Annual: 2800,
      contrib401k: 10000,
      contrib457b: 0,
    },
    {
      id: 'offer-b',
      label: taxYear === 2027 ? 'Offer B — Washington' : 'Offer B — New York City',
      annualSalary: 155000,
      annualBonus: 15000,
      employerMatchPct: 5,
      workState: taxYear === 2027 ? 'WA' : 'NY',
      residenceState: taxYear === 2027 ? 'WA' : 'NY',
      isRelocating: true,
      localId: taxYear === 2027 ? 'WA_NONE' : 'NY_NYC',
      section125Annual: 2800,
      contrib401k: 10000,
      contrib457b: 0,
    },
  ];
}
