import { calculateAnnualTaxLiability, calculatePayrollWithholding } from './engines';
import { computeAnnualGross, getPeriodsPerYear, round2 } from './helpers';
import type { EngineMode, PayFrequency, PaycheckInput, StateCode, SupportedTaxYear } from '../tax/types';

export type RaiseMode = 'percent' | 'dollar';

export interface RaiseImpactResult {
  raiseMode: RaiseMode;
  raiseValue: number;
  baseGrossAnnual: number;
  newGrossAnnual: number;
  grossDeltaAnnual: number;
  grossDeltaPeriod: number;
  baseNetAnnual: number;
  newNetAnnual: number;
  netDeltaAnnual: number;
  netDeltaPeriod: number;
  federalDeltaAnnual: number;
  ficaDeltaAnnual: number;
  stateLocalDeltaAnnual: number;
  preTaxDeltaAnnual: number;
  postTaxDeltaAnnual: number;
  mandatoryRothCatchupDeltaAnnual: number;
  effectiveMarginalTaxRate: number;
  takeHomeRetentionRate: number;
  oldMarginalFedRate: number;
  newMarginalFedRate: number;
  bracketJumped: boolean;
  raisedInput: PaycheckInput;
}

/**
 * Pure marginal raise / promotion impact engine.
 * Computes exact federal, FICA (including SS wage cap crossover & +0.9% Additional Medicare),
 * state/local, and take-home retention per dollar of raise without mutating baseInput.
 */
export function calculateRaiseImpact(params: {
  baseInput: PaycheckInput;
  raiseMode: RaiseMode;
  raiseValue: number;
  engineMode: EngineMode;
  k401Percent?: number;
}): RaiseImpactResult {
  const { baseInput, raiseMode, engineMode, k401Percent } = params;
  const safeRaiseValue = Number.isFinite(params.raiseValue) && params.raiseValue > 0 ? params.raiseValue : 0;
  const run = engineMode === 'withholding' ? calculatePayrollWithholding : calculateAnnualTaxLiability;
  const periods = Math.max(1, getPeriodsPerYear(baseInput.payFrequency));

  const baseGrossAnnual = computeAnnualGross(baseInput);
  const baseResult = run(baseInput);

  let raisedInput: PaycheckInput;
  if (baseInput.payMode === 'hourly') {
    const regHoursAnnual = Math.max(0, baseInput.hoursPerWeek) * 52;
    const otHoursAnnual =
      Math.max(0, baseInput.overtimeHoursPerWeek ?? 0) * (baseInput.overtimeMultiplier ?? 1.5) * 52;
    const effectiveHoursAnnual = regHoursAnnual + otHoursAnnual;
    const nextHourlyRate =
      raiseMode === 'percent'
        ? round2(Math.max(0, baseInput.hourlyRate) * (1 + safeRaiseValue / 100))
        : effectiveHoursAnnual > 0
          ? round2(Math.max(0, baseInput.hourlyRate) + safeRaiseValue / effectiveHoursAnnual)
          : Math.max(0, baseInput.hourlyRate);
    raisedInput = {
      ...baseInput,
      hourlyRate: nextHourlyRate,
    };
  } else {
    const delta =
      raiseMode === 'percent'
        ? round2(baseGrossAnnual * (safeRaiseValue / 100))
        : round2(safeRaiseValue);
    raisedInput = {
      ...baseInput,
      annualSalary: round2(baseGrossAnnual + delta),
    };
  }

  const newGrossAnnual = computeAnnualGross(raisedInput);
  if (k401Percent !== undefined && k401Percent > 0) {
    raisedInput = {
      ...raisedInput,
      retirement401k403b: {
        ...raisedInput.retirement401k403b,
        annualContribution: Math.round(newGrossAnnual * (k401Percent / 100)),
      },
    };
  }

  const raisedResult = run(raisedInput);

  const grossDeltaAnnual = round2(raisedResult.grossAnnual - baseResult.grossAnnual);
  const grossDeltaPeriod = round2(grossDeltaAnnual / periods);
  const netDeltaAnnual = round2(raisedResult.netPayAnnual - baseResult.netPayAnnual);
  const netDeltaPeriod = round2(raisedResult.netPayPeriod - baseResult.netPayPeriod);

  const federalDeltaAnnual = round2(
    raisedResult.federalIncomeTaxAnnual - baseResult.federalIncomeTaxAnnual
  );
  const baseFica =
    baseResult.socialSecurityAnnual +
    baseResult.medicareAnnual +
    baseResult.additionalMedicareAnnual;
  const raisedFica =
    raisedResult.socialSecurityAnnual +
    raisedResult.medicareAnnual +
    raisedResult.additionalMedicareAnnual;
  const ficaDeltaAnnual = round2(raisedFica - baseFica);

  const baseStateLocal =
    baseResult.stateIncomeTaxAnnual +
    baseResult.localTaxAnnual +
    baseResult.mandatoryProgramsAnnual;
  const raisedStateLocal =
    raisedResult.stateIncomeTaxAnnual +
    raisedResult.localTaxAnnual +
    raisedResult.mandatoryProgramsAnnual;
  const stateLocalDeltaAnnual = round2(raisedStateLocal - baseStateLocal);

  const basePreTax =
    baseResult.preTaxSection125Annual +
    baseResult.preTaxHsaAnnual +
    baseResult.preTax401kAnnual +
    baseResult.preTax457bAnnual;
  const raisedPreTax =
    raisedResult.preTaxSection125Annual +
    raisedResult.preTaxHsaAnnual +
    raisedResult.preTax401kAnnual +
    raisedResult.preTax457bAnnual;
  const preTaxDeltaAnnual = round2(raisedPreTax - basePreTax);
  const postTaxDeltaAnnual = round2(raisedResult.postTaxAnnual - baseResult.postTaxAnnual);
  const mandatoryRothCatchupDeltaAnnual = round2(
    (raisedResult.mandatoryRothCatchupAnnual ?? 0) - (baseResult.mandatoryRothCatchupAnnual ?? 0)
  );

  const totalTaxDeltaAnnual = round2(federalDeltaAnnual + ficaDeltaAnnual + stateLocalDeltaAnnual);
  const effectiveMarginalTaxRate =
    grossDeltaAnnual > 0 ? Math.max(0, totalTaxDeltaAnnual / grossDeltaAnnual) : 0;
  const takeHomeRetentionRate =
    grossDeltaAnnual > 0 ? Math.max(0, Math.min(1, netDeltaAnnual / grossDeltaAnnual)) : 0;

  return {
    raiseMode,
    raiseValue: safeRaiseValue,
    baseGrossAnnual: baseResult.grossAnnual,
    newGrossAnnual: raisedResult.grossAnnual,
    grossDeltaAnnual,
    grossDeltaPeriod,
    baseNetAnnual: baseResult.netPayAnnual,
    newNetAnnual: raisedResult.netPayAnnual,
    netDeltaAnnual,
    netDeltaPeriod,
    federalDeltaAnnual,
    ficaDeltaAnnual,
    stateLocalDeltaAnnual,
    preTaxDeltaAnnual,
    postTaxDeltaAnnual,
    mandatoryRothCatchupDeltaAnnual,
    effectiveMarginalTaxRate,
    takeHomeRetentionRate,
    oldMarginalFedRate: baseResult.marginalFederalRate,
    newMarginalFedRate: raisedResult.marginalFederalRate,
    bracketJumped: raisedResult.marginalFederalRate > baseResult.marginalFederalRate + 1e-6,
    raisedInput,
  };
}

