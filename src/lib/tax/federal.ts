import type { FederalTaxRules, SupportedTaxYear } from './types';

export const FEDERAL_RULES_2026: FederalTaxRules = {
  taxYear: 2026,
  effective_date: '2026-01-01',
  source_url: 'https://www.irs.gov/pub/irs-drop/rp-25-32.pdf',
  source_label: 'IRS Rev. Proc. 2025-32 & SSA 2026 COLA',
  status: 'verified',
  standardDeduction: {
    single: 16100,
    mfs: 16100,
    mfj: 32200,
    hoh: 24150,
  },
  childTaxCredit: {
    maxAmount: 2200,
    refundableMax: 1700,
  },
  fica: {
    socialSecurityRate: 0.062,
    socialSecurityWageCap: 184500,
    medicareRate: 0.0145,
    additionalMedicareRate: 0.009,
    additionalMedicareWithholdingThreshold: 200000,
    additionalMedicareAnnualThreshold: {
      single: 200000,
      hoh: 200000,
      mfj: 250000,
      mfs: 125000,
    },
  },
  retirementLimits: {
    limit401k403b: 24500,
    catchup50Plus: 8000,
    superCatchup60To63: 11250,
    dcCombinedLimit: 72000,
    mandatoryRothCatchupPriorFicaThreshold: 150000,
    limit457bSeparate: 24500,
    iraLimit: 7500,
    iraCatchup: 1100,
  },
  supplementalRates: {
    flatRateUnder1M: 0.22,
    flatRateOver1M: 0.37,
    threshold1M: 1000000,
  },
  hsaLimits: {
    selfOnly: 4400,
    family: 8750,
    catchup55Plus: 1000,
  },
  brackets: {
    single: [
      { min: 0, max: 12400, rate: 0.10 },
      { min: 12400, max: 50400, rate: 0.12 },
      { min: 50400, max: 105700, rate: 0.22 },
      { min: 105700, max: 201775, rate: 0.24 },
      { min: 201775, max: 256225, rate: 0.32 },
      { min: 256225, max: 640600, rate: 0.35 },
      { min: 640600, max: null, rate: 0.37 },
    ],
    mfs: [
      { min: 0, max: 12400, rate: 0.10 },
      { min: 12400, max: 50400, rate: 0.12 },
      { min: 50400, max: 105700, rate: 0.22 },
      { min: 105700, max: 201775, rate: 0.24 },
      { min: 201775, max: 256225, rate: 0.32 },
      { min: 256225, max: 384350, rate: 0.35 },
      { min: 384350, max: null, rate: 0.37 },
    ],
    mfj: [
      { min: 0, max: 24800, rate: 0.10 },
      { min: 24800, max: 100800, rate: 0.12 },
      { min: 100800, max: 211400, rate: 0.22 },
      { min: 211400, max: 403550, rate: 0.24 },
      { min: 403550, max: 512450, rate: 0.32 },
      { min: 512450, max: 768700, rate: 0.35 },
      { min: 768700, max: null, rate: 0.37 },
    ],
    hoh: [
      { min: 0, max: 17700, rate: 0.10 },
      { min: 17700, max: 67450, rate: 0.12 },
      { min: 67450, max: 105700, rate: 0.22 },
      { min: 105700, max: 201750, rate: 0.24 },
      { min: 201750, max: 256200, rate: 0.32 },
      { min: 256200, max: 640600, rate: 0.35 },
      { min: 640600, max: null, rate: 0.37 },
    ],
  },
};

