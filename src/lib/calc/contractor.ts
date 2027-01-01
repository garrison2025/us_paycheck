import { getStateConformity } from '../tax/conformity';
import { getFederalRules } from '../tax/federal';
import { getLocalOptionById, resolveEffectiveLocalRate } from '../tax/locals';
import { getStateRules } from '../tax/states';
import type { FilingStatus, StateCode, SupportedTaxYear } from '../tax/types';
import { calculateAnnualTaxLiability } from './engines';
import { computeProgressiveTax, createDefaultPaycheckInput, round2 } from './helpers';

export interface ContractorComparisonInput {
  taxYear: SupportedTaxYear;
  stateCode: StateCode;
  localId?: string;
  filingStatus: FilingStatus;
  /** Headline W-2 base salary to compare against */
  w2Salary: number;
  /** Employee-paid W-2 health/Section 125 annual premium */
  w2HealthPremiumAnnual: number;
  /** Employee W-2 401(k) pre-tax annual contribution */
  w2Retirement401kAnnual: number;
  /** Employer 401(k) match % of W-2 salary (e.g., 4 means 4%) */
  w2EmployerMatchPct: number;
  /** Headline 1099 gross annual revenue */
  gross1099Annual: number;
  /** Deductible Schedule C business expenses (software, hardware, home office, E&O insurance) */
  businessExpensesAnnual: number;
  /** Self-employed health insurance annual premiums (Schedule 1 Line 17) */
  seHealthInsuranceAnnual: number;
  /** Solo 401(k) or SEP-IRA annual contribution */
  solo401kAnnual: number;
  /** Whether to apply the Section 199A 20% QBI deduction */
  includeQbiDeduction: boolean;
  /** Whether the business is a Specified Service Trade or Business (SSTB: consulting, health, law, accounting) */
  isSstb: boolean;
  /** Optional W-2 wages paid by the business (used for IRC § 199A W-2/UBIA limit above threshold; default $0 for solo 1099) */
  w2WagesPaidAnnual?: number;
  /** Optional unadjusted basis immediately after acquisition (UBIA) of qualified property (default $0 for solo 1099) */
  ubiaPropertyAnnual?: number;
  /** Annual billable hours used to convert 1099 annual gross into an hourly contractor rate (default 1,840 = 46 wks × 40 hrs) */
  billableHoursPerYear: number;
}

export interface ContractorTaxBreakdown {
  grossRevenue: number;
  businessExpenses: number;
  netBusinessProfit: number;
  netEarningsForSeTax: number;
  seSocialSecurityTax: number;
  seMedicareTax: number;
  seAdditionalMedicareTax: number;
  seTaxTotal: number;
  halfSeTaxDeduction: number;
  allowedSolo401k: number;
  maxSolo401kLimit: number;
  allowedHealthInsurance: number;
  federalAgi: number;
  standardDeduction: number;
  qbiDeduction: number;
  qbiPhaseOutApplied: boolean;
  federalTaxableIncome: number;
  federalIncomeTax: number;
  stateIncomeTax: number;
  localTax: number;
  localLabelApplied: string;
  totalTaxBurden: number;
  effectiveTaxRateOnProfit: number;
  netCashTakeHome: number;
  netMonthlyCash: number;
  totalWealthRetained: number;
  quarterlyFederalPayment: number;
  quarterlyStateLocalPayment: number;
  quarterlyTotalPayment: number;
  impliedHourlyRate: number;
  notes: string[];
}

export interface W2BaselineBreakdown {
  grossSalary: number;
  preTaxHealth: number;
  preTax401k: number;
  employer401kMatch: number;
  federalIncomeTax: number;
  socialSecurityTax: number;
  medicareTax: number;
  additionalMedicareTax: number;
  ficaTotal: number;
  stateIncomeTax: number;
  localTax: number;
  mandatoryPrograms: number;
  totalTaxBurden: number;
  effectiveTaxRate: number;
  netCashTakeHome: number;
  netMonthlyCash: number;
  totalWealthRetained: number;
  impliedHourlyRate2080: number;
}

