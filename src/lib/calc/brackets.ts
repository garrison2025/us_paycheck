import { getFederalRules } from '../tax/federal';
import type { FilingStatus, SupportedTaxYear } from '../tax/types';

export interface FederalBracketSlice {
  index: number;
  rate: number;
  rateLabel: string;
  min: number;
  max: number | null;
  bracketSpan: number | null;
  taxableInBracket: number;
  taxInBracket: number;
  /** Fraction (0..1) of this bracket filled by the taxpayer's taxable income */
  fillRatio: number;
  /** True for the highest bracket reached by taxable income (or 10% if taxableIncome === 0) */
  isMarginal: boolean;
}

export interface FederalBracketSummary {
  taxYear: SupportedTaxYear;
  filingStatus: FilingStatus;
  standardDeduction: number;
  taxableIncome: number;
  marginalRate: number;
  totalFederalTaxFromBrackets: number;
  isStep2HalfWidth: boolean;
  slices: FederalBracketSlice[];
}

/**
 * Breaks a taxpayer's taxable income down across every verified 2026/2027 IRS
 * federal income tax bracket for exact step-chart visualization and auditing.
 * When `halveBrackets` is true, mirrors IRS Pub 15-T Step 2 (Multiple Jobs)
 * half-width brackets and half standard deduction.
 */
export function computeFederalBracketSlices(
  taxYear: SupportedTaxYear,
  filingStatus: FilingStatus,
  taxableIncome: number,
  halveBrackets = false
): FederalBracketSummary {
  const rules = getFederalRules(taxYear);
  const baseBrackets = rules.brackets[filingStatus];
  const brackets = halveBrackets
    ? baseBrackets.map((b) => ({
        min: b.min / 2,
        max: b.max === null ? null : b.max / 2,
        rate: b.rate,
      }))
    : baseBrackets;
  const standardDeduction = halveBrackets
    ? rules.standardDeduction[filingStatus] / 2
    : rules.standardDeduction[filingStatus];
  const safeTaxable = Math.max(0, Number.isFinite(taxableIncome) ? taxableIncome : 0);

  let marginalIndex = 0;
  for (let i = 0; i < brackets.length; i++) {
    if (safeTaxable > brackets[i].min) {
      marginalIndex = i;
    }
  }

  let totalTax = 0;
  const slices: FederalBracketSlice[] = brackets.map((bracket, index) => {
    const upper = bracket.max ?? Infinity;
    const taxableInBracket = Math.max(0, Math.min(safeTaxable, upper) - bracket.min);
    const taxInBracket = taxableInBracket * bracket.rate;
    totalTax += taxInBracket;

    const bracketSpan = bracket.max !== null ? bracket.max - bracket.min : null;
    let fillRatio = 0;
    if (taxableInBracket > 0) {
      if (bracketSpan !== null && bracketSpan > 0) {
        fillRatio = Math.min(1, taxableInBracket / bracketSpan);
      } else {
        // Top open-ended 37% bracket scales smoothly up to $250k above threshold
        fillRatio = Math.min(1, Math.max(0.18, taxableInBracket / 250000));
      }
    }

    return {
      index,
      rate: bracket.rate,
      rateLabel: `${Math.round(bracket.rate * 100)}%`,
      min: bracket.min,
      max: bracket.max,
      bracketSpan,
      taxableInBracket,
      taxInBracket,
      fillRatio,
      isMarginal: index === marginalIndex,
    };
  });

  return {
    taxYear,
    filingStatus,
    standardDeduction,
    taxableIncome: safeTaxable,
    marginalRate: brackets[marginalIndex].rate,
    totalFederalTaxFromBrackets: totalTax,
    isStep2HalfWidth: halveBrackets,
    slices,
  };
}
