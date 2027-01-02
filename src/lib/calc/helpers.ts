import type {
  FederalTaxRules,
  PayFrequency,
  PaycheckEngineResult,
  PaycheckInput,
  RetirementPoolInput,
  TaxBracket,
} from '../tax/types';

export function round2(value: number): number {
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return rounded === 0 ? 0 : rounded;
}

export function getPeriodsPerYear(freq: PayFrequency): number {
  switch (freq) {
    case 'weekly':
      return 52;
    case 'biweekly':
      return 26;
    case 'semimonthly':
      return 24;
    case 'monthly':
      return 12;
    case 'annual':
      return 1;
  }
}

export function computeProgressiveTax(taxableIncome: number, brackets: TaxBracket[]): number {
  if (taxableIncome <= 0) return 0;
  let tax = 0;
  for (const b of brackets) {
    if (taxableIncome <= b.min) break;
    const upper = b.max === null ? taxableIncome : Math.min(taxableIncome, b.max);
    const slice = Math.max(0, upper - b.min);
    tax += slice * b.rate;
  }
  return tax;
}

export function getMarginalRate(taxableIncome: number, brackets: TaxBracket[]): number {
  if (taxableIncome <= 0) return brackets[0]?.rate ?? 0;
  let rate = brackets[0]?.rate ?? 0;
  for (const b of brackets) {
    if (taxableIncome > b.min) {
      rate = b.rate;
    }
  }
  return rate;
}

export function computeAnnualGross(input: Pick<
  PaycheckInput,
  'payMode' | 'annualSalary' | 'hourlyRate' | 'hoursPerWeek' | 'overtimeHoursPerWeek' | 'overtimeMultiplier'
>): number {
  if (input.payMode === 'salary') {
    return Math.max(0, input.annualSalary);
  }
  const regularWeekly = Math.max(0, input.hourlyRate) * Math.max(0, input.hoursPerWeek);
  const otHours = Math.max(0, input.overtimeHoursPerWeek ?? 0);
  const otMult = input.overtimeMultiplier ?? 1.5;
  const otWeekly = Math.max(0, input.hourlyRate) * otHours * otMult;
  return round2((regularWeekly + otWeekly) * 52);
}

export function getEffectivePoolLimit(
  baseLimit: number,
  ageBracket: RetirementPoolInput['ageBracket'],
  fed: FederalTaxRules
): number {
  if (ageBracket === 'age60to63') {
    return baseLimit + fed.retirementLimits.superCatchup60To63;
  }
  if (ageBracket === 'age50to59' || ageBracket === 'age64plus') {
    return baseLimit + fed.retirementLimits.catchup50Plus;
  }
  return baseLimit;
}

/**
 * Evaluates 401(k)/403(b) and 457(b) as STRICTLY INDEPENDENT contribution limit pools.
 * A worker contributing $24,500 to 401(k) and $24,500 to 457(b) gets $49,000 total pre-tax deferral.
 */
