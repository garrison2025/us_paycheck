import { getStateConformity } from '../tax/conformity';
import { getFederalRules } from '../tax/federal';
import {
  getLocalOptionById,
  getWorkLocalOptionsForState,
  resolveEffectiveLocalRate,
} from '../tax/locals';
import { evaluateReciprocityRule } from '../tax/reciprocity';
import { getStateRules } from '../tax/states';
import type {
  FederalTaxRules,
  FilingStatus,
  LocalTaxOption,
  MandatoryProgramBreakdown,
  PaycheckEngineResult,
  PaycheckInput,
  StateCode,
  TaxBracket,
} from '../tax/types';
import {
  computeAnnualGross,
  computeProgressiveTax,
  evaluateHsaContribution,
  evaluateIndependentRetirementPools,
  getMarginalRate,
  getPeriodsPerYear,
  round2,
} from './helpers';

/**
 * Helper to compute single-state annual income tax, taxable income, and Layer 4 conformity notes
 * for any US jurisdiction (50 states + DC). Supports flat, progressive, surtax, and credit rules.
 */
function computeSingleStateTaxAnnual(params: {
  stateCode: StateCode;
  taxYear: 2026 | 2027;
  filingStatus: FilingStatus;
  grossAnnual: number;
  section125Annual: number;
  hsaAnnual: number;
  preTax401kAnnual: number;
  preTax457bAnnual: number;
  obbbaOvertimeDeduction: number;
  obbbaTipDeduction: number;
  engine: 'withholding' | 'annual';
}): {
  stateTaxableIncome: number;
  stateIncomeTaxAnnual: number;
  conformityNotes: string[];
} {
  const {
    stateCode,
    taxYear,
    filingStatus,
    grossAnnual,
    section125Annual,
    hsaAnnual,
    preTax401kAnnual,
    preTax457bAnnual,
    obbbaOvertimeDeduction,
    obbbaTipDeduction,
    engine,
  } = params;

  const state = getStateRules(stateCode, taxYear);
  const conformity = getStateConformity(stateCode);
  const conformityNotes: string[] = [];

  const pushConformityNote = (note: string) => {
    if (!conformityNotes.includes(note)) {
      conformityNotes.push(note);
    }
  };

  // Layer 4: State-specific pre-tax deductions based on conformity (including CA & NJ HSA add-back)
  const stateSection125 = conformity.section125PreTaxConforms ? section125Annual : 0;
  const stateHsa = conformity.hsaPreTaxConforms ? hsaAnnual : 0;
  const stateRetirement = conformity.traditional401kPreTaxConforms
    ? preTax401kAnnual + preTax457bAnnual
    : 0;

  if (!conformity.section125PreTaxConforms && section125Annual > 0) {
    pushConformityNote(conformity.conformitySummary);
  }
  if (!conformity.hsaPreTaxConforms && hsaAnnual > 0) {
    const cleanCitation = conformity.statutoryNote.replace(/\.+$/, '');
    pushConformityNote(
      `${state.name} HSA Add-Back: Payroll HSA contributions ($${Math.round(hsaAnnual).toLocaleString()}/yr) remain exempt from federal income tax and FICA, but do NOT reduce ${state.code} state taxable wages (${cleanCitation}).`
    );
  }
  if (!conformity.traditional401kPreTaxConforms && preTax401kAnnual + preTax457bAnnual > 0) {
    pushConformityNote(conformity.conformitySummary);
  }

  let stateAgi = Math.max(0, grossAnnual - stateSection125 - stateHsa - stateRetirement);

  // Apply OBBBA deductions to state ONLY if state conforms per deduction type (overtime vs. tips independently)
  if (engine === 'annual') {
    let stateObbbaDeduction = 0;
    let hasNonConformingObbba = false;
    if (obbbaOvertimeDeduction > 0) {
      if (conformity.overtimeDeductionConforms) {
        stateObbbaDeduction += obbbaOvertimeDeduction;
      } else {
        hasNonConformingObbba = true;
      }
    }
    if (obbbaTipDeduction > 0) {
      if (conformity.tipDeductionConforms) {
        stateObbbaDeduction += obbbaTipDeduction;
      } else {
        hasNonConformingObbba = true;
      }
    }
    if (stateObbbaDeduction > 0) {
      stateAgi = Math.max(0, stateAgi - stateObbbaDeduction);
    }
    if (hasNonConformingObbba) {
      pushConformityNote(conformity.conformitySummary);
    }
  }

  const payroll27 = engine === 'withholding' && taxYear === 2027;
  const ncPayroll = payroll27 && stateCode === 'NC';
  const vaPayroll = payroll27 && stateCode === 'VA';
  const stdDed = ncPayroll ? (filingStatus === 'hoh' ? 19125 : 12750)
    : vaPayroll ? 9200 : state.standardDeduction[filingStatus] ?? 0;
  if (ncPayroll) pushConformityNote('NC-4 estimate assumes zero allowances and rounds each check to whole dollars.');
  if (vaPayroll) pushConformityNote('VA-4 estimate assumes one personal exemption per adult, no additional exemptions and no extra withholding.');
  const persEx = state.personalExemption?.[filingStatus] ?? 0;
  const stateTaxableIncome = Math.max(0, stateAgi - stdDed - persEx);
  const credit = state.personalExemptionCredit?.[filingStatus] ?? 0;

  let stateIncomeTaxAnnual = 0;
  if (state.taxType === 'flat' && state.flatRate) {
    stateIncomeTaxAnnual = stateTaxableIncome * (ncPayroll ? 0.0359 : state.flatRate);
    if (state.surtax && stateTaxableIncome > state.surtax.threshold) {
      stateIncomeTaxAnnual += (stateTaxableIncome - state.surtax.threshold) * state.surtax.rate;
    }
    stateIncomeTaxAnnual = Math.max(0, stateIncomeTaxAnnual - credit);
  } else if (state.taxType === 'progressive' && state.brackets) {
    const brackets = state.brackets[filingStatus];
    stateIncomeTaxAnnual = computeProgressiveTax(stateTaxableIncome, brackets);
    stateIncomeTaxAnnual = Math.max(0, stateIncomeTaxAnnual - credit);
  }

  return {
    stateTaxableIncome,
    stateIncomeTaxAnnual: round2(stateIncomeTaxAnnual),
    conformityNotes,
  };
}

/**
 * Helper to compute State + Local + Mandatory State Payroll Programs
 * respecting Layer 2 (State & Multi-State Reciprocity/Credit), Layer 3 (Date-Versioned Local), and Layer 4 (Conformity).
 */
