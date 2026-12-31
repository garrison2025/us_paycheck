import { getStateDossier } from './stateDossiers';
import type { StateCode, SupportedTaxYear } from './types';

export interface StateFaqItem {
  question: string;
  answer: string;
}

/**
 * Returns 4 independently researched, state-specific statutory Q&A items for any of the
 * 51 US jurisdictions (50 states + DC) across 2026 & 2027.
 * Zero shared fill-in-the-blank templates; rendered as pure semantic HTML (never deprecated FAQPage JSON-LD).
 */
export function getStateFaqItems(
  stateCode: StateCode,
  taxYear: SupportedTaxYear
): StateFaqItem[] {
  return [...getStateDossier(stateCode, taxYear).faqs];
}