export function evaluateIndependentRetirementPools(
  pool401k: RetirementPoolInput,
  pool457b: RetirementPoolInput,
  fed: FederalTaxRules,
  grossAnnual: number,
  maxDeferrableGross: number = grossAnnual
): {
  allowed401kAnnual: number;
  allowed457bAnnual: number;
  mandatoryRothCatchupAnnual: number;
  limit401k: number;
  limit457b: number;
  warnings: string[];
} {
  const warnings: string[] = [];
  const limit401k = getEffectivePoolLimit(fed.retirementLimits.limit401k403b, pool401k.ageBracket, fed);
  const limit457b = getEffectivePoolLimit(fed.retirementLimits.limit457bSeparate, pool457b.ageBracket, fed);

  const req401k = Math.max(0, pool401k.annualContribution);
  const req457b = Math.max(0, pool457b.annualContribution);

  const remaining401k = Math.max(0, limit401k - Math.max(0, pool401k.ytdAmount));
  const remaining457b = Math.max(0, limit457b - Math.max(0, pool457b.ytdAmount));

  let allowed401kAnnual = Math.min(req401k, limit401k);
  let allowed457bAnnual = Math.min(req457b, limit457b);
  let mandatoryRothCatchupAnnual = 0;

  if (req401k > limit401k) {
    const noticeRef = fed.taxYear === 2027 ? 'Notice 2026-66' : 'Notice 2025-67';
    warnings.push(
      `401(k)/403(b) contribution capped at ${fed.taxYear} statutory limit of $${limit401k.toLocaleString()} (${noticeRef}).`
    );
  }
  if (pool401k.ytdAmount > 0 && remaining401k === 0) {
    warnings.push(`YTD 401(k)/403(b) has reached the $${limit401k.toLocaleString()} annual cap.`);
  }
  if (req457b > limit457b) {
    warnings.push(
      `457(b) contribution capped at its independent ${fed.taxYear} limit of $${limit457b.toLocaleString()} (tracked separately from 401(k)).`
    );
  }
  if (pool457b.ytdAmount > 0 && remaining457b === 0) {
    warnings.push(`YTD 457(b) has reached the $${limit457b.toLocaleString()} annual cap.`);
  }

  // Mandatory Roth Catch-up (SECURE 2.0 § 603 / Notice 2026-66)
  const isCatchupAge =
    pool401k.ageBracket === 'age50to59' ||
    pool401k.ageBracket === 'age60to63' ||
    pool401k.ageBracket === 'age64plus';
  if (isCatchupAge && pool401k.mandatoryRothCatchup && allowed401kAnnual > fed.retirementLimits.limit401k403b) {
    mandatoryRothCatchupAnnual = round2(allowed401kAnnual - fed.retirementLimits.limit401k403b);
    allowed401kAnnual = fed.retirementLimits.limit401k403b;
  } else if (
    isCatchupAge &&
    req401k > fed.retirementLimits.limit401k403b &&
    grossAnnual > fed.retirementLimits.mandatoryRothCatchupPriorFicaThreshold
  ) {
    warnings.push(
      `High-earner catch-up rule: employees with prior-year FICA wages above $${fed.retirementLimits.mandatoryRothCatchupPriorFicaThreshold.toLocaleString()} must direct catch-up deferrals into Roth (after-tax) contributions.`
    );
  }

  // Prevent deferrals exceeding available gross pay (including $0 salary!)
  const availableGross = Math.max(0, maxDeferrableGross);
  const totalReq = allowed401kAnnual + allowed457bAnnual + mandatoryRothCatchupAnnual;
  if (availableGross <= 0) {
    allowed401kAnnual = 0;
    allowed457bAnnual = 0;
    mandatoryRothCatchupAnnual = 0;
  } else if (totalReq > availableGross) {
    const scale = availableGross / totalReq;
    allowed401kAnnual = round2(allowed401kAnnual * scale);
    allowed457bAnnual = round2(allowed457bAnnual * scale);
    mandatoryRothCatchupAnnual = round2(mandatoryRothCatchupAnnual * scale);
  }

  if (mandatoryRothCatchupAnnual > 0) {
    warnings.push(
      `SECURE 2.0 § 603 active: $${mandatoryRothCatchupAnnual.toLocaleString()} catch-up above the $${fed.retirementLimits.limit401k403b.toLocaleString()} base limit is routed to Roth (after-tax) withholding and does not reduce taxable income.`
    );
  }

  return {
    allowed401kAnnual: round2(allowed401kAnnual),
    allowed457bAnnual: round2(allowed457bAnnual),
    mandatoryRothCatchupAnnual: round2(mandatoryRothCatchupAnnual),
    limit401k,
    limit457b,
    warnings,
  };
}

/**
 * Evaluates pre-tax payroll HSA contributions against IRS annual self-only / family limits
 * (Rev. Proc. 2025-19 for 2026: $4,400 / $8,750; 2027: $4,500 / $9,000; +$1,000 age 55+ catch-up).
 */
export function evaluateHsaContribution(
  requestedHsaAnnual: number,
  coverage: 'self' | 'family' = 'self',
  ageBracket: RetirementPoolInput['ageBracket'],
  fed: FederalTaxRules,
  maxAvailableGross: number
): {
  allowedHsaAnnual: number;
  limit: number;
  warning?: string;
} {
  const baseLimit = coverage === 'family' ? fed.hsaLimits.family : fed.hsaLimits.selfOnly;
  const includesCatchup = ageBracket === 'age60to63' || ageBracket === 'age64plus';
  const limit = baseLimit + (includesCatchup ? fed.hsaLimits.catchup55Plus : 0);
  const req = Math.max(0, Number.isFinite(requestedHsaAnnual) ? requestedHsaAnnual : 0);
  const cappedByLimit = Math.min(req, limit);
  const allowedHsaAnnual = round2(Math.min(cappedByLimit, Math.max(0, maxAvailableGross)));

  let warning: string | undefined;
  if (req > limit) {
    const revProc = fed.taxYear === 2027 ? '2027 IRS HSA limits' : 'IRS Rev. Proc. 2025-19';
    warning = `HSA contribution capped at ${fed.taxYear} ${coverage === 'family' ? 'family' : 'self-only'} limit of $${limit.toLocaleString()} (${revProc}${includesCatchup ? ', including $1,000 age 55+ catch-up' : ''}).`;
  }

  return { allowedHsaAnnual, limit, warning };
}