function computeStateLocalAndPrograms(params: {
  input: PaycheckInput;
  grossAnnual: number;
  grossPeriod: number;
  periods: number;
  section125Annual: number;
  hsaAnnual: number;
  preTax401kAnnual: number;
  preTax457bAnnual: number;
  obbbaOvertimeDeduction: number;
  obbbaTipDeduction: number;
  engine: 'withholding' | 'annual';
}): {
  stateIncomeTaxAnnual: number;
  stateIncomeTaxPeriod: number;
  localTaxAnnual: number;
  localTaxPeriod: number;
  localRateApplied: number;
  localLabelApplied: string;
  mandatoryPrograms: MandatoryProgramBreakdown[];
  mandatoryProgramsAnnual: number;
  mandatoryProgramsPeriod: number;
  conformityNotes: string[];
  crossStateSummary?: PaycheckEngineResult['crossStateSummary'];
} {
  const {
    input,
    grossAnnual,
    grossPeriod,
    periods,
    section125Annual,
    hsaAnnual,
    preTax401kAnnual,
    preTax457bAnnual,
    obbbaOvertimeDeduction,
    obbbaTipDeduction,
    engine,
  } = params;

  const taxYear = input.taxYear as 2026 | 2027;
  const residenceStateCode = input.stateCode;
  const workStateCode = input.workStateCode ?? input.stateCode;
  const isCrossState = workStateCode !== residenceStateCode;

  const resState = getStateRules(residenceStateCode, taxYear);
  const localOpt = getLocalOptionById(input.localId ?? resState.defaultLocalId, residenceStateCode);

  const resCalc = computeSingleStateTaxAnnual({
    stateCode: residenceStateCode,
    taxYear,
    filingStatus: input.filingStatus,
    grossAnnual,
    section125Annual,
    hsaAnnual,
    preTax401kAnnual,
    preTax457bAnnual,
    obbbaOvertimeDeduction,
    obbbaTipDeduction,
    engine,
  });

  const conformityNotes: string[] = [...resCalc.conformityNotes];
  let stateIncomeTaxAnnual = resCalc.stateIncomeTaxAnnual;
  let crossStateSummary: PaycheckEngineResult['crossStateSummary'];

  let workCalcCache: {
    stateTaxableIncome: number;
    stateIncomeTaxAnnual: number;
    conformityNotes: string[];
  } | null = null;
  const getWorkCalc = () => {
    if (!workCalcCache) {
      workCalcCache = computeSingleStateTaxAnnual({
        stateCode: workStateCode,
        taxYear,
        filingStatus: input.filingStatus,
        grossAnnual,
        section125Annual,
        hsaAnnual,
        preTax401kAnnual,
        preTax457bAnnual,
        obbbaOvertimeDeduction,
        obbbaTipDeduction,
        engine,
      });
    }
    return workCalcCache;
  };

  if (isCrossState) {
    const reciprocity = evaluateReciprocityRule(workStateCode, residenceStateCode, false);
    if (reciprocity.hasReciprocity) {
      crossStateSummary = {
        mode: 'reciprocity',
        workStateCode,
        residenceStateCode,
        workStateHasNoIncomeTax: reciprocity.workStateHasNoIncomeTax,
        residenceStateHasNoIncomeTax: reciprocity.residenceStateHasNoIncomeTax,
        reciprocityForm: reciprocity.reciprocityForm,
        workStateIncomeTaxAnnual: 0,
        residenceStateTaxBeforeCreditAnnual: resCalc.stateIncomeTaxAnnual,
        residentTaxCreditAnnual: 0,
        residenceStateNetTaxAnnual: resCalc.stateIncomeTaxAnnual,
        combinedStateIncomeTaxAnnual: resCalc.stateIncomeTaxAnnual,
        mandatoryProgramsSitus: workStateCode,
        convenienceRuleApplies: false,
        summaryNote: reciprocity.summary,
      };
    } else {
      const workCalc = getWorkCalc();
      for (const note of workCalc.conformityNotes) {
        if (!conformityNotes.includes(note)) {
          conformityNotes.push(note);
        }
      }
      const residentTaxCreditAnnual = round2(
        Math.min(workCalc.stateIncomeTaxAnnual, resCalc.stateIncomeTaxAnnual)
      );
      const residenceStateNetTaxAnnual = round2(
        Math.max(0, resCalc.stateIncomeTaxAnnual - residentTaxCreditAnnual)
      );
      const combinedStateIncomeTaxAnnual = round2(
        workCalc.stateIncomeTaxAnnual + residenceStateNetTaxAnnual
      );
      stateIncomeTaxAnnual = combinedStateIncomeTaxAnnual;
      crossStateSummary = {
        mode:
          reciprocity.mode === 'no_state_income_tax' || reciprocity.mode === 'single_taxing_state'
            ? reciprocity.mode
            : 'dual_state_credit',
        workStateCode,
        residenceStateCode,
        workStateHasNoIncomeTax: reciprocity.workStateHasNoIncomeTax,
        residenceStateHasNoIncomeTax: reciprocity.residenceStateHasNoIncomeTax,
        workStateIncomeTaxAnnual: workCalc.stateIncomeTaxAnnual,
        residenceStateTaxBeforeCreditAnnual: resCalc.stateIncomeTaxAnnual,
        residentTaxCreditAnnual,
        residenceStateNetTaxAnnual,
        combinedStateIncomeTaxAnnual,
        mandatoryProgramsSitus: workStateCode,
        convenienceRuleApplies: reciprocity.convenienceRuleApplies,
        summaryNote: reciprocity.summary,
      };
    }
  }

  const ncCheck = !isCrossState && residenceStateCode === 'NC' && taxYear === 2027 && engine === 'withholding';
  const stateIncomeTaxPeriod = ncCheck
    ? Math.round(resCalc.stateTaxableIncome * 359 / (10000 * periods))
    : round2(stateIncomeTaxAnnual / periods);
  if (ncCheck) stateIncomeTaxAnnual = stateIncomeTaxPeriod * periods;

  const computeLocalTaxForOption = (
    opt: LocalTaxOption,
    stateTaxableIncome: number,
    stateTaxAmt: number
  ): { rate: number; annual: number } => {
    const rate = resolveEffectiveLocalRate(opt, input.payDate);
    let annual = 0;
    if (opt.type === 'flat_gross') {
      annual = grossAnnual * rate;
    } else if (opt.type === 'flat_taxable') {
      annual = stateTaxableIncome * rate;
    } else if (opt.type === 'progressive_nyc' && opt.brackets) {
      annual = computeProgressiveTax(stateTaxableIncome, opt.brackets[input.filingStatus]);
    } else if (opt.type === 'surcharge_of_state') {
      annual = stateTaxAmt * rate;
    } else if (opt.type === 'pa_eit_lst') {
      const lstAnnual = grossAnnual >= 12000 ? (opt.annualFlatTax ?? 0) : 0;
      annual = grossAnnual * rate + lstAnnual;
    }
    return { rate, annual: round2(annual) };
  };

  // Layer 3: Residence Local Tax + Optional Cross-State Work-City Local Tax (with payDate resolution!)
  const resLocal = computeLocalTaxForOption(
    localOpt,
    resCalc.stateTaxableIncome,
    resCalc.stateIncomeTaxAnnual
  );
  let resolvedLocalRate = resLocal.rate;
  let localTaxAnnual = resLocal.annual;
  let localLabelApplied = localOpt.label;

  if (isCrossState && input.workLocalId) {
    const validWorkLocals = getWorkLocalOptionsForState(workStateCode);
    const workLocalOpt = validWorkLocals.find((o) => o.id === input.workLocalId);
    if (workLocalOpt && workLocalOpt.type !== 'none') {
      const workCalc = getWorkCalc();
      const workLocal = computeLocalTaxForOption(
        workLocalOpt,
        workCalc.stateTaxableIncome,
        workCalc.stateIncomeTaxAnnual
      );
      if (crossStateSummary) {
        crossStateSummary = {
          ...crossStateSummary,
          workLocalTaxAnnual: workLocal.annual,
          workLocalLabelApplied: workLocalOpt.label,
        };
      }
      if (workLocal.annual > 0 || workLocal.rate > 0) {
        if (localTaxAnnual > 0) {
          localLabelApplied = `${localOpt.shortLabel} + ${workLocalOpt.shortLabel}`;
          resolvedLocalRate = round2((resLocal.rate + workLocal.rate) * 10000) / 10000;
        } else {
          localLabelApplied = workLocalOpt.label;
          resolvedLocalRate = workLocal.rate;
        }
        localTaxAnnual = round2(localTaxAnnual + workLocal.annual);
      }
    }
  }
  const localTaxPeriod = round2(localTaxAnnual / periods);

  // Layer 2: Mandatory State Payroll Insurance Programs — always follow WORK STATE employment situs
  const situsState = getStateRules(workStateCode, taxYear);
  const mandatoryPrograms: MandatoryProgramBreakdown[] = situsState.mandatoryPrograms.map((prog) => {
    let annualAmt = 0;
    let periodAmt = 0;

    const hasExplicitYtdForProg =
      input.ytd.ytdEmployerSsTaxableWages > 0 || input.ytd.ytdEmployerMedicareTaxableWages > 0;
    if (engine === 'withholding' && hasExplicitYtdForProg && prog.wageCap !== null) {
      const rawAnnual = Math.min(grossAnnual, prog.wageCap) * prog.employeeRate;
      annualAmt = round2(
        prog.annualMaxWithholding !== undefined
          ? Math.min(rawAnnual, prog.annualMaxWithholding)
          : rawAnnual
      );
      const ytdWages = Math.max(
        input.ytd.ytdEmployerSsTaxableWages,
        input.ytd.ytdEmployerMedicareTaxableWages
      );
      const taxablePeriodWages = Math.max(0, Math.min(grossPeriod, prog.wageCap - ytdWages));
      let rawPeriod = taxablePeriodWages * prog.employeeRate;
      if (prog.annualMaxWithholding !== undefined) {
        const ytdEstWithheld = Math.min(ytdWages, prog.wageCap) * prog.employeeRate;
        const remainingDollarCap = Math.max(0, prog.annualMaxWithholding - ytdEstWithheld);
        rawPeriod = Math.min(rawPeriod, remainingDollarCap);
      }
      periodAmt = round2(rawPeriod);
    } else {
      const taxableAnnual = prog.wageCap === null ? grossAnnual : Math.min(grossAnnual, prog.wageCap);
      annualAmt = taxableAnnual * prog.employeeRate;
      if (prog.annualMaxWithholding !== undefined) {
        annualAmt = Math.min(annualAmt, prog.annualMaxWithholding);
      }
      annualAmt = round2(annualAmt);
      periodAmt = round2(annualAmt / periods);
    }

    return {
      id: prog.id,
      name: prog.name,
      shortLabel: prog.shortLabel,
      totalRate: prog.totalRate,
      employeeRate: prog.employeeRate,
      periodAmount: periodAmt,
      annualAmount: annualAmt,
    };
  });

  const mandatoryProgramsAnnual = round2(
    mandatoryPrograms.reduce((acc, p) => acc + p.annualAmount, 0)
  );
  const mandatoryProgramsPeriod = round2(
    mandatoryPrograms.reduce((acc, p) => acc + p.periodAmount, 0)
  );

  return {
    stateIncomeTaxAnnual,
    stateIncomeTaxPeriod,
    localTaxAnnual,
    localTaxPeriod,
    localRateApplied: resolvedLocalRate,
    localLabelApplied,
    mandatoryPrograms,
    mandatoryProgramsAnnual,
    mandatoryProgramsPeriod,
    conformityNotes,
    crossStateSummary,
  };
}

