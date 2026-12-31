import { calculateAnnualTaxLiability, calculatePayrollWithholding } from './engines';
import { getPeriodsPerYear, round2 } from './helpers';
import { getFederalRules } from '../tax/federal';
import {
  getLocalOptionById,
  getWorkLocalOptionsForState,
  resolveEffectiveLocalRate,
} from '../tax/locals';
import { getStateRules } from '../tax/states';
import type { PaycheckEngineResult, PaycheckInput, SupportedTaxYear } from '../tax/types';

export interface PaycheckMilestone {
  periodNumber: number;
  kind: 'ss_cap' | 'addl_medicare' | 'state_program_cap' | 'local_rate_change';
  label: string;
  detail: string;
}

export interface PaycheckSchedulePeriod {
  periodNumber: number;
  gross: number;
  preTaxBenefits: number;
  preTaxRetirement: number;
  federalTax: number;
  socialSecurity: number;
  medicare: number;
  additionalMedicare: number;
  stateTax: number;
  localTax: number;
  mandatoryPrograms: number;
  postTax: number;
  netPay: number;
  ytdGross: number;
  ytdNet: number;
  ytdFicaWages: number;
  milestones: string[];
}

export interface AnnualPaySchedule {
  taxYear: SupportedTaxYear;
  periodsPerYear: number;
  periods: PaycheckSchedulePeriod[];
  milestones: PaycheckMilestone[];
  firstCheckNet: number;
  lastCheckNet: number;
  minCheckNet: number;
  maxCheckNet: number;
  totals: {
    gross: number;
    preTaxBenefits: number;
    preTaxRetirement: number;
    federalTax: number;
    socialSecurity: number;
    medicare: number;
    additionalMedicare: number;
    stateTax: number;
    localTax: number;
    mandatoryPrograms: number;
    postTax: number;
    netPay: number;
  };
}

export interface W4ReconciliationSummary {
  federalWithheldAnnual: number;
  federalLiabilityAnnual: number;
  federalDeltaAnnual: number; // positive = projected refund; negative = projected balance due
  addlMedicareWithheldAnnual: number;
  addlMedicareLiabilityAnnual: number;
  addlMedicareDeltaAnnual: number;
  combinedFederalDeltaAnnual: number; // positive = refund; negative = owed
  status: 'balanced' | 'refund' | 'owe';
  recommendedExtraStep4cPerPeriod: number;
  periodsPerYear: number;
  summaryText: string;
}

export interface TaxYearDeltaSummary {
  fromYear: 2026;
  toYear: 2027;
  netAnnual2026: number;
  netAnnual2027: number;
  netAnnualDelta: number;
  netPeriodDelta: number;
  federalTaxDelta: number;
  ficaTaxDelta: number;
  stateLocalTaxDelta: number;
  effectiveRateDelta: number;
}

/**
 * Generates an exact period-by-period full-year paycheck calendar (1..N)
 * tracking cumulative YTD Social Security wage cap ($184.5K / $192.3K),
 * Additional Medicare +0.9% threshold ($200K), and capped state mandatory
 * payroll programs (e.g., NJ FLI/TDI, NY PFL, WA PFML, CO FAMLI).
 */