export function formatCurrency(amount: number, showSign = false): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (amount < 0) return `-${formatted}`;
  if (showSign && amount > 0) return `+${formatted}`;
  return formatted;
}

export function formatCurrencyWhole(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  return amount < 0 ? `-${formatted}` : formatted;
}

export function formatPercent(ratio: number, decimals = 2): string {
  return `${(ratio * 100).toFixed(decimals)}%`;
}

export function createDefaultPaycheckInput(overrides?: Partial<PaycheckInput>): PaycheckInput {
  return {
    taxYear: 2026,
    payDate: '2026-07-15',
    stateCode: 'TX',
    filingStatus: 'single',
    payFrequency: 'biweekly',
    payMode: 'salary',
    annualSalary: 85000,
    hourlyRate: 40.87,
    hoursPerWeek: 40,
    overtimeHoursPerWeek: 0,
    overtimeMultiplier: 1.5,
    section125Annual: 2600,
    hsaAnnual: 0,
    hsaCoverage: 'self',
    retirement401k403b: {
      annualContribution: 5100,
      ytdAmount: 0,
      ageBracket: 'under50',
    },
    retirement457b: {
      annualContribution: 0,
      ytdAmount: 0,
      ageBracket: 'under50',
    },
    postTaxDeductionsAnnual: 0,
    w4: {
      step2MultipleJobs: false,
      step3DependentsCredit: 0,
      step4aOtherIncome: 0,
      step4bDeductions: 0,
      step4cExtraWithholdingPerPeriod: 0,
    },
    ytd: {
      remainingPayPeriods: undefined,
      ytdEmployerSsTaxableWages: 0,
      ytdEmployerMedicareTaxableWages: 0,
      ytdEmployerSsWithheld: 0,
      ytdEmployerMedicareWithheld: 0,
      ytdAllEmployersGrossTaxableIncome: 0,
      ytdFedWithheld: 0,
      ytdStateWithheld: 0,
      ytdBonusWages: 0,
    },
    obbbaOvertimeDeduction: 0,
    obbbaTipDeduction: 0,
    ...overrides,
  };
}

export function formatCrossStateJurisdictionBadge(
  summary: NonNullable<PaycheckEngineResult['crossStateSummary']>
): string {
  const pair = `${summary.workStateCode}→${summary.residenceStateCode}`;
  if (summary.mode === 'reciprocity') {
    return `${pair} · ${summary.reciprocityForm ?? 'Reciprocity'}`;
  }
  if (summary.mode === 'no_state_income_tax') {
    return `${pair} · No State Income Tax`;
  }
  if (summary.mode === 'single_taxing_state') {
    return summary.workStateHasNoIncomeTax
      ? `${pair} · ${summary.residenceStateCode} Residence Tax`
      : `${pair} · ${summary.workStateCode} Non-Res Tax`;
  }
  return `${pair} · Dual-State Credit`;
}

export function formatCrossStateCsvStateTaxLabel(
  summary: NonNullable<PaycheckEngineResult['crossStateSummary']>,
  residenceStateName: string
): string {
  if (summary.mode === 'reciprocity') {
    return `${residenceStateName} State Tax (${summary.workStateCode} Exempt · ${summary.reciprocityForm ?? 'Reciprocity'})`;
  }
  if (summary.mode === 'no_state_income_tax') {
    return `State Income Tax (${summary.workStateCode} & ${summary.residenceStateCode} — No Income Tax)`;
  }
  if (summary.mode === 'single_taxing_state') {
    return summary.workStateHasNoIncomeTax
      ? `${residenceStateName} State Income Tax (${summary.workStateCode} No Income Tax)`
      : `${summary.workStateCode} Non-Resident State Tax (${summary.residenceStateCode} No Income Tax)`;
  }
  return `Combined State Tax (${summary.workStateCode} Work + ${summary.residenceStateCode} Credit)`;
}

/**
 * Formats a complete, self-reconciling text summary of a paycheck result for clipboard copy,
 * explicitly itemizing Pre-Tax and Post-Tax deductions so Gross - Deductions - Taxes === Net Pay.
 */