/**
 * Helper: IRS Pub 15-T Step 2 (Multiple Jobs Checkbox) uses half-width brackets
 * and half standard deduction compared to the standard table.
 */
function getPub15TBrackets(
  fed: FederalTaxRules,
  filingStatus: FilingStatus,
  step2Checked: boolean
): { stdDeduction: number; brackets: TaxBracket[] } {
  const baseStd = fed.standardDeduction[filingStatus];
  const baseBrackets = fed.brackets[filingStatus];

  if (!step2Checked) {
    return { stdDeduction: baseStd, brackets: baseBrackets };
  }
  return {
    stdDeduction: baseStd / 2,
    brackets: baseBrackets.map((b) => ({
      min: b.min / 2,
      max: b.max === null ? null : b.max / 2,
      rate: b.rate,
    })),
  };
}

/**
 * ENGINE 1: Payroll Withholding Engine (IRS Pub 15-T + Current-Employer YTD FICA)
 *
 * Key legal distinctions from Annual Engine:
 * 1. Uses IRS Pub 15-T Percentage Method (Step 1a -> 1i -> Step 2 -> Step 3 -> Step 4).
 * 2. Additional Medicare (+0.9%) triggers strictly at $200,000 current-employer YTD Medicare wages
 *    REGARDLESS of filing status (even for MFJ!).
 * 3. Social Security 6.2% caps using current-employer `ytdEmployerSsTaxableWages`.
 * 4. OBBBA overtime/tips deductions do NOT alter FICA withholding on the paycheck.
 */