export function generateAnnualPaySchedule(input: PaycheckInput): AnnualPaySchedule {
  const taxYear: SupportedTaxYear = input.taxYear === 2027 ? 2027 : 2026;
  const fedRules = getFederalRules(taxYear);
  const stateRules = getStateRules(input.stateCode, taxYear);
  const programStateRules = getStateRules(input.workStateCode ?? input.stateCode, taxYear);
  const periodsPerYear = getPeriodsPerYear(input.payFrequency);

  // Baseline per-period calculation starting from $0 YTD to obtain stable
  // income-tax, retirement, Section 125, and post-tax amounts per check.
  const baseInput: PaycheckInput = {
    ...input,
    taxYear,
    ytd: {
      ...input.ytd,
      ytdEmployerSsTaxableWages: 0,
      ytdEmployerMedicareTaxableWages: 0,
    },
  };
  const baseResult = calculatePayrollWithholding(baseInput);

  const periodGross = baseResult.grossPeriod;
  const periodSec125 = round2(baseResult.preTaxSection125Period + baseResult.preTaxHsaPeriod);
  const periodRetirement = round2(baseResult.preTax401kPeriod + baseResult.preTax457bPeriod);
  const basePeriodFed = baseResult.federalIncomeTaxPeriod;
  const periodState = baseResult.stateIncomeTaxPeriod;
  const basePeriodLocal = baseResult.localTaxPeriod;
  const periodPostTax = baseResult.postTaxPeriod;

  const localOpt = getLocalOptionById(input.localId ?? stateRules.defaultLocalId, input.stateCode);
  const workLocalOpt =
    input.workStateCode && input.workStateCode !== input.stateCode && input.workLocalId
      ? getWorkLocalOptionsForState(input.workStateCode).find((o) => o.id === input.workLocalId)
      : undefined;
  const versionedOpt =
    localOpt.versionedRates && localOpt.versionedRates.length > 0 && localOpt.type === 'flat_gross'
      ? localOpt
      : workLocalOpt?.versionedRates &&
          workLocalOpt.versionedRates.length > 0 &&
          workLocalOpt.type === 'flat_gross'
        ? workLocalOpt
        : undefined;
  const hasVersionedLocalRates = Boolean(versionedOpt);
  const baseVersionedLocalPeriod = versionedOpt
    ? round2(periodGross * resolveEffectiveLocalRate(versionedOpt, input.payDate))
    : 0;
  const fixedOtherLocalPeriod = round2(Math.max(0, basePeriodLocal - baseVersionedLocalPeriod));
  let prevLocalRate: number | null = null;

  // FICA-taxable wage per period (Gross minus Section 125; 401k/457b remain FICA-taxable)
  const ficaWagePerPeriod = Math.max(0, periodGross - periodSec125);
  const stateProgramWagePerPeriod = periodGross;

  const ssCap = fedRules.fica.socialSecurityWageCap;
  const statutorySsMax = round2(ssCap * fedRules.fica.socialSecurityRate);
  const addlMedThreshold = fedRules.fica.additionalMedicareWithholdingThreshold;

  let ytdFicaWages = 0;
  let ytdStateWages = 0;
  let ytdGross = 0;
  let ytdNet = 0;

  let ssCapAnnounced = false;
  let addlMedAnnounced = false;
  const cappedProgramsAnnounced = new Set<string>();
  const ytdProgramWithheld: Record<string, number> = {};

  const periods: PaycheckSchedulePeriod[] = [];
  const milestones: PaycheckMilestone[] = [];

  let totalGross = 0;
  let totalPreTaxBenefits = 0;
  let totalPreTaxRetirement = 0;
  let totalFederal = 0;
  let totalSS = 0;
  let totalMed = 0;
  let totalAddlMed = 0;
  let totalState = 0;
  let totalLocal = 0;
  let totalMandatory = 0;
  let totalPostTax = 0;
  let totalNet = 0;

  for (let p = 1; p <= periodsPerYear; p += 1) {
    const periodMilestones: string[] = [];

    // 1. Social Security 6.2% up to statutory wage cap (clamped to exact statutory annual max)
    const ssRemaining = Math.max(0, ssCap - ytdFicaWages);
    const ssTaxable = Math.min(ficaWagePerPeriod, ssRemaining);
    const ssPeriodRaw = round2(ssTaxable * fedRules.fica.socialSecurityRate);
    const ssPeriod = round2(Math.min(ssPeriodRaw, Math.max(0, statutorySsMax - totalSS)));

    if (!ssCapAnnounced && ficaWagePerPeriod > 0 && ytdFicaWages + ficaWagePerPeriod >= ssCap) {
      ssCapAnnounced = true;
      const isPartial = ssRemaining > 0 && ssRemaining < ficaWagePerPeriod;
      const tag = isPartial ? 'SS Cap Reached (Partial)' : 'SS Cap Reached ($0 Next)';
      periodMilestones.push(tag);
      milestones.push({
        periodNumber: p,
        kind: 'ss_cap',
        label: `Check #${p}: Social Security 6.2% Cap Hit`,
        detail: isPartial
          ? `YTD FICA wages cross $${ssCap.toLocaleString()}. Partial SS withheld on check #${p}; $0 Social Security on remaining checks.`
          : `YTD FICA wages reach $${ssCap.toLocaleString()}. Social Security drops to $0 on subsequent paychecks.`,
      });
    }

    // 2. Medicare 1.45% uncapped + Additional Medicare 0.9% above $200,000 employer YTD
    const medPeriod = round2(ficaWagePerPeriod * fedRules.fica.medicareRate);
    const prevOverMed = Math.max(0, ytdFicaWages - addlMedThreshold);
    const nextOverMed = Math.max(0, ytdFicaWages + ficaWagePerPeriod - addlMedThreshold);
    const addlMedTaxable = Math.max(0, nextOverMed - prevOverMed);
    const addlMedPeriod = round2(addlMedTaxable * fedRules.fica.additionalMedicareRate);

    if (!addlMedAnnounced && addlMedTaxable > 0) {
      addlMedAnnounced = true;
      periodMilestones.push('+0.9% Addl. Medicare Starts');
      milestones.push({
        periodNumber: p,
        kind: 'addl_medicare',
        label: `Check #${p}: +0.9% Additional Medicare Begins`,
        detail: `YTD employer Medicare wages exceed $${addlMedThreshold.toLocaleString()}, triggering mandatory 0.9% employer withholding.`,
      });
    }

    // 3. State Mandatory Payroll Programs (work-state situs: CA SDI, NY PFL, NJ FLI/TDI, WA PFML, CO FAMLI, OR PLO, MN PFML, CT PL, etc.)
    let mandatoryPeriod = 0;
    for (const prog of programStateRules.mandatoryPrograms) {
      let progCost = 0;
      const prevWithheld = ytdProgramWithheld[prog.id] ?? 0;

      if (prog.wageCap !== null) {
        const rem = Math.max(0, prog.wageCap - ytdStateWages);
        const taxable = Math.min(stateProgramWagePerPeriod, rem);
        progCost = round2(taxable * prog.employeeRate);
      } else {
        progCost = round2(stateProgramWagePerPeriod * prog.employeeRate);
      }

      if (prog.annualMaxWithholding !== undefined) {
        const remMax = Math.max(0, prog.annualMaxWithholding - prevWithheld);
        progCost = round2(Math.min(progCost, remMax));
      }

      const nextWithheld = round2(prevWithheld + progCost);
      ytdProgramWithheld[prog.id] = nextWithheld;

      const hitWageCap =
        prog.wageCap !== null &&
        stateProgramWagePerPeriod > 0 &&
        ytdStateWages + stateProgramWagePerPeriod >= prog.wageCap;
      const hitAnnualMax =
        prog.annualMaxWithholding !== undefined &&
        progCost > 0 &&
        nextWithheld >= prog.annualMaxWithholding - 0.01;

      if (!cappedProgramsAnnounced.has(prog.id) && (hitWageCap || hitAnnualMax)) {
        cappedProgramsAnnounced.add(prog.id);
        periodMilestones.push(`${prog.shortLabel} Cap Hit`);
        const capLabel =
          prog.annualMaxWithholding !== undefined
            ? `$${prog.annualMaxWithholding.toLocaleString()} annual cap`
            : `$${(prog.wageCap ?? 0).toLocaleString()} wage cap`;
        milestones.push({
          periodNumber: p,
          kind: 'state_program_cap',
          label: `Check #${p}: ${prog.shortLabel} Cap Reached`,
          detail: `YTD contributions reach ${capLabel} for ${prog.name}; deduction drops to $0 afterward.`,
        });
      }

      mandatoryPeriod = round2(mandatoryPeriod + progCost);
    }

    // 4. Date-versioned local rate resolution across calendar pay dates (e.g. Philadelphia July 1 rate shift)
    let periodLocalAmt = basePeriodLocal;
    if (hasVersionedLocalRates && versionedOpt) {
      const approxDay = Math.min(365, Math.max(1, Math.round((p / periodsPerYear) * 365)));
      const periodDate =
        periodsPerYear === 1 && /^\d{4}-\d{2}-\d{2}$/.test(input.payDate)
          ? input.payDate
          : new Date(Date.UTC(taxYear, 0, approxDay)).toISOString().slice(0, 10);
      const effLocalRate = resolveEffectiveLocalRate(versionedOpt, periodDate);
      periodLocalAmt = round2(fixedOtherLocalPeriod + periodGross * effLocalRate);
      if (prevLocalRate !== null && Math.abs(effLocalRate - prevLocalRate) > 1e-7) {
        const prevPct = (prevLocalRate * 100).toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
        const nextPct = (effLocalRate * 100).toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
        periodMilestones.push(`${versionedOpt.shortLabel} Rate → ${nextPct}%`);
        milestones.push({
          periodNumber: p,
          kind: 'local_rate_change',
          label: `Check #${p}: ${versionedOpt.shortLabel} Rate Shift (${prevPct}% → ${nextPct}%)`,
          detail: `Mid-year local wage tax schedule transition effective ${periodDate} reduces withholding rate from ${prevPct}% to ${nextPct}%.`,
        });
      }
      prevLocalRate = effLocalRate;
    }

    // Cap per-period federal withholding against actual check outflows (e.g. early checks before SS cap
    // or late checks with +0.9% Additional Medicare) so Gross - PreTax - Taxes - PostTax === Net Pay.
    const nonFedOutflow = round2(
      periodSec125 +
        periodRetirement +
        ssPeriod +
        medPeriod +
        addlMedPeriod +
        periodState +
        periodLocalAmt +
        mandatoryPeriod
    );
    const maxFedForPeriod = Math.max(0, round2(periodGross - nonFedOutflow));
    const periodFed = round2(Math.min(basePeriodFed, maxFedForPeriod));

    const beforePostTaxOutflow = round2(nonFedOutflow + periodFed);
    const availableBeforePostTax = Math.max(0, round2(periodGross - beforePostTaxOutflow));
    const actualPostTax = round2(Math.min(periodPostTax, availableBeforePostTax));
    const netPay = round2(Math.max(0, availableBeforePostTax - actualPostTax));

    ytdFicaWages = round2(ytdFicaWages + ficaWagePerPeriod);
    ytdStateWages = round2(ytdStateWages + stateProgramWagePerPeriod);
    ytdGross = round2(ytdGross + periodGross);
    ytdNet = round2(ytdNet + netPay);

    totalGross = round2(totalGross + periodGross);
    totalPreTaxBenefits = round2(totalPreTaxBenefits + periodSec125);
    totalPreTaxRetirement = round2(totalPreTaxRetirement + periodRetirement);
    totalFederal = round2(totalFederal + periodFed);
    totalSS = round2(totalSS + ssPeriod);
    totalMed = round2(totalMed + medPeriod);
    totalAddlMed = round2(totalAddlMed + addlMedPeriod);
    totalState = round2(totalState + periodState);
    totalLocal = round2(totalLocal + periodLocalAmt);
    totalMandatory = round2(totalMandatory + mandatoryPeriod);
    totalPostTax = round2(totalPostTax + actualPostTax);
    totalNet = round2(totalNet + netPay);

    periods.push({
      periodNumber: p,
      gross: periodGross,
      preTaxBenefits: periodSec125,
      preTaxRetirement: periodRetirement,
      federalTax: periodFed,
      socialSecurity: ssPeriod,
      medicare: medPeriod,
      additionalMedicare: addlMedPeriod,
      stateTax: periodState,
      localTax: periodLocalAmt,
      mandatoryPrograms: mandatoryPeriod,
      postTax: actualPostTax,
      netPay,
      ytdGross,
      ytdNet,
      ytdFicaWages,
      milestones: periodMilestones,
    });
  }

  const netValues = periods.map((p) => p.netPay);
  const firstCheckNet = netValues[0] ?? 0;
  const lastCheckNet = netValues[netValues.length - 1] ?? 0;
  const minCheckNet = netValues.length > 0 ? Math.min(...netValues) : 0;
  const maxCheckNet = netValues.length > 0 ? Math.max(...netValues) : 0;

  return {
    taxYear,
    periodsPerYear,
    periods,
    milestones,
    firstCheckNet,
    lastCheckNet,
    minCheckNet,
    maxCheckNet,
    totals: {
      gross: totalGross,
      preTaxBenefits: totalPreTaxBenefits,
      preTaxRetirement: totalPreTaxRetirement,
      federalTax: totalFederal,
      socialSecurity: totalSS,
      medicare: totalMed,
      additionalMedicare: totalAddlMed,
      stateTax: totalState,
      localTax: totalLocal,
      mandatoryPrograms: totalMandatory,
      postTax: totalPostTax,
      netPay: totalNet,
    },
  };
}