export interface ContractorComparisonResult {
  taxYear: SupportedTaxYear;
  stateCode: StateCode;
  stateName: string;
  w2: W2BaselineBreakdown;
  contractor: ContractorTaxBreakdown;
  /** Positive means 1099 nets MORE cash than W-2 at the entered figures */
  netCashDelta1099MinusW2: number;
  /** Positive means 1099 retains MORE total wealth (cash + retirement) than W-2 */
  totalWealthDelta1099MinusW2: number;
  /** Minimum 1099 gross annual revenue needed to match W-2 Net Cash Take-Home */
  equivalent1099GrossForCashParity: number;
  /** Equivalent 1099 billable hourly rate for cash parity */
  equivalent1099HourlyForCashParity: number;
  /** Multiplier over W-2 salary needed for cash parity (e.g., 1.18 = +18%) */
  cashParityMultiplier: number;
  /** Minimum 1099 gross annual revenue needed to match W-2 Total Wealth (cash + retirement + employer match) */
  equivalent1099GrossForWealthParity: number;
  /** Equivalent 1099 billable hourly rate for total wealth parity */
  equivalent1099HourlyForWealthParity: number;
}

function getQbiThresholds(taxYear: SupportedTaxYear, filingStatus: FilingStatus): {
  threshold: number;
  phaseOutRange: number;
} {
  if (taxYear === 2027) {
    if (filingStatus === 'mfj') {
      return { threshold: 416600, phaseOutRange: 150000 };
    }
    if (filingStatus === 'mfs') {
      return { threshold: 208325, phaseOutRange: 75000 };
    }
    return { threshold: 208300, phaseOutRange: 75000 };
  }
  if (filingStatus === 'mfj') {
    return { threshold: 403500, phaseOutRange: 150000 };
  }
  if (filingStatus === 'mfs') {
    return { threshold: 201775, phaseOutRange: 75000 };
  }
  return { threshold: 201750, phaseOutRange: 75000 };
}

function computeContractorStateAndLocalTax(
  stateCode: StateCode,
  localId: string | undefined,
  taxYear: SupportedTaxYear,
  filingStatus: FilingStatus,
  federalAgi: number,
  netBusinessProfit: number,
  halfSeTaxDeduction: number,
  allowedSolo401k: number,
  allowedHealthInsurance: number
): { stateTax: number; localTax: number; localLabel: string } {
  const st = getStateRules(stateCode, taxYear);
  const conformity = getStateConformity(stateCode);
  const payDate = taxYear === 2027 ? '2027-02-15' : '2026-07-15';

  // Apply explicit Layer 4 state conformity rules (e.g., PA taxes Schedule C profit
  // without Solo 401(k) or 1/2 SE tax deductions; CA/NJ add back HSA when applicable).
  let stateBase = federalAgi;
  if (!conformity.traditional401kPreTaxConforms) {
    stateBase = netBusinessProfit;
    void halfSeTaxDeduction;
    void allowedSolo401k;
    void allowedHealthInsurance;
  }

  let stateTax = 0;
  if (st.taxType !== 'none' && stateBase > 0) {
    const stdDed = st.standardDeduction ? st.standardDeduction[filingStatus] : 0;
    const persEx = st.personalExemption ? st.personalExemption[filingStatus] : 0;
    const taxable = Math.max(0, stateBase - stdDed - persEx);

    if (st.taxType === 'flat' && st.flatRate) {
      stateTax = taxable * st.flatRate;
      if (st.surtax && taxable > st.surtax.threshold) {
        stateTax += (taxable - st.surtax.threshold) * st.surtax.rate;
      }
    } else if (st.taxType === 'progressive' && st.brackets) {
      stateTax = computeProgressiveTax(taxable, st.brackets[filingStatus]);
    }
    if (st.personalExemptionCredit) {
      stateTax = Math.max(0, stateTax - st.personalExemptionCredit[filingStatus]);
    }
  }

  let localTax = 0;
  let localLabel = 'None';
  const chosenLocal = getLocalOptionById(localId, stateCode);
  if (chosenLocal && chosenLocal.type !== 'none' && Math.max(stateBase, netBusinessProfit) > 0) {
    localLabel = chosenLocal.label;
    const rate = resolveEffectiveLocalRate(chosenLocal, payDate);
    const stdDed = st.standardDeduction ? st.standardDeduction[filingStatus] : 0;
    const persEx = st.personalExemption ? st.personalExemption[filingStatus] : 0;
    const stateTaxable = Math.max(0, stateBase - stdDed - persEx);

    if (chosenLocal.type === 'progressive_nyc' && chosenLocal.brackets) {
      const localTaxable = Math.max(0, stateBase - stdDed);
      localTax = computeProgressiveTax(localTaxable, chosenLocal.brackets[filingStatus]);
    } else if (chosenLocal.type === 'flat_taxable') {
      localTax = stateTaxable * rate;
    } else if (chosenLocal.type === 'flat_gross') {
      localTax = netBusinessProfit * rate;
    } else if (chosenLocal.type === 'surcharge_of_state') {
      localTax = stateTax * rate;
    } else if (chosenLocal.type === 'pa_eit_lst') {
      // PA EIT taxes Schedule C net profit; LST exempts earners at or below $12,000/yr.
      const lstAmount = netBusinessProfit > 12000 ? (chosenLocal.annualFlatTax ?? 0) : 0;
      localTax = netBusinessProfit * rate + lstAmount;
    }
  }

  return {
    stateTax: round2(stateTax),
    localTax: round2(localTax),
    localLabel,
  };
}