export function calculatePayrollWithholding(input: PaycheckInput): PaycheckEngineResult {
  const fed = getFederalRules(input.taxYear);
  const periods = getPeriodsPerYear(input.payFrequency);
  const grossAnnual = computeAnnualGross(input);
  const grossPeriod = round2(grossAnnual / periods);

  // Pre-tax Section 125 (reduces BOTH federal income tax AND FICA)
  let section125Annual = round2(Math.min(Math.max(0, input.section125Annual), grossAnnual));
  let section125Period = round2(section125Annual / periods);

  // Pre-tax Payroll HSA (reduces Federal Income Tax & FICA; added back for CA/NJ state tax)
  const hsaEval = evaluateHsaContribution(
    input.hsaAnnual ?? 0,
    input.hsaCoverage ?? 'self',
    input.retirement401k403b.ageBracket,
    fed,
    Math.max(0, grossAnnual - section125Annual)
  );
  let hsaAnnual = hsaEval.allowedHsaAnnual;
  let hsaPeriod = round2(hsaAnnual / periods);

  // Independent 401(k)/403(b) and 457(b) pools (reduce Federal Income Tax ONLY, NOT FICA)
  const ret = evaluateIndependentRetirementPools(
    input.retirement401k403b,
    input.retirement457b,
    fed,
    grossAnnual,
    Math.max(0, grossAnnual - section125Annual - hsaAnnual)
  );
  let allowed401kAnnual = ret.allowed401kAnnual;
  let allowed457bAnnual = ret.allowed457bAnnual;
  let preTax401kPeriod = round2(allowed401kAnnual / periods);
  let preTax457bPeriod = round2(allowed457bAnnual / periods);
  const combinedWarnings = hsaEval.warning ? [...ret.warnings, hsaEval.warning] : [...ret.warnings];

  const requestedPostTaxAnnual = round2(
    Math.max(0, input.postTaxDeductionsAnnual) + ret.mandatoryRothCatchupAnnual
  );
  const requestedPostTaxPeriod = round2(requestedPostTaxAnnual / periods);

  const pub15t = getPub15TBrackets(fed, input.filingStatus, input.w4.step2MultipleJobs);
  const periodCredit = Math.max(0, input.w4.step3DependentsCredit) / periods;
  const requestedStep4cPerPeriod = Math.max(0, input.w4.step4cExtraWithholdingPerPeriod);

  // FICA Withholding: Section 125 & Payroll HSA lower FICA wages; 401(k)/457(b) do NOT!
  const useExactSingleCheckFica =
    Boolean(input.ytd.singleCheckFicaMode) ||
    input.ytd.ytdEmployerSsTaxableWages > 0 ||
    input.ytd.ytdEmployerMedicareTaxableWages > 0;

  let socialSecurityPeriod = 0;
  let socialSecurityAnnual = 0;
  let medicarePeriod = 0;
  let medicareAnnual = 0;
  let additionalMedicarePeriod = 0;
  let additionalMedicareAnnual = 0;

  const ssCap = fed.fica.socialSecurityWageCap;
  const addMedWithholdingThreshold = fed.fica.additionalMedicareWithholdingThreshold; // Strictly $200,000!

  const recomputeFica = () => {
    const ficaWagesPeriod = Math.max(0, grossPeriod - section125Period - hsaPeriod);
    const ficaWagesAnnual = Math.max(0, grossAnnual - section125Annual - hsaAnnual);

    if (useExactSingleCheckFica) {
      const ytdSs = Math.max(0, input.ytd.ytdEmployerSsTaxableWages);
      const ssTaxableThisCheck = Math.max(0, Math.min(ficaWagesPeriod, ssCap - ytdSs));
      socialSecurityPeriod = round2(ssTaxableThisCheck * fed.fica.socialSecurityRate);
      socialSecurityAnnual = round2(Math.min(ficaWagesAnnual, ssCap) * fed.fica.socialSecurityRate);

      const ytdMed = Math.max(0, input.ytd.ytdEmployerMedicareTaxableWages);
      medicarePeriod = round2(ficaWagesPeriod * fed.fica.medicareRate);
      medicareAnnual = round2(ficaWagesAnnual * fed.fica.medicareRate);

      const prevOver200k = Math.max(0, ytdMed - addMedWithholdingThreshold);
      const newOver200k = Math.max(0, ytdMed + ficaWagesPeriod - addMedWithholdingThreshold);
      const addMedTaxableThisCheck = Math.max(0, newOver200k - prevOver200k);
      additionalMedicarePeriod = round2(addMedTaxableThisCheck * fed.fica.additionalMedicareRate);
      additionalMedicareAnnual = round2(
        Math.max(0, ficaWagesAnnual - addMedWithholdingThreshold) * fed.fica.additionalMedicareRate
      );
    } else {
      const ssTaxableAnnual = Math.min(ficaWagesAnnual, ssCap);
      socialSecurityAnnual = round2(ssTaxableAnnual * fed.fica.socialSecurityRate);
      socialSecurityPeriod = round2(socialSecurityAnnual / periods);
      medicareAnnual = round2(ficaWagesAnnual * fed.fica.medicareRate);
      medicarePeriod = round2(ficaWagesPeriod * fed.fica.medicareRate);

      additionalMedicareAnnual = round2(
        Math.max(0, ficaWagesAnnual - addMedWithholdingThreshold) * fed.fica.additionalMedicareRate
      );
      additionalMedicarePeriod = round2(additionalMedicareAnnual / periods);
    }
  };
  recomputeFica();

  // Converge voluntary pre-tax retirement deferrals (and extreme Sec. 125 / HSA elections)
  // against mandatory FICA & statutory state taxes so ledgers stay strictly balanced.
  let marginalFederalRate = 0;
  let stateLocal!: ReturnType<typeof computeStateLocalAndPrograms>;
  let federalIncomeTaxPeriod = 0;
  let federalIncomeTaxAnnual = 0;
  let totalTaxesPeriod = 0;
  let totalTaxesAnnual = 0;
  let wasReducedForStatutoryTaxes = false;
  let wasReducedForStatutoryBenefits = false;

  for (let iter = 0; iter < 8; iter += 1) {
    preTax401kPeriod = round2(allowed401kAnnual / periods);
    preTax457bPeriod = round2(allowed457bAnnual / periods);

    // Step 1: IRS Pub 15-T Adjusted Annual Wage Amount
    const fedTaxablePeriod = Math.max(
      0,
      grossPeriod - section125Period - hsaPeriod - preTax401kPeriod - preTax457bPeriod
    );
    const annualizedWages = fedTaxablePeriod * periods;

    const adjustedAnnualWage = Math.max(
      0,
      annualizedWages + Math.max(0, input.w4.step4aOtherIncome) - Math.max(0, input.w4.step4bDeductions)
    );
    const pub15tTaxable = Math.max(0, adjustedAnnualWage - pub15t.stdDeduction);

    // Step 2: Tentative Withholding Amount
    const tentativeAnnualTax = computeProgressiveTax(pub15tTaxable, pub15t.brackets);
    const tentativePeriodTax = tentativeAnnualTax / periods;

    // Step 3: Subtract W-4 Step 3 Dependents Credit (divided by pay periods)
    const afterCreditPeriod = Math.max(0, tentativePeriodTax - periodCredit);
    marginalFederalRate = getMarginalRate(pub15tTaxable, pub15t.brackets);

    // State, Local & Mandatory Programs
    stateLocal = computeStateLocalAndPrograms({
      input,
      grossAnnual,
      grossPeriod,
      periods,
      section125Annual,
      hsaAnnual,
      preTax401kAnnual: allowed401kAnnual,
      preTax457bAnnual: allowed457bAnnual,
      obbbaOvertimeDeduction: 0,
      obbbaTipDeduction: 0,
      engine: 'withholding',
    });

    // Cap total period federal withholding (base Pub 15-T + W-4 Step 4(c)) against remaining
    // paycheck gross after pre-tax deductions, FICA, state/local taxes, and mandatory programs.
    const nonFedDeductionsAndTaxesPeriod =
      section125Period +
      hsaPeriod +
      preTax401kPeriod +
      preTax457bPeriod +
      socialSecurityPeriod +
      medicarePeriod +
      additionalMedicarePeriod +
      stateLocal.stateIncomeTaxPeriod +
      stateLocal.localTaxPeriod +
      stateLocal.mandatoryProgramsPeriod;
    const maxTotalFedWithholdingPeriod = Math.max(
      0,
      round2(grossPeriod - nonFedDeductionsAndTaxesPeriod)
    );
    const requestedTotalFedPeriod = round2(afterCreditPeriod + requestedStep4cPerPeriod);
    federalIncomeTaxPeriod = round2(
      Math.min(requestedTotalFedPeriod, maxTotalFedWithholdingPeriod)
    );
    federalIncomeTaxAnnual = round2(federalIncomeTaxPeriod * periods);

    totalTaxesPeriod = round2(
      federalIncomeTaxPeriod +
        socialSecurityPeriod +
        medicarePeriod +
        additionalMedicarePeriod +
        stateLocal.stateIncomeTaxPeriod +
        stateLocal.localTaxPeriod +
        stateLocal.mandatoryProgramsPeriod
    );

    totalTaxesAnnual = round2(
      federalIncomeTaxAnnual +
        socialSecurityAnnual +
        medicareAnnual +
        additionalMedicareAnnual +
        stateLocal.stateIncomeTaxAnnual +
        stateLocal.localTaxAnnual +
        stateLocal.mandatoryProgramsAnnual
    );

    const shortfallAnnual = round2(
      section125Annual +
        hsaAnnual +
        allowed401kAnnual +
        allowed457bAnnual +
        totalTaxesAnnual -
        grossAnnual
    );
    const shortfallPeriod = round2(
      section125Period +
        hsaPeriod +
        preTax401kPeriod +
        preTax457bPeriod +
        totalTaxesPeriod -
        grossPeriod
    );
    const shortfall = Math.max(shortfallAnnual, round2(shortfallPeriod * periods));
    const currentRetTotal = round2(allowed401kAnnual + allowed457bAnnual);
    if (shortfall <= 0.01) {
      break;
    }
    if (currentRetTotal > 0) {
      const nextTotal = Math.max(0, round2(currentRetTotal - shortfall));
      const scale = nextTotal / currentRetTotal;
      allowed401kAnnual = round2(allowed401kAnnual * scale);
      allowed457bAnnual =
        allowed457bAnnual > 0 ? round2(Math.max(0, nextTotal - allowed401kAnnual)) : 0;
      wasReducedForStatutoryTaxes = true;
      continue;
    }
    if (round2(section125Annual + hsaAnnual) > 0) {
      const hsaCut = Math.min(hsaAnnual, shortfall);
      hsaAnnual = round2(hsaAnnual - hsaCut);
      const sec125Cut = Math.min(section125Annual, round2(shortfall - hsaCut));
      section125Annual = round2(section125Annual - sec125Cut);
      hsaPeriod = round2(hsaAnnual / periods);
      section125Period = round2(section125Annual / periods);
      wasReducedForStatutoryBenefits = true;
      recomputeFica();
      continue;
    }
    break;
  }

  if (wasReducedForStatutoryTaxes) {
    combinedWarnings.push(
      `Retirement deferral reduced to $${round2(allowed401kAnnual + allowed457bAnnual).toLocaleString()} to leave room for mandatory FICA and statutory payroll taxes.`
    );
  }
  if (wasReducedForStatutoryBenefits) {
    combinedWarnings.push(
      `Pre-tax benefits (Section 125 / HSA) capped at $${round2(section125Annual + hsaAnnual).toLocaleString()} to leave room for mandatory statutory payroll taxes.`
    );
  }

  const disposableBeforePostTaxPeriod = Math.max(
    0,
    round2(
      grossPeriod -
        section125Period -
        hsaPeriod -
        preTax401kPeriod -
        preTax457bPeriod -
        totalTaxesPeriod
    )
  );
  const disposableBeforePostTaxAnnual = Math.max(
    0,
    round2(
      grossAnnual -
        section125Annual -
        hsaAnnual -
        allowed401kAnnual -
        allowed457bAnnual -
        totalTaxesAnnual
    )
  );
  const postTaxPeriod = round2(Math.min(requestedPostTaxPeriod, disposableBeforePostTaxPeriod));
  const postTaxAnnual = round2(Math.min(requestedPostTaxAnnual, disposableBeforePostTaxAnnual));
  const mandatoryRothCatchupAnnual = round2(Math.min(ret.mandatoryRothCatchupAnnual, postTaxAnnual));
  const mandatoryRothCatchupPeriod = round2(
    Math.min(round2(ret.mandatoryRothCatchupAnnual / periods), postTaxPeriod)
  );

  const netPayPeriod = round2(Math.max(0, disposableBeforePostTaxPeriod - postTaxPeriod));
  const netPayAnnual = round2(Math.max(0, disposableBeforePostTaxAnnual - postTaxAnnual));

  const statutoryAnnualSsMax = round2(ssCap * fed.fica.socialSecurityRate);
  const ytdFicaAudit =
    input.ytd.ytdEmployerSsWithheld > 0 || input.ytd.ytdEmployerMedicareWithheld > 0
      ? {
          projectedTotalSsWithheld: round2(
            Math.max(0, input.ytd.ytdEmployerSsWithheld) + socialSecurityPeriod
          ),
          statutoryAnnualSsMax,
          remainingSsTaxRoom: round2(
            Math.max(
              0,
              statutoryAnnualSsMax -
                (Math.max(0, input.ytd.ytdEmployerSsWithheld) + socialSecurityPeriod)
            )
          ),
          projectedTotalMedicareWithheld: round2(
            Math.max(0, input.ytd.ytdEmployerMedicareWithheld) +
              medicarePeriod +
              additionalMedicarePeriod
          ),
        }
      : undefined;

  return {
    engine: 'withholding',
    taxYear: fed.taxYear,
    payDate: input.payDate,
    periodsPerYear: periods,
    grossAnnual,
    grossPeriod,
    preTaxSection125Period: section125Period,
    preTaxSection125Annual: section125Annual,
    preTaxHsaPeriod: hsaPeriod,
    preTaxHsaAnnual: hsaAnnual,
    hsaLimitWarning: hsaEval.warning,
    preTax401kPeriod,
    preTax401kAnnual: allowed401kAnnual,
    preTax457bPeriod,
    preTax457bAnnual: allowed457bAnnual,
    ...(mandatoryRothCatchupAnnual > 0
      ? { mandatoryRothCatchupPeriod, mandatoryRothCatchupAnnual }
      : {}),
    retirementLimitWarnings: combinedWarnings,
    postTaxPeriod,
    postTaxAnnual,
    federalIncomeTaxPeriod,
    federalIncomeTaxAnnual,
    socialSecurityPeriod,
    socialSecurityAnnual,
    medicarePeriod,
    medicareAnnual,
    additionalMedicarePeriod,
    additionalMedicareAnnual,
    stateIncomeTaxPeriod: stateLocal.stateIncomeTaxPeriod,
    stateIncomeTaxAnnual: stateLocal.stateIncomeTaxAnnual,
    localTaxPeriod: stateLocal.localTaxPeriod,
    localTaxAnnual: stateLocal.localTaxAnnual,
    localRateApplied: stateLocal.localRateApplied,
    localLabelApplied: stateLocal.localLabelApplied,
    mandatoryPrograms: stateLocal.mandatoryPrograms,
    mandatoryProgramsPeriod: stateLocal.mandatoryProgramsPeriod,
    mandatoryProgramsAnnual: stateLocal.mandatoryProgramsAnnual,
    totalTaxesPeriod,
    totalTaxesAnnual,
    netPayPeriod,
    netPayAnnual,
    effectiveTaxRate: grossAnnual > 0 ? totalTaxesAnnual / grossAnnual : 0,
    marginalFederalRate,
    conformityNotes: stateLocal.conformityNotes,
    ytdFicaAudit,
    crossStateSummary: stateLocal.crossStateSummary,
  };
}