/**
 * Returns true only when the annual paycheck schedule has mid-year milestones
 * and more than 12 pay periods per year (where filtering down to milestone checks is useful).
 */
export function canFilterScheduleMilestones(schedule: AnnualPaySchedule): boolean {
  return schedule.milestones.length > 0 && schedule.periodsPerYear > 12;
}

/**
 * Selects visible schedule rows, automatically falling back to the full period list
 * whenever milestone filtering is unavailable for the active schedule.
 */
export function selectVisibleSchedulePeriods(
  schedule: AnnualPaySchedule,
  onlyMilestones: boolean
): PaycheckSchedulePeriod[] {
  if (!onlyMilestones || !canFilterScheduleMilestones(schedule)) {
    return schedule.periods;
  }
  return schedule.periods.filter(
    (p) =>
      p.periodNumber === 1 ||
      p.periodNumber === schedule.periodsPerYear ||
      p.milestones.length > 0
  );
}

/**
 * Translates the gap between Pub 15-T Withholding and Annual Form 1040 Tax Liability
 * into a concrete Refund vs. Balance Due forecast and actionable W-4 Step 4(c) recommendation.
 */
export function computeW4Reconciliation(
  withholdingResult: PaycheckEngineResult,
  annualResult: PaycheckEngineResult,
  input: PaycheckInput
): W4ReconciliationSummary {
  const periodsPerYear = getPeriodsPerYear(input.payFrequency);
  const federalWithheldAnnual = withholdingResult.federalIncomeTaxAnnual;
  const federalLiabilityAnnual = annualResult.federalIncomeTaxAnnual;
  const federalDeltaAnnual = round2(federalWithheldAnnual - federalLiabilityAnnual);

  const addlMedicareWithheldAnnual = withholdingResult.additionalMedicareAnnual;
  const addlMedicareLiabilityAnnual = annualResult.additionalMedicareAnnual;
  const addlMedicareDeltaAnnual = round2(addlMedicareWithheldAnnual - addlMedicareLiabilityAnnual);

  const combinedFederalDeltaAnnual = round2(federalDeltaAnnual + addlMedicareDeltaAnnual);

  let status: 'balanced' | 'refund' | 'owe' = 'balanced';
  if (combinedFederalDeltaAnnual > 150) {
    status = 'refund';
  } else if (combinedFederalDeltaAnnual < -150) {
    status = 'owe';
  }

  const rawExtraPerPeriod =
    status === 'owe' ? Math.ceil(Math.abs(combinedFederalDeltaAnnual) / periodsPerYear) : 0;
  const availablePaycheckRoom = Math.floor(Math.max(0, withholdingResult.netPayPeriod));
  const recommendedExtraStep4cPerPeriod =
    status === 'owe' ? Math.min(rawExtraPerPeriod, availablePaycheckRoom) : 0;

  let summaryText: string;
  if (status === 'balanced') {
    summaryText =
      'Pub 15-T withholding closely tracks your projected Form 1040 annual liability (within $150/yr). No W-4 Step 4(c) adjustment needed.';
  } else if (status === 'refund') {
    summaryText = `Projected ~$${Math.round(combinedFederalDeltaAnnual).toLocaleString()} federal over-withholding (refund at filing). Consider reviewing W-4 Step 2/3/4(b) if you prefer higher per-paycheck cash flow.`;
  } else if (recommendedExtraStep4cPerPeriod <= 0) {
    summaryText = `Projected ~$${Math.round(Math.abs(combinedFederalDeltaAnnual)).toLocaleString()} federal under-withholding at filing. Paycheck withholding is already at its gross wage limit — consider IRS Form 1040-ES quarterly estimated payments.`;
  } else if (recommendedExtraStep4cPerPeriod < rawExtraPerPeriod) {
    summaryText = `Projected ~$${Math.round(Math.abs(combinedFederalDeltaAnnual)).toLocaleString()} federal under-withholding at filing. Up to +$${recommendedExtraStep4cPerPeriod.toLocaleString()}/check fits in remaining paycheck net pay; cover any remaining balance via IRS Form 1040-ES.`;
  } else {
    summaryText = `Projected ~$${Math.round(Math.abs(combinedFederalDeltaAnnual)).toLocaleString()} federal under-withholding at filing. Adding +$${recommendedExtraStep4cPerPeriod.toLocaleString()}/check to W-4 Step 4(c) closes this gap.`;
  }

  return {
    federalWithheldAnnual,
    federalLiabilityAnnual,
    federalDeltaAnnual,
    addlMedicareWithheldAnnual,
    addlMedicareLiabilityAnnual,
    addlMedicareDeltaAnnual,
    combinedFederalDeltaAnnual,
    status,
    recommendedExtraStep4cPerPeriod,
    periodsPerYear,
    summaryText,
  };
}