export function calculateContractorOnly(
  input: ContractorComparisonInput
): ContractorTaxBreakdown {
  const fed = getFederalRules(input.taxYear);
  const notes: string[] = [];

  const grossRevenue = Math.max(0, input.gross1099Annual);
  const businessExpenses = Math.min(grossRevenue, Math.max(0, input.businessExpensesAnnual));
  const netBusinessProfit = round2(Math.max(0, grossRevenue - businessExpenses));

  // Schedule SE: 92.35% of Schedule C net earnings subject to SE tax
  const netEarningsForSeTax = round2(netBusinessProfit * 0.9235);
  const ssTaxable = Math.min(netEarningsForSeTax, fed.fica.socialSecurityWageCap);
  const seSocialSecurityTax = round2(ssTaxable * (fed.fica.socialSecurityRate * 2));
  const seMedicareTax = round2(netEarningsForSeTax * (fed.fica.medicareRate * 2));

  const addMedThreshold = fed.fica.additionalMedicareAnnualThreshold[input.filingStatus];
  const seAdditionalMedicareTax = round2(
    Math.max(0, netEarningsForSeTax - addMedThreshold) * fed.fica.additionalMedicareRate
  );
  const seTaxTotal = round2(seSocialSecurityTax + seMedicareTax + seAdditionalMedicareTax);

  // Schedule 1 Line 15: Deductible part of SE tax is 50% of (SS + base Medicare); Additional Medicare is NOT deductible
  const halfSeTaxDeduction = round2((seSocialSecurityTax + seMedicareTax) * 0.5);

  // Solo 401(k) / SEP-IRA: employee deferral up to limit401k403b + 20% employer profit sharing, capped at 415(c) & available net earnings
  const availableAfterHalfSe = Math.max(0, netBusinessProfit - halfSeTaxDeduction);
  const maxEmployerProfitSharing = round2(availableAfterHalfSe * 0.2);
  const theoreticalSolo401kCap = Math.min(
    fed.retirementLimits.dcCombinedLimit,
    Math.min(availableAfterHalfSe, fed.retirementLimits.limit401k403b + maxEmployerProfitSharing)
  );
  const maxSolo401kLimit = round2(Math.max(0, theoreticalSolo401kCap));
  const requestedSolo = Math.max(0, input.solo401kAnnual);
  const allowedSolo401k = round2(Math.min(requestedSolo, maxSolo401kLimit));
  if (requestedSolo > maxSolo401kLimit && maxSolo401kLimit > 0) {
    notes.push(
      `Solo 401(k) / SEP-IRA deduction capped at $${maxSolo401kLimit.toLocaleString()} for ${input.taxYear} (employee deferral + 20% net self-employment earnings, max $${fed.retirementLimits.dcCombinedLimit.toLocaleString()}).`
    );
  }

  // Self-employed health insurance deduction (cannot exceed net profit minus 1/2 SE tax minus retirement deduction)
  const maxHealthCap = Math.max(0, availableAfterHalfSe - allowedSolo401k);
  const allowedHealthInsurance = round2(
    Math.min(Math.max(0, input.seHealthInsuranceAnnual), maxHealthCap)
  );

  const federalAgi = round2(
    Math.max(0, netBusinessProfit - halfSeTaxDeduction - allowedSolo401k - allowedHealthInsurance)
  );
  const standardDeduction = fed.standardDeduction[input.filingStatus];
  const preQbiTaxable = round2(Math.max(0, federalAgi - standardDeduction));

  // Section 199A QBI Deduction (20% of QBI, limited to 20% of pre-QBI taxable income,
  // with SSTB phase-out AND non-SSTB W-2 wage / UBIA limit above threshold)
  let qbiDeduction = 0;
  let qbiPhaseOutApplied = false;
  if (input.includeQbiDeduction && preQbiTaxable > 0 && federalAgi > 0) {
    const rawQbi = Math.min(federalAgi * 0.2, preQbiTaxable * 0.2);
    const { threshold, phaseOutRange } = getQbiThresholds(input.taxYear, input.filingStatus);
    if (preQbiTaxable > threshold) {
      const excess = preQbiTaxable - threshold;
      if (input.isSstb) {
        qbiPhaseOutApplied = true;
        if (excess >= phaseOutRange) {
          qbiDeduction = 0;
          notes.push(
            `Section 199A QBI deduction phased out to $0 because pre-QBI taxable income ($${Math.round(preQbiTaxable).toLocaleString()}) exceeds the ${input.taxYear} SSTB upper limit ($${(threshold + phaseOutRange).toLocaleString()}).`
          );
        } else {
          const remainingRatio = 1 - excess / phaseOutRange;
          qbiDeduction = round2(rawQbi * remainingRatio);
          notes.push(
            `Section 199A QBI deduction partially phased out (${Math.round(remainingRatio * 100)}% retained) inside the ${input.taxYear} SSTB phase-out corridor ($${threshold.toLocaleString()}–$${(threshold + phaseOutRange).toLocaleString()}).`
          );
        }
      } else {
        const w2Wages = Math.max(0, input.w2WagesPaidAnnual ?? 0);
        const ubia = Math.max(0, input.ubiaPropertyAnnual ?? 0);
        const w2UbiaLimit = Math.max(0.5 * w2Wages, 0.25 * w2Wages + 0.025 * ubia);
        const phaseInRatio = Math.min(1, excess / phaseOutRange);
        const reduction = Math.max(0, rawQbi - w2UbiaLimit) * phaseInRatio;
        qbiDeduction = round2(Math.max(0, rawQbi - reduction));
        if (reduction > 0.005) {
          qbiPhaseOutApplied = true;
          notes.push(
            `IRC § 199A W-2 wage / UBIA limit reduced QBI deduction by $${Math.round(reduction).toLocaleString()} (solo Schedule C with $${Math.round(w2Wages).toLocaleString()} W-2 wages paid and $${Math.round(ubia).toLocaleString()} UBIA property above the ${input.taxYear} threshold of $${threshold.toLocaleString()}).`
          );
        }
      }
    } else {
      qbiDeduction = round2(rawQbi);
    }
  }

  const federalTaxableIncome = round2(Math.max(0, preQbiTaxable - qbiDeduction));
  const federalIncomeTax = round2(
    computeProgressiveTax(federalTaxableIncome, fed.brackets[input.filingStatus])
  );

  const { stateTax: stateIncomeTax, localTax, localLabel } = computeContractorStateAndLocalTax(
    input.stateCode,
    input.localId,
    input.taxYear,
    input.filingStatus,
    federalAgi,
    netBusinessProfit,
    halfSeTaxDeduction,
    allowedSolo401k,
    allowedHealthInsurance
  );

  const totalTaxBurden = round2(federalIncomeTax + seTaxTotal + stateIncomeTax + localTax);
  const effectiveTaxRateOnProfit =
    netBusinessProfit > 0 ? round2((totalTaxBurden / netBusinessProfit) * 10000) / 10000 : 0;

  const netCashTakeHome = round2(
    Math.max(
      0,
      netBusinessProfit - totalTaxBurden - allowedHealthInsurance - allowedSolo401k
    )
  );
  const totalWealthRetained = round2(netCashTakeHome + allowedSolo401k);
  const billableHours = Math.max(1, input.billableHoursPerYear);

  const quarterlyFederalPayment = round2((federalIncomeTax + seTaxTotal) / 4);
  const quarterlyStateLocalPayment = round2((stateIncomeTax + localTax) / 4);

  if (netEarningsForSeTax > fed.fica.socialSecurityWageCap) {
    notes.push(
      `Self-employment Social Security tax (12.4%) capped at the ${input.taxYear} wage base of $${fed.fica.socialSecurityWageCap.toLocaleString()}; only Medicare (2.9% + 0.9% over threshold) continues above that cap.`
    );
  }

  return {
    grossRevenue: round2(grossRevenue),
    businessExpenses: round2(businessExpenses),
    netBusinessProfit,
    netEarningsForSeTax,
    seSocialSecurityTax,
    seMedicareTax,
    seAdditionalMedicareTax,
    seTaxTotal,
    halfSeTaxDeduction,
    allowedSolo401k,
    maxSolo401kLimit,
    allowedHealthInsurance,
    federalAgi,
    standardDeduction,
    qbiDeduction,
    qbiPhaseOutApplied,
    federalTaxableIncome,
    federalIncomeTax,
    stateIncomeTax,
    localTax,
    localLabelApplied: localLabel,
    totalTaxBurden,
    effectiveTaxRateOnProfit,
    netCashTakeHome,
    netMonthlyCash: round2(netCashTakeHome / 12),
    totalWealthRetained,
    quarterlyFederalPayment,
    quarterlyStateLocalPayment,
    quarterlyTotalPayment: round2(quarterlyFederalPayment + quarterlyStateLocalPayment),
    impliedHourlyRate: round2(grossRevenue / billableHours),
    notes,
  };
}