/**
 * ENGINE 2: Annual Tax Liability Engine (Rev. Proc. 2025-32 / 2026-35)
 *
 * Key legal distinctions from Withholding Engine:
 * 1. Exact IRS annual tax brackets & standard deductions (no W-4 Step 2 distortion).
 * 2. Additional Medicare (+0.9%) strictly by Filing Status:
 *    Single/HoH $200,000 | MFJ $250,000 | MFS $125,000 (T16!).
 * 3. Integrates OBBBA Schedule 1-A Overtime & Tips deductions (federal only unless state conforms).
 * 4. Reconciles multi-employer YTD wages (`ytdAllEmployersGrossTaxableIncome`) & YTD tax withheld.
 */
export function calculateAnnualTaxLiability(input: PaycheckInput): PaycheckEngineResult {
  const fed = getFederalRules(input.taxYear);
  const periods = getPeriodsPerYear(input.payFrequency);
  const grossAnnual = computeAnnualGross(input);
  const grossPeriod = round2(grossAnnual / periods);

  let section125Annual = round2(Math.min(Math.max(0, input.section125Annual), grossAnnual));
  let section125Period = round2(section125Annual / periods);

  const hsaEval = evaluateHsaContribution(
    input.hsaAnnual ?? 0,
    input.hsaCoverage ?? 'self',
    input.retirement401k403b.ageBracket,
    fed,
    Math.max(0, grossAnnual - section125Annual)
  );
  let hsaAnnual = hsaEval.allowedHsaAnnual;
  let hsaPeriod = round2(hsaAnnual / periods);

  const ret = evaluateIndependentRetirementPools(
    input.retirement401k403b,
    input.retirement457b,
    fed,
    grossAnnual,
    Math.max(0, grossAnnual - section125Annual - hsaAnnual)
  );
  let allowed401kAnnual = ret.allowed401kAnnual;
  let allowed457bAnnual = ret.allowed457bAnnual;
  let preTax401kPeriod = round2(allowed401kAnnual / periods);
  let preTax457bPeriod = round2(allowed457bAnnual / periods);
  const combinedWarnings = hsaEval.warning ? [...ret.warnings, hsaEval.warning] : [...ret.warnings];

  const requestedPostTaxAnnual = round2(
    Math.max(0, input.postTaxDeductionsAnnual) + ret.mandatoryRothCatchupAnnual
  );

  // Annual FICA Liability (Section 125 & Payroll HSA reduce FICA; 401(k)/457(b)/OBBBA do NOT)
  const ssCap = fed.fica.socialSecurityWageCap;
  const addMedThreshold = fed.fica.additionalMedicareAnnualThreshold[input.filingStatus];
  let socialSecurityAnnual = 0;
  let socialSecurityPeriod = 0;
  let medicareAnnual = 0;
  let medicarePeriod = 0;
  let additionalMedicareAnnual = 0;
  let additionalMedicarePeriod = 0;

  const recomputeAnnualFica = () => {
    const ficaWagesAnnual = Math.max(0, grossAnnual - section125Annual - hsaAnnual);
    socialSecurityAnnual = round2(Math.min(ficaWagesAnnual, ssCap) * fed.fica.socialSecurityRate);
    socialSecurityPeriod = round2(socialSecurityAnnual / periods);
    medicareAnnual = round2(ficaWagesAnnual * fed.fica.medicareRate);
    medicarePeriod = round2(medicareAnnual / periods);
    additionalMedicareAnnual = round2(
      Math.max(0, ficaWagesAnnual - addMedThreshold) * fed.fica.additionalMedicareRate
    );
    additionalMedicarePeriod = round2(additionalMedicareAnnual / periods);
  };
  recomputeAnnualFica();

  const stdDed = fed.standardDeduction[input.filingStatus];
  const fedBrackets = fed.brackets[input.filingStatus];
  const availableBudgetAnnual = grossAnnual + Math.max(0, input.w4.step4aOtherIncome);

  // Converge voluntary pre-tax retirement deferrals (and extreme Sec. 125 / HSA elections)
  // against mandatory FICA & statutory state taxes so ledgers stay strictly balanced.
  let obbbaEval!: ReturnType<typeof computeAllowableObbbaDeductions>;
  let obbbaTotal = 0;
  let federalIncomeTaxAnnual = 0;
  let federalIncomeTaxPeriod = 0;
  let marginalFederalRate = 0;
  let stateLocal!: ReturnType<typeof computeStateLocalAndPrograms>;
  let totalTaxesAnnual = 0;
  let totalTaxesPeriod = 0;
  let wasReducedForStatutoryTaxes = false;
  let wasReducedForStatutoryBenefits = false;

  for (let iter = 0; iter < 8; iter += 1) {
    preTax401kPeriod = round2(allowed401kAnnual / periods);
    preTax457bPeriod = round2(allowed457bAnnual / periods);

    // Federal AGI & Taxable Income
    const federalAgi = Math.max(
      0,
      grossAnnual -
        section125Annual -
        hsaAnnual -
        allowed401kAnnual -
        allowed457bAnnual +
        Math.max(0, input.w4.step4aOtherIncome)
    );
    obbbaEval = computeAllowableObbbaDeductions(
      input.filingStatus,
      federalAgi,
      input.obbbaOvertimeDeduction ?? 0,
      input.obbbaTipDeduction ?? 0
    );
    obbbaTotal = obbbaEval.totalAllowable;

    const fedTaxableIncome = Math.max(
      0,
      federalAgi - stdDed - Math.max(0, input.w4.step4bDeductions) - obbbaTotal
    );

    const grossFedTax = computeProgressiveTax(fedTaxableIncome, fedBrackets);
    federalIncomeTaxAnnual = round2(
      Math.max(0, grossFedTax - Math.max(0, input.w4.step3DependentsCredit))
    );
    federalIncomeTaxPeriod = round2(federalIncomeTaxAnnual / periods);
    marginalFederalRate = getMarginalRate(fedTaxableIncome, fedBrackets);

    // State, Local & Mandatory Programs
    stateLocal = computeStateLocalAndPrograms({
      input,
      grossAnnual,
      grossPeriod,
      periods,
      section125Annual,
      hsaAnnual,
      preTax401kAnnual: allowed401kAnnual,
      preTax457bAnnual: allowed457bAnnual,
      obbbaOvertimeDeduction: obbbaEval.allowableOvertime,
      obbbaTipDeduction: obbbaEval.allowableTips,
      engine: 'annual',
    });

    totalTaxesAnnual = round2(
      federalIncomeTaxAnnual +
        socialSecurityAnnual +
        medicareAnnual +
        additionalMedicareAnnual +
        stateLocal.stateIncomeTaxAnnual +
        stateLocal.localTaxAnnual +
        stateLocal.mandatoryProgramsAnnual
    );
    totalTaxesPeriod = round2(totalTaxesAnnual / periods);

    const shortfall = round2(
      section125Annual +
        hsaAnnual +
        allowed401kAnnual +
        allowed457bAnnual +
        totalTaxesAnnual -
        availableBudgetAnnual
    );
    const currentRetTotal = round2(allowed401kAnnual + allowed457bAnnual);
    if (shortfall <= 0.01) {
      break;
    }
    if (currentRetTotal > 0) {
      const nextTotal = Math.max(0, round2(currentRetTotal - shortfall));
      const scale = nextTotal / currentRetTotal;
      allowed401kAnnual = round2(allowed401kAnnual * scale);
      allowed457bAnnual =
        allowed457bAnnual > 0 ? round2(Math.max(0, nextTotal - allowed401kAnnual)) : 0;
      wasReducedForStatutoryTaxes = true;
      continue;
    }
    if (round2(section125Annual + hsaAnnual) > 0) {
      const hsaCut = Math.min(hsaAnnual, shortfall);
      hsaAnnual = round2(hsaAnnual - hsaCut);
      const sec125Cut = Math.min(section125Annual, round2(shortfall - hsaCut));
      section125Annual = round2(section125Annual - sec125Cut);
      hsaPeriod = round2(hsaAnnual / periods);
      section125Period = round2(section125Annual / periods);
      wasReducedForStatutoryBenefits = true;
      recomputeAnnualFica();
      continue;
    }
    break;
  }

  if (wasReducedForStatutoryTaxes) {
    combinedWarnings.push(
      `Retirement deferral reduced to $${round2(allowed401kAnnual + allowed457bAnnual).toLocaleString()} to leave room for mandatory FICA and statutory payroll taxes.`
    );
  }
  if (wasReducedForStatutoryBenefits) {
    combinedWarnings.push(
      `Pre-tax benefits (Section 125 / HSA) capped at $${round2(section125Annual + hsaAnnual).toLocaleString()} to leave room for mandatory statutory payroll taxes.`
    );
  }

  const disposableBeforePostTaxAnnual = Math.max(
    0,
    round2(
      grossAnnual -
        section125Annual -
        hsaAnnual -
        allowed401kAnnual -
        allowed457bAnnual -
        totalTaxesAnnual
    )
  );
  const postTaxAnnual = round2(Math.min(requestedPostTaxAnnual, disposableBeforePostTaxAnnual));
  const postTaxPeriod = round2(postTaxAnnual / periods);
  const mandatoryRothCatchupAnnual = round2(Math.min(ret.mandatoryRothCatchupAnnual, postTaxAnnual));
  const mandatoryRothCatchupPeriod = round2(
    Math.min(round2(mandatoryRothCatchupAnnual / periods), postTaxPeriod)
  );

  const netPayAnnual = round2(Math.max(0, disposableBeforePostTaxAnnual - postTaxAnnual));
  const netPayPeriod = round2(netPayAnnual / periods);

  // Optional Multi-Employer YTD Reconciliation
  let ytdReconciliation: PaycheckEngineResult['ytdReconciliation'];
  if (
    input.ytd.ytdAllEmployersGrossTaxableIncome > 0 ||
    input.ytd.ytdFedWithheld > 0 ||
    input.ytd.ytdStateWithheld > 0
  ) {
    const currentEmpSs = Math.max(0, input.ytd.ytdEmployerSsTaxableWages);
    const allEmpWages = Math.max(0, input.ytd.ytdAllEmployersGrossTaxableIncome);
    let excessSsWages = 0;
    if (currentEmpSs > 0) {
      const priorEmpWages = Math.max(0, allEmpWages - currentEmpSs);
      if (priorEmpWages > 0) {
        excessSsWages = Math.max(
          0,
          Math.min(currentEmpSs, ssCap) + Math.min(priorEmpWages, ssCap) - ssCap
        );
      }
    } else {
      excessSsWages = Math.max(0, allEmpWages - ssCap);
    }
    const projectedExcessSsCredit = round2(excessSsWages * fed.fica.socialSecurityRate);
    const remainingPeriods = Math.min(
      periods,
      Math.max(0, Math.round(input.ytd.remainingPayPeriods ?? 0))
    );
    // Project remaining federal withholding using IRS Pub 15-T (honoring W-4 Step 2/3/4(c))
    const remainingFedPerPeriod =
      remainingPeriods > 0
        ? calculatePayrollWithholding({
            ...input,
            ytd: {
              ...input.ytd,
              ytdEmployerSsTaxableWages: 0,
              ytdEmployerMedicareTaxableWages: 0,
            },
          }).federalIncomeTaxPeriod
        : 0;
    const projectedTotalFedWithheld =
      input.ytd.ytdFedWithheld + remainingFedPerPeriod * remainingPeriods;
    const projectedTotalStateWithheld =
      input.ytd.ytdStateWithheld + stateLocal.stateIncomeTaxPeriod * remainingPeriods;

    const hasFedWithholdingData =
      input.ytd.ytdFedWithheld > 0 || remainingPeriods >= periods;
    const hasStateWithholdingData =
      input.ytd.ytdStateWithheld > 0 ||
      remainingPeriods >= periods ||
      (stateLocal.stateIncomeTaxAnnual === 0 && input.ytd.ytdFedWithheld > 0);

    ytdReconciliation = {
      projectedExcessSsCredit,
      estimatedFedRefundOrDue: round2(projectedTotalFedWithheld - federalIncomeTaxAnnual),
      estimatedStateRefundOrDue: round2(projectedTotalStateWithheld - stateLocal.stateIncomeTaxAnnual),
      hasFedWithholdingData,
      hasStateWithholdingData,
    };
  }

  const finalConformityNotes = obbbaEval.note
    ? [...stateLocal.conformityNotes, obbbaEval.note]
    : stateLocal.conformityNotes;

  return {
    engine: 'annual',
    taxYear: fed.taxYear,
    payDate: input.payDate,
    periodsPerYear: periods,
    grossAnnual,
    grossPeriod,
    preTaxSection125Period: section125Period,
    preTaxSection125Annual: section125Annual,
    preTaxHsaPeriod: hsaPeriod,
    preTaxHsaAnnual: hsaAnnual,
    hsaLimitWarning: hsaEval.warning,
    preTax401kPeriod,
    preTax401kAnnual: allowed401kAnnual,
    preTax457bPeriod,
    preTax457bAnnual: allowed457bAnnual,
    ...(mandatoryRothCatchupAnnual > 0
      ? { mandatoryRothCatchupPeriod, mandatoryRothCatchupAnnual }
      : {}),
    retirementLimitWarnings: combinedWarnings,
    postTaxPeriod,
    postTaxAnnual,
    federalIncomeTaxPeriod,
    federalIncomeTaxAnnual,
    socialSecurityPeriod,
    socialSecurityAnnual,
    medicarePeriod,
    medicareAnnual,
    additionalMedicarePeriod,
    additionalMedicareAnnual,
    stateIncomeTaxPeriod: stateLocal.stateIncomeTaxPeriod,
    stateIncomeTaxAnnual: stateLocal.stateIncomeTaxAnnual,
    localTaxPeriod: stateLocal.localTaxPeriod,
    localTaxAnnual: stateLocal.localTaxAnnual,
    localRateApplied: stateLocal.localRateApplied,
    localLabelApplied: stateLocal.localLabelApplied,
    mandatoryPrograms: stateLocal.mandatoryPrograms,
    mandatoryProgramsPeriod: stateLocal.mandatoryProgramsPeriod,
    mandatoryProgramsAnnual: stateLocal.mandatoryProgramsAnnual,
    totalTaxesPeriod,
    totalTaxesAnnual,
    netPayPeriod,
    netPayAnnual,
    effectiveTaxRate:
      grossAnnual + Math.max(0, input.w4.step4aOtherIncome) > 0
        ? totalTaxesAnnual / (grossAnnual + Math.max(0, input.w4.step4aOtherIncome))
        : 0,
    marginalFederalRate,
    allowableObbbaDeductionAnnual: obbbaTotal,
    conformityNotes: finalConformityNotes,
    ytdReconciliation,
    crossStateSummary: stateLocal.crossStateSummary,
  };
}