/**
 * Computes exact 2026 vs 2027 law-change impact for the current PaycheckInput
 * (IRS inflation brackets, SS wage cap $184.5K -> $192.3K, and state rate shifts).
 */
export function computeTaxYearDelta(input: PaycheckInput, engine: 'withholding' | 'annual'): TaxYearDeltaSummary {
  const run = engine === 'withholding' ? calculatePayrollWithholding : calculateAnnualTaxLiability;
  const monthDay = input.payDate.slice(4) || '-07-15';

  const res2026 = run({
    ...input,
    taxYear: 2026,
    payDate: `2026${monthDay}`,
  });
  const res2027 = run({
    ...input,
    taxYear: 2027,
    payDate: `2027${monthDay}`,
  });

  const fica2026 = res2026.socialSecurityAnnual + res2026.medicareAnnual + res2026.additionalMedicareAnnual;
  const fica2027 = res2027.socialSecurityAnnual + res2027.medicareAnnual + res2027.additionalMedicareAnnual;

  const stateLocal2026 =
    res2026.stateIncomeTaxAnnual + res2026.localTaxAnnual + res2026.mandatoryProgramsAnnual;
  const stateLocal2027 =
    res2027.stateIncomeTaxAnnual + res2027.localTaxAnnual + res2027.mandatoryProgramsAnnual;

  const netAnnualDelta = round2(res2027.netPayAnnual - res2026.netPayAnnual);
  return {
    fromYear: 2026,
    toYear: 2027,
    netAnnual2026: res2026.netPayAnnual,
    netAnnual2027: res2027.netPayAnnual,
    netAnnualDelta,
    netPeriodDelta: round2(netAnnualDelta / Math.max(1, res2027.periodsPerYear)),
    federalTaxDelta: round2(res2027.federalIncomeTaxAnnual - res2026.federalIncomeTaxAnnual),
    ficaTaxDelta: round2(fica2027 - fica2026),
    stateLocalTaxDelta: round2(stateLocal2027 - stateLocal2026),
    effectiveRateDelta: Number((res2027.effectiveTaxRate - res2026.effectiveTaxRate).toFixed(4)),
  };
}