function solveRequired1099Gross(
  input: ContractorComparisonInput,
  targetAmount: number,
  metric: 'netCashTakeHome' | 'totalWealthRetained'
): number {
  if (targetAmount <= 0) return 0;
  let low = Math.max(0, input.businessExpensesAnnual + targetAmount);
  let high = Math.max(low * 2.2 + 50000, 350000);

  let guard = 0;
  while (
    calculateContractorOnly({ ...input, gross1099Annual: high })[metric] < targetAmount &&
    guard < 12
  ) {
    high *= 2;
    guard++;
  }

  let mid = low;
  for (let i = 0; i < 48; i++) {
    mid = (low + high) / 2;
    const val = calculateContractorOnly({ ...input, gross1099Annual: mid })[metric];
    if (Math.abs(val - targetAmount) < 0.5) break;
    if (val < targetAmount) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return round2(mid);
}

export function calculateContractorVsW2(
  input: ContractorComparisonInput
): ContractorComparisonResult {
  const st = getStateRules(input.stateCode, input.taxYear);
  const w2Input = createDefaultPaycheckInput({
    taxYear: input.taxYear,
    payDate: input.taxYear === 2027 ? '2027-02-15' : '2026-07-15',
    stateCode: input.stateCode,
    localId: input.localId ?? st.defaultLocalId,
    filingStatus: input.filingStatus,
    payFrequency: 'biweekly',
    payMode: 'salary',
    annualSalary: Math.max(0, input.w2Salary),
    section125Annual: Math.max(0, input.w2HealthPremiumAnnual),
    retirement401k403b: {
      annualContribution: Math.max(0, input.w2Retirement401kAnnual),
      ytdAmount: 0,
      ageBracket: 'under50',
    },
  });

  const w2Res = calculateAnnualTaxLiability(w2Input);
  const employer401kMatch = round2(
    Math.max(0, input.w2Salary) * (Math.max(0, input.w2EmployerMatchPct) / 100)
  );
  const ficaTotal = round2(
    w2Res.socialSecurityAnnual + w2Res.medicareAnnual + w2Res.additionalMedicareAnnual
  );
  const w2TotalTax = round2(
    w2Res.federalIncomeTaxAnnual +
      ficaTotal +
      w2Res.stateIncomeTaxAnnual +
      w2Res.localTaxAnnual +
      w2Res.mandatoryProgramsAnnual
  );
  const w2TotalWealth = round2(
    w2Res.netPayAnnual + w2Res.preTax401kAnnual + employer401kMatch
  );

  const w2: W2BaselineBreakdown = {
    grossSalary: w2Res.grossAnnual,
    preTaxHealth: w2Res.preTaxSection125Annual,
    preTax401k: w2Res.preTax401kAnnual,
    employer401kMatch,
    federalIncomeTax: w2Res.federalIncomeTaxAnnual,
    socialSecurityTax: w2Res.socialSecurityAnnual,
    medicareTax: w2Res.medicareAnnual,
    additionalMedicareTax: w2Res.additionalMedicareAnnual,
    ficaTotal,
    stateIncomeTax: w2Res.stateIncomeTaxAnnual,
    localTax: w2Res.localTaxAnnual,
    mandatoryPrograms: w2Res.mandatoryProgramsAnnual,
    totalTaxBurden: w2TotalTax,
    effectiveTaxRate:
      w2Res.grossAnnual > 0 ? round2((w2TotalTax / w2Res.grossAnnual) * 10000) / 10000 : 0,
    netCashTakeHome: w2Res.netPayAnnual,
    netMonthlyCash: round2(w2Res.netPayAnnual / 12),
    totalWealthRetained: w2TotalWealth,
    impliedHourlyRate2080: round2(w2Res.grossAnnual / 2080),
  };

  const contractor = calculateContractorOnly(input);
  const billableHours = Math.max(1, input.billableHoursPerYear);

  const equivalent1099GrossForCashParity = solveRequired1099Gross(
    input,
    w2.netCashTakeHome,
    'netCashTakeHome'
  );
  const equivalent1099GrossForWealthParity = solveRequired1099Gross(
    input,
    w2.totalWealthRetained,
    'totalWealthRetained'
  );

  return {
    taxYear: input.taxYear,
    stateCode: input.stateCode,
    stateName: st.name,
    w2,
    contractor,
    netCashDelta1099MinusW2: round2(contractor.netCashTakeHome - w2.netCashTakeHome),
    totalWealthDelta1099MinusW2: round2(contractor.totalWealthRetained - w2.totalWealthRetained),
    equivalent1099GrossForCashParity,
    equivalent1099HourlyForCashParity: round2(equivalent1099GrossForCashParity / billableHours),
    cashParityMultiplier:
      w2.grossSalary > 0 ? round2((equivalent1099GrossForCashParity / w2.grossSalary) * 100) / 100 : 0,
    equivalent1099GrossForWealthParity,
    equivalent1099HourlyForWealthParity: round2(equivalent1099GrossForWealthParity / billableHours),
  };
}