export const SAVED_SCENARIOS_STORAGE_KEY = 'us_paycheck_studio_saved_scenarios_v1';
export const MAX_SAVED_SCENARIOS = 8;

export interface SavedScenario {
  id: string;
  name: string;
  savedAt: string;
  query: string;
  stateCode: StateCode;
  workStateCode?: StateCode;
  taxYear: SupportedTaxYear;
  engineMode: EngineMode;
  payFrequency: PayFrequency;
  grossAnnual: number;
  netPayAnnual: number;
  netPayPeriod: number;
}

const VALID_FREQS = new Set<string>(['weekly', 'biweekly', 'semimonthly', 'monthly', 'annual']);

export function parseSavedScenarios(rawJson: string | null): SavedScenario[] {
  if (!rawJson) return [];
  try {
    const parsed = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) return [];
    const valid: SavedScenario[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      if (
        typeof item.id !== 'string' ||
        typeof item.name !== 'string' ||
        typeof item.query !== 'string' ||
        typeof item.stateCode !== 'string' ||
        (item.taxYear !== 2026 && item.taxYear !== 2027) ||
        (item.engineMode !== 'withholding' && item.engineMode !== 'annual') ||
        !VALID_FREQS.has(item.payFrequency) ||
        typeof item.grossAnnual !== 'number' ||
        typeof item.netPayAnnual !== 'number' ||
        typeof item.netPayPeriod !== 'number'
      ) {
        continue;
      }
      valid.push({
        id: item.id.slice(0, 64),
        name: item.name.trim().slice(0, 80) || 'Saved Scenario',
        savedAt: typeof item.savedAt === 'string' ? item.savedAt : new Date().toISOString(),
        query: item.query.startsWith('?') ? item.query : `?${item.query}`,
        stateCode: item.stateCode as StateCode,
        workStateCode:
          typeof item.workStateCode === 'string' && item.workStateCode !== item.stateCode
            ? (item.workStateCode as StateCode)
            : undefined,
        taxYear: item.taxYear,
        engineMode: item.engineMode,
        payFrequency: item.payFrequency as PayFrequency,
        grossAnnual: Math.max(0, round2(item.grossAnnual)),
        netPayAnnual: Math.max(0, round2(item.netPayAnnual)),
        netPayPeriod: Math.max(0, round2(item.netPayPeriod)),
      });
      if (valid.length >= MAX_SAVED_SCENARIOS) break;
    }
    return valid;
  } catch {
    return [];
  }
}

export function upsertSavedScenario(
  existing: SavedScenario[],
  next: SavedScenario
): SavedScenario[] {
  const filtered = existing.filter((s) => s.id !== next.id && s.query !== next.query);
  return [next, ...filtered].slice(0, MAX_SAVED_SCENARIOS);
}

export function removeSavedScenario(existing: SavedScenario[], id: string): SavedScenario[] {
  return existing.filter((s) => s.id !== id);
}

export function buildDefaultScenarioName(params: {
  stateCode: StateCode;
  workStateCode?: StateCode;
  grossAnnual: number;
  taxYear: SupportedTaxYear;
}): string {
  const { stateCode, workStateCode, grossAnnual, taxYear } = params;
  const juris =
    workStateCode && workStateCode !== stateCode ? `${workStateCode}→${stateCode}` : stateCode;
  const grossLabel =
    grossAnnual >= 1000
      ? `$${Math.round(grossAnnual / 1000)}K`
      : `$${Math.round(grossAnnual).toLocaleString()}`;
  return `${juris} · ${grossLabel} (${taxYear})`;
}
