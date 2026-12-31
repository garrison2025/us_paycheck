import type { PaycheckEngineResult, PaycheckInput } from '../tax/types';
import { calculateAnnualTaxLiability, calculatePayrollWithholding } from './engines';
import { round2 } from './helpers';

export interface ReverseGrossInput {
  baseInput: PaycheckInput;
  targetNetAmount: number;
  targetBasis: 'annual' | 'period';
  engine: 'annual' | 'withholding';
  /** Optional 401(k) percentage of gross (0..100) coupled to the solved gross salary */
  retirement401kPercent?: number;
}

export interface ReverseGrossResult {
  requiredGrossAnnual: number;
  requiredGrossPeriod: number;
  targetNetAnnual: number;
  targetNetPeriod: number;
  verifiedResult: PaycheckEngineResult;
  roundTripErrorAnnual: number;
  roundTripErrorPeriod: number;
  iterations: number;
}

/**
 * Net-to-Gross Reverse Solver (T12)
 * Uses monotonic binary search over our pure forward engine so that round-trip error
 * is strictly < $1 (typically < $0.05), while honoring separate 401(k)/403(b) & 457(b) pools.
 */
export function solveNetToGross(params: ReverseGrossInput): ReverseGrossResult {
  const { baseInput, targetNetAmount, targetBasis, engine, retirement401kPercent } = params;
  const runEngine = engine === 'withholding' ? calculatePayrollWithholding : calculateAnnualTaxLiability;
  const pct401k =
    retirement401kPercent !== undefined && Number.isFinite(retirement401kPercent)
      ? Math.min(100, Math.max(0, retirement401kPercent))
      : undefined;

  const buildCandidateInput = (grossAnnual: number): PaycheckInput => {
    if (pct401k === undefined) {
      return { ...baseInput, payMode: 'salary', annualSalary: grossAnnual };
    }
    return {
      ...baseInput,
      payMode: 'salary',
      annualSalary: grossAnnual,
      retirement401k403b: {
        ...baseInput.retirement401k403b,
        annualContribution: round2(grossAnnual * (pct401k / 100)),
      },
    };
  };

  const probe = runEngine(buildCandidateInput(100000));
  const periods = probe.periodsPerYear;

  const targetNetAnnual =
    targetBasis === 'annual' ? Math.max(0, targetNetAmount) : Math.max(0, targetNetAmount * periods);
  const targetNetPeriod = round2(targetNetAnnual / periods);

  if (targetNetAnnual <= 0) {
    const zeroResult = runEngine(buildCandidateInput(0));
    return {
      requiredGrossAnnual: 0,
      requiredGrossPeriod: 0,
      targetNetAnnual: 0,
      targetNetPeriod: 0,
      verifiedResult: zeroResult,
      roundTripErrorAnnual: 0,
      roundTripErrorPeriod: 0,
      iterations: 0,
    };
  }

  let low = targetNetAnnual;
  let high = Math.max(targetNetAnnual * 2.5 + 100000, 500000);

  const measureNet = (res: PaycheckEngineResult) =>
    targetBasis === 'period' ? res.netPayPeriod : res.netPayAnnual;
  const targetVal = targetBasis === 'period' ? targetNetPeriod : targetNetAnnual;
  const tolerance = targetBasis === 'period' ? 0.005 : 0.01;

  // Expand upper bound if needed for extreme targets or high pre-tax deferrals
  let guard = 0;
  while (measureNet(runEngine(buildCandidateInput(high))) < targetVal && guard < 12) {
    high *= 2;
    guard++;
  }

  let iterations = 0;
  let mid = low;
  for (let i = 0; i < 60; i++) {
    iterations++;
    mid = (low + high) / 2;
    const res = runEngine(buildCandidateInput(mid));
    const diff = measureNet(res) - targetVal;
    if (Math.abs(diff) < tolerance) {
      break;
    }
    if (diff < 0) {
      low = mid;
    } else {
      high = mid;
    }
  }

  const requiredGrossAnnual = round2(mid);
  const verifiedResult = runEngine(buildCandidateInput(requiredGrossAnnual));

  const roundTripErrorAnnual = round2(Math.abs(verifiedResult.netPayAnnual - targetNetAnnual));
  const roundTripErrorPeriod = round2(Math.abs(verifiedResult.netPayPeriod - targetNetPeriod));

  return {
    requiredGrossAnnual,
    requiredGrossPeriod: round2(requiredGrossAnnual / periods),
    targetNetAnnual: round2(targetNetAnnual),
    targetNetPeriod,
    verifiedResult,
    roundTripErrorAnnual,
    roundTripErrorPeriod,
    iterations,
  };
}