export const FEDERAL_RULES_2027: FederalTaxRules = {
  taxYear: 2027,
  effective_date: '2027-01-01',
  source_url: 'https://www.irs.gov/pub/irs-drop/rp-26-35.pdf',
  source_label: 'IRS Rev. Proc. 2026-35 & Notice 2026-66',
  status: 'verified',
  standardDeduction: {
    single: 16600,
    mfs: 16600,
    mfj: 33200,
    hoh: 24925,
  },
  childTaxCredit: {
    maxAmount: 2300,
    refundableMax: 1800,
  },
  fica: {
    socialSecurityRate: 0.062,
    socialSecurityWageCap: 192300,
    medicareRate: 0.0145,
    additionalMedicareRate: 0.009,
    additionalMedicareWithholdingThreshold: 200000,
    additionalMedicareAnnualThreshold: {
      single: 200000,
      hoh: 200000,
      mfj: 250000,
      mfs: 125000,
    },
  },
  retirementLimits: {
    limit401k403b: 25500,
    catchup50Plus: 8500,
    superCatchup60To63: 11750,
    dcCombinedLimit: 75000,
    mandatoryRothCatchupPriorFicaThreshold: 155000,
    limit457bSeparate: 25500,
    iraLimit: 7500,
    iraCatchup: 1100,
  },
  supplementalRates: {
    flatRateUnder1M: 0.22,
    flatRateOver1M: 0.37,
    threshold1M: 1000000,
  },
  hsaLimits: {
    selfOnly: 4500,
    family: 9000,
    catchup55Plus: 1000,
  },
  brackets: {
    single: [
      { min: 0, max: 12800, rate: 0.10 },
      { min: 12800, max: 52025, rate: 0.12 },
      { min: 52025, max: 109125, rate: 0.22 },
      { min: 109125, max: 208325, rate: 0.24 },
      { min: 208325, max: 264500, rate: 0.32 },
      { min: 264500, max: 661375, rate: 0.35 },
      { min: 661375, max: null, rate: 0.37 },
    ],
    mfs: [
      { min: 0, max: 12800, rate: 0.10 },
      { min: 12800, max: 52025, rate: 0.12 },
      { min: 52025, max: 109125, rate: 0.22 },
      { min: 109125, max: 208325, rate: 0.24 },
      { min: 208325, max: 264500, rate: 0.32 },
      { min: 264500, max: 396825, rate: 0.35 },
      { min: 396825, max: null, rate: 0.37 },
    ],
    mfj: [
      { min: 0, max: 25600, rate: 0.10 },
      { min: 25600, max: 104050, rate: 0.12 },
      { min: 104050, max: 218250, rate: 0.22 },
      { min: 218250, max: 416650, rate: 0.24 },
      { min: 416650, max: 529100, rate: 0.32 },
      { min: 529100, max: 793650, rate: 0.35 },
      { min: 793650, max: null, rate: 0.37 },
    ],
    hoh: [
      { min: 0, max: 18250, rate: 0.10 },
      { min: 18250, max: 69650, rate: 0.12 },
      { min: 69650, max: 109100, rate: 0.22 },
      { min: 109100, max: 208300, rate: 0.24 },
      { min: 208300, max: 264500, rate: 0.32 },
      { min: 264500, max: 661350, rate: 0.35 },
      { min: 661350, max: null, rate: 0.37 },
    ],
  },
};

const FEDERAL_REGISTRY: Record<SupportedTaxYear, FederalTaxRules> = {
  2026: FEDERAL_RULES_2026,
  2027: FEDERAL_RULES_2027,
};

/**
 * Strictly isolated tax-year lookup.
 * Unverified years MUST NEVER silently fall back to prior-year tables.
 */
export function getFederalRules(taxYear: number): FederalTaxRules {
  if (taxYear !== 2026 && taxYear !== 2027) {
    throw new Error(
      `Tax year ${taxYear} is not verified in the federal ruleset. Silent fallback to prior-year brackets is prohibited.`
    );
  }
  const rules = FEDERAL_REGISTRY[taxYear];
  if (rules.status !== 'verified') {
    throw new Error(`Federal tax rules for ${taxYear} are pending verification.`);
  }
  return rules;
}

export const SUPPORTED_TAX_YEARS: SupportedTaxYear[] = [2026, 2027];