export function formatPaycheckSummaryText(params: {
  result: PaycheckEngineResult;
  taxYear: number;
  stateName: string;
  frequencyLabel: string;
}): string {
  const { result, taxYear, stateName, frequencyLabel } = params;
  const ficaAnnual = round2(
    result.socialSecurityAnnual + result.medicareAnnual + result.additionalMedicareAnnual
  );
  const stateLocalAnnual = round2(
    result.stateIncomeTaxAnnual + result.localTaxAnnual + result.mandatoryProgramsAnnual
  );
  const preTaxAnnual = round2(
    result.preTaxSection125Annual +
      result.preTaxHsaAnnual +
      result.preTax401kAnnual +
      result.preTax457bAnnual
  );
  const postTaxAnnual = round2(result.postTaxAnnual);
  const takeHomePct =
    result.grossAnnual > 0
      ? Math.max(0, Math.min(100, (result.netPayAnnual / result.grossAnnual) * 100))
      : 0;

  const jurisdictionLabel = result.crossStateSummary
    ? `Work ${result.crossStateSummary.workStateCode} → Home ${result.crossStateSummary.residenceStateCode} (${
        result.crossStateSummary.mode === 'reciprocity'
          ? `Reciprocity ${result.crossStateSummary.reciprocityForm ?? ''}`.trim()
          : result.crossStateSummary.mode === 'no_state_income_tax'
            ? 'No State Income Tax'
            : result.crossStateSummary.mode === 'single_taxing_state'
              ? result.crossStateSummary.workStateHasNoIncomeTax
                ? `${result.crossStateSummary.residenceStateCode} Residence Tax Only`
                : `${result.crossStateSummary.workStateCode} Non-Res Tax Only`
              : 'Dual-State Credit'
      })`
    : stateName;

  const lines: string[] = [
    `US Paycheck Studio (${taxYear} · ${jurisdictionLabel} · ${result.engine === 'withholding' ? 'Pub 15-T' : 'Annual'})`,
    `Gross Annual: ${formatCurrency(result.grossAnnual)} (${formatCurrency(result.grossPeriod)} / ${frequencyLabel})`,
  ];

  if (preTaxAnnual > 0) {
    const parts: string[] = [];
    if (result.preTaxSection125Annual > 0) {
      parts.push(`Sec 125 ${formatCurrency(result.preTaxSection125Annual)}`);
    }
    if (result.preTaxHsaAnnual > 0) {
      parts.push(`HSA ${formatCurrency(result.preTaxHsaAnnual)}`);
    }
    if (result.preTax401kAnnual > 0) {
      parts.push(`401(k) ${formatCurrency(result.preTax401kAnnual)}`);
    }
    if (result.preTax457bAnnual > 0) {
      parts.push(`457(b) ${formatCurrency(result.preTax457bAnnual)}`);
    }
    lines.push(`Pre-Tax Deductions (${parts.join(' + ')}): -${formatCurrency(preTaxAnnual)}/yr`);
  }

  lines.push(`Federal Income Tax: -${formatCurrency(result.federalIncomeTaxAnnual)}/yr`);
  lines.push(`FICA (SS + Medicare): -${formatCurrency(ficaAnnual)}/yr`);
  if (result.localTaxAnnual > 0) {
    lines.push(
      `State / Local (${result.localLabelApplied}) / Mandatory: -${formatCurrency(stateLocalAnnual)}/yr`
    );
  } else {
    lines.push(`State / Local / Mandatory: -${formatCurrency(stateLocalAnnual)}/yr`);
  }

  if (postTaxAnnual > 0) {
    const rothCatchup = round2(result.mandatoryRothCatchupAnnual ?? 0);
    const otherPostTax = round2(Math.max(0, postTaxAnnual - rothCatchup));
    if (rothCatchup > 0 && otherPostTax > 0) {
      lines.push(
        `Post-Tax Deductions (Mandatory Roth Catch-Up ${formatCurrency(rothCatchup)} + Other ${formatCurrency(otherPostTax)}): -${formatCurrency(postTaxAnnual)}/yr`
      );
    } else if (rothCatchup > 0) {
      lines.push(`Mandatory Roth Catch-Up (SECURE 2.0): -${formatCurrency(rothCatchup)}/yr`);
    } else {
      lines.push(`Post-Tax Deductions: -${formatCurrency(postTaxAnnual)}/yr`);
    }
  }

  lines.push(
    `Net Take-Home: ${formatCurrency(result.netPayAnnual)}/yr (${formatCurrency(result.netPayPeriod)} / paycheck · ${takeHomePct.toFixed(1)}%)`
  );

  return lines.join('\n');
}