/**
 * Enforces OBBBA Schedule 1-A statutory caps and MAGI phase-out ($100 per full $1,000 over
 * $150,000 Single/HoH or $300,000 MFJ; MFS ineligible = $0) inside the Annual Tax Liability engine.
 */
export function computeAllowableObbbaDeductions(
  filingStatus: FilingStatus,
  magi: number,
  requestedOvertime: number,
  requestedTips: number
): {
  allowableOvertime: number;
  allowableTips: number;
  totalAllowable: number;
  wasReduced: boolean;
  note?: string;
} {
  const reqOt = Math.max(0, Number.isFinite(requestedOvertime) ? requestedOvertime : 0);
  const reqTip = Math.max(0, Number.isFinite(requestedTips) ? requestedTips : 0);
  const totalRequested = round2(reqOt + reqTip);

  if (totalRequested <= 0) {
    return { allowableOvertime: 0, allowableTips: 0, totalAllowable: 0, wasReduced: false };
  }

  if (filingStatus === 'mfs') {
    return {
      allowableOvertime: 0,
      allowableTips: 0,
      totalAllowable: 0,
      wasReduced: true,
      note: 'Married Filing Separately (MFS) returns are statutorily ineligible for OBBBA Schedule 1-A overtime and tip deductions ($0 applied).',
    };
  }

  const otCap = filingStatus === 'mfj' ? 25000 : 12500;
  const tipCap = 25000;
  const magiThreshold = filingStatus === 'mfj' ? 300000 : 150000;
  const magiExcess = Math.max(0, magi - magiThreshold);
  const phaseoutReduction = (magiExcess > 0 ? Math.ceil(magiExcess / 1000) : 0) * 100;

  const allowableOvertime =
    reqOt > 0 ? round2(Math.max(0, Math.min(reqOt, otCap) - phaseoutReduction)) : 0;
  const allowableTips =
    reqTip > 0 ? round2(Math.max(0, Math.min(reqTip, tipCap) - phaseoutReduction)) : 0;
  const totalAllowable = round2(allowableOvertime + allowableTips);
  const wasReduced = totalAllowable < totalRequested - 0.005;

  let note: string | undefined;
  if (wasReduced) {
    const reasons: string[] = [];
    if (reqOt > otCap) {
      reasons.push(`overtime cap ($${otCap.toLocaleString()} ${filingStatus.toUpperCase()})`);
    }
    if (reqTip > tipCap) {
      reasons.push(`tip cap ($${tipCap.toLocaleString()})`);
    }
    if (phaseoutReduction > 0) {
      reasons.push(
        `MAGI phase-out (-$${phaseoutReduction.toLocaleString()} above $${magiThreshold.toLocaleString()})`
      );
    }
    note = `OBBBA Schedule 1-A deduction adjusted from $${totalRequested.toLocaleString()} to $${totalAllowable.toLocaleString()} due to ${reasons.join(' and ')}.`;
  }

  return {
    allowableOvertime,
    allowableTips,
    totalAllowable,
    wasReduced,
    note,
  };
}
