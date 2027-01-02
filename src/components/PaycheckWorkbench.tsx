import { scenarioFragment, shareScenario, readScenario } from '../lib/privateLink';
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  Info,
  Link2,
  Printer,
  RotateCcw,
  Scale,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { computeFederalBracketSlices } from '../lib/calc/brackets';
import { calculateAnnualTaxLiability, calculatePayrollWithholding } from '../lib/calc/engines';
import {
  createDefaultPaycheckInput,
  formatCrossStateCsvStateTaxLabel,
  formatCurrency,
  formatCurrencyWhole,
  formatPaycheckSummaryText,
  formatPercent,
  getPeriodsPerYear,
  round2,
} from '../lib/calc/helpers';
import {
  decodeWorkbenchQuery,
  encodeWorkbenchQuery,
  resolveModeSwitchSearch,
} from '../lib/calc/permalink';
import { solveNetToGross } from '../lib/calc/reverse';
import {
  computeTaxYearDelta,
  computeW4Reconciliation,
  generateAnnualPaySchedule,
} from '../lib/calc/schedule';
import {
  buildDefaultScenarioName,
  parseSavedScenarios,
  removeSavedScenario,
  SAVED_SCENARIOS_STORAGE_KEY,
  upsertSavedScenario,
  type SavedScenario,
} from '../lib/calc/scenarios';
import { diagnosePaycheckVariance } from '../lib/calc/verification';
import {
  RuleUnavailablePanel,
  useRuleManifestScope,
} from '../lib/maintenance/manifestGuard';
import { getFederalRules } from '../lib/tax/federal';
import { getLocalOptionsForState, getWorkLocalOptionsForState } from '../lib/tax/locals';
import { getAllStates, getStateRules } from '../lib/tax/states';
import type {
  EngineMode,
  FilingStatus,
  PayFrequency,
  PayMode,
  PaycheckInput,
  StateCode,
  SupportedTaxYear,
} from '../lib/tax/types';
import { AnimatedNumber } from './AnimatedNumber';
import { AnnualScheduleTable } from './AnnualScheduleTable';
import { FederalBracketChart } from './FederalBracketChart';
import { PayStubPreview } from './PayStubPreview';
import { RaiseAndScenariosPanel } from './RaiseAndScenariosPanel';
import { SlidingSwitch } from './SlidingSwitch';

export type WorkbenchMode = 'stub' | 'verify' | 'reverse';

export interface WorkbenchExternalPreset {
  payMode?: PayMode;
  salary?: number;
  hourlyRate?: number;
  filingStatus: FilingStatus;
  nonce: number;
}

interface PaycheckWorkbenchProps {
  initialStateCode?: StateCode;
  initialLocalId?: string;
  initialMode?: WorkbenchMode;
  initialPayMode?: PayMode;
  urlSearch?: string;
  modeSyncNonce?: number;
  lockStateSelection?: boolean;
  externalLocalId?: string;
  externalPreset?: WorkbenchExternalPreset;
  externalTaxYear?: SupportedTaxYear;
  onLocalChange?: (localId: string) => void;
  onStateChange?: (stateCode: StateCode, nextSearch?: string) => void;
  /** Passive state observer that syncs sibling UI without intercepting URL/scenario state switches */
  onActiveStateChange?: (stateCode: StateCode) => void;
  onTaxYearChange?: (year: SupportedTaxYear) => void;
  onModeChange?: (mode: WorkbenchMode, nextSearch?: string) => void;
}

const FREQUENCY_LABELS: Record<PayFrequency, string> = {
  weekly: 'Weekly (52/yr)',
  biweekly: 'Biweekly (26/yr)',
  semimonthly: 'Semi-Monthly (24/yr)',
  monthly: 'Monthly (12/yr)',
  annual: 'Annual (1/yr)',
};

const FILING_LABELS: Record<FilingStatus, string> = {
  single: 'Single',
  mfj: 'Married Filing Jointly',
  mfs: 'Married Filing Separately',
  hoh: 'Head of Household',
};

const SALARY_PRESETS = [65000, 85000, 120000, 180000, 250000];
const HOURLY_PRESETS = [18, 22, 25, 35, 50];

const parseNonNegative = (raw: string): number => {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function PaycheckWorkbench({
  initialStateCode = 'TX',
  initialLocalId,
  initialMode = 'stub',
  initialPayMode = 'salary',
  urlSearch,
  modeSyncNonce,
  lockStateSelection = false,
  externalLocalId,
  externalPreset,
  externalTaxYear,
  onLocalChange,
  onStateChange,
  onActiveStateChange,
  onTaxYearChange,
  onModeChange,
}: PaycheckWorkbenchProps) {
  const effectiveUrlSearch =
    urlSearch !== undefined ? urlSearch : typeof window !== 'undefined' ? readScenario() : '';

  const buildInputFromUrlState = (decoded: ReturnType<typeof decodeWorkbenchQuery>): PaycheckInput => {
    const resolvedState: StateCode =
      !lockStateSelection && !onStateChange && decoded.patch.stateCode
        ? decoded.patch.stateCode
        : initialStateCode;
    const resolvedYear: SupportedTaxYear = decoded.patch.taxYear === 2026 ? 2026 : 2027;
    const st = getStateRules(resolvedState, resolvedYear);
    const urlLocalValidForState =
      !decoded.patch.stateCode || decoded.patch.stateCode === resolvedState
        ? decoded.patch.localId
        : undefined;
    const base = createDefaultPaycheckInput({
      taxYear: resolvedYear,
      payDate: resolvedYear === 2027 ? '2027-02-15' : '2026-07-15',
      stateCode: resolvedState,
      localId: urlLocalValidForState ?? initialLocalId ?? st.defaultLocalId,
      payMode: initialPayMode,
      annualSalary: 120000,
      hourlyRate: initialPayMode === 'hourly' ? 35 : 55,
    });
    if (!decoded.hasParams) return base;

    const merged: PaycheckInput = {
      ...base,
      ...decoded.patch,
      stateCode: resolvedState,
      localId: urlLocalValidForState ?? base.localId,
      retirement401k403b: {
        ...base.retirement401k403b,
        ...(decoded.patch.retirement401k403b ?? {}),
        ...(decoded.ageBracket ? { ageBracket: decoded.ageBracket } : {}),
        ...(decoded.mandatoryRothCatchup !== undefined
          ? { mandatoryRothCatchup: decoded.mandatoryRothCatchup }
          : {}),
      },
      retirement457b: {
        ...base.retirement457b,
        ...(decoded.patch.retirement457b ?? {}),
        ...(decoded.ageBracket ? { ageBracket: decoded.ageBracket } : {}),
      },
      w4: {
        ...base.w4,
        ...(decoded.patch.w4 ?? {}),
      },
      ytd: {
        ...base.ytd,
        ...(decoded.patch.ytd ?? {}),
      },
    };
    if (decoded.k401Percent !== undefined && !decoded.patch.retirement401k403b) {
      const approxGross =
        merged.payMode === 'hourly'
          ? round2(
              (Math.max(0, merged.hourlyRate) * Math.max(0, merged.hoursPerWeek) +
                Math.max(0, merged.hourlyRate) *
                  Math.max(0, merged.overtimeHoursPerWeek ?? 0) *
                  (merged.overtimeMultiplier ?? 1.5)) *
                52
            )
          : Math.max(0, merged.annualSalary);
      merged.retirement401k403b = {
        ...merged.retirement401k403b,
        annualContribution: Math.round(approxGross * (decoded.k401Percent / 100)),
      };
    }
    return merged;
  };

  const initialUrlState = useMemo(() => {
    return decodeWorkbenchQuery(effectiveUrlSearch, initialStateCode);
  }, []);

  const [workbenchMode, setWorkbenchMode] = useState<WorkbenchMode>(
    initialUrlState.workbenchMode ?? initialMode
  );
  const [engineMode, setEngineMode] = useState<EngineMode>(
    initialUrlState.engineMode ?? 'withholding'
  );
  const [ledgerView, setLedgerView] = useState<'ledger' | 'stub' | 'schedule'>('ledger');
  const [sec125Unit, setSec125Unit] = useState<'annual' | 'period'>('annual');
  const [k401Mode, setK401Mode] = useState<'dollar' | 'percent'>(
    initialUrlState.k401Percent !== undefined ? 'percent' : 'dollar'
  );
  const [k401Percent, setK401Percent] = useState<number>(initialUrlState.k401Percent ?? 0);
  const [showAdvanced, setShowAdvanced] = useState(Boolean(initialUrlState.hasAdvancedParams));
  const [hoveredAllocation, setHoveredAllocation] = useState<'takeHome' | 'incomeTax' | 'ficaAndDed' | null>(
    null
  );
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      return parseSavedScenarios(window.localStorage.getItem(SAVED_SCENARIOS_STORAGE_KEY));
    } catch {
      return [];
    }
  });

  const [input, setInput] = useState<PaycheckInput>(() => buildInputFromUrlState(initialUrlState));

  useEffect(() => {
    onActiveStateChange?.(input.stateCode);
  }, [input.stateCode, onActiveStateChange]);

  // Verification mode state (auto-tracks expected net until user enters an actual stub amount)
  const [actualNetInput, setActualNetInput] = useState<string>('');
  const [hasEditedActualNet, setHasEditedActualNet] = useState(false);
  const [actualFedInput, setActualFedInput] = useState<string>('');
  const [actualStateLocalInput, setActualStateLocalInput] = useState<string>('');
  const [actualFicaInput, setActualFicaInput] = useState<string>('');
  const [confirmedW4Details, setConfirmedW4Details] = useState(false);
  const [confirmedPreTaxTypes, setConfirmedPreTaxTypes] = useState(false);
  const [confirmedYtdWages, setConfirmedYtdWages] = useState(false);
  const [includesBonusOrCommission, setIncludesBonusOrCommission] = useState(false);
  const [isMultiStateOrReciprocity, setIsMultiStateOrReciprocity] = useState(false);

  // Reverse Net-to-Gross mode state
  const [targetNetAmount, setTargetNetAmount] = useState<number>(
    initialUrlState.targetNetAmount ?? 85000
  );
  const [targetBasis, setTargetBasis] = useState<'annual' | 'period'>(
    initialUrlState.targetBasis ?? 'annual'
  );

  const prevInitialRef = useRef({
    initialStateCode,
    initialLocalId,
    modeSyncNonce,
    initialMode,
    effectiveUrlSearch,
  });

  const clearVerifyActualInputs = () => {
    setHasEditedActualNet(false);
    setActualNetInput('');
    setActualFedInput('');
    setActualStateLocalInput('');
    setActualFicaInput('');
  };

  useEffect(() => {
    const prev = prevInitialRef.current;
    const navTriggered = prev.modeSyncNonce !== modeSyncNonce;
    const modeChanged = prev.initialMode !== initialMode;
    if (!navTriggered && !modeChanged) return;

    prevInitialRef.current.initialMode = initialMode;
    prevInitialRef.current.modeSyncNonce = modeSyncNonce;
    prevInitialRef.current.effectiveUrlSearch = effectiveUrlSearch;

    if (navTriggered) {
      const decoded = decodeWorkbenchQuery(effectiveUrlSearch, initialStateCode);
      const nextInput = buildInputFromUrlState(decoded);
      setInput(nextInput);
      setWorkbenchMode(decoded.workbenchMode ?? initialMode);
      setEngineMode(decoded.engineMode ?? 'withholding');
      setK401Mode(decoded.k401Percent !== undefined ? 'percent' : 'dollar');
      setK401Percent(decoded.k401Percent ?? 0);
      setSec125Unit('annual');
      setTargetNetAmount(decoded.targetNetAmount ?? 85000);
      setTargetBasis(decoded.targetBasis ?? 'annual');
      setShowAdvanced(Boolean(decoded.hasAdvancedParams));
      clearVerifyActualInputs();
      setConfirmedW4Details(false);
      setConfirmedPreTaxTypes(false);
      setConfirmedYtdWages(false);
      setIncludesBonusOrCommission(false);
      setIsMultiStateOrReciprocity(false);
      onTaxYearChange?.(nextInput.taxYear === 2027 ? 2027 : 2026);
      if (nextInput.localId) {
        onLocalChange?.(nextInput.localId);
      }
      return;
    }

    if (modeChanged) {
      setWorkbenchMode(initialMode);
    }
  }, [initialMode, modeSyncNonce, effectiveUrlSearch]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onHashChange = () => {
      if (!window.location.hash.startsWith('#scenario=')) return;
      const decoded = decodeWorkbenchQuery(readScenario(), initialStateCode);
      if (!decoded.hasParams) return;
      const nextInput = buildInputFromUrlState(decoded);
      setInput(nextInput);
      setWorkbenchMode(decoded.workbenchMode ?? initialMode);
      setEngineMode(decoded.engineMode ?? 'withholding');
      setK401Mode(decoded.k401Percent !== undefined ? 'percent' : 'dollar');
      setK401Percent(decoded.k401Percent ?? 0);
      setSec125Unit('annual');
      setTargetNetAmount(decoded.targetNetAmount ?? 85000);
      setTargetBasis(decoded.targetBasis ?? 'annual');
      setShowAdvanced(Boolean(decoded.hasAdvancedParams));
      clearVerifyActualInputs();
      setConfirmedW4Details(false);
      setConfirmedPreTaxTypes(false);
      setConfirmedYtdWages(false);
      setIncludesBonusOrCommission(false);
      setIsMultiStateOrReciprocity(false);
      onTaxYearChange?.(nextInput.taxYear === 2027 ? 2027 : 2026);
      if (nextInput.localId) {
        onLocalChange?.(nextInput.localId);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [initialStateCode, initialMode, initialLocalId, initialPayMode, lockStateSelection, onStateChange, onTaxYearChange, onLocalChange]);

  useEffect(() => {
    const prev = prevInitialRef.current;
    if (prev.initialStateCode === initialStateCode && prev.initialLocalId === initialLocalId) {
      return;
    }
    const stateChanged = prev.initialStateCode !== initialStateCode;
    prevInitialRef.current.initialStateCode = initialStateCode;
    prevInitialRef.current.initialLocalId = initialLocalId;
    if (stateChanged) {
      clearVerifyActualInputs();
    }
    const st = getStateRules(initialStateCode, input.taxYear as SupportedTaxYear);
    setInput((curr) => ({
      ...curr,
      stateCode: initialStateCode,
      localId: initialLocalId ?? st.defaultLocalId,
    }));
  }, [initialStateCode, initialLocalId]);

  const prevExternalLocalIdRef = useRef<string | undefined>(externalLocalId);
  useEffect(() => {
    if (externalLocalId && externalLocalId !== prevExternalLocalIdRef.current) {
      prevExternalLocalIdRef.current = externalLocalId;
      setInput((prev) => ({ ...prev, localId: externalLocalId }));
    }
  }, [externalLocalId]);

  useEffect(() => {
    if (!externalPreset) return;
    setWorkbenchMode('stub');
    setEngineMode('annual');
    setK401Mode('dollar');
    setK401Percent(0);
    setSec125Unit('annual');
    setHasEditedActualNet(false);
    setActualNetInput('');
    setActualFedInput('');
    setActualStateLocalInput('');
    setActualFicaInput('');
    setConfirmedW4Details(false);
    setConfirmedPreTaxTypes(false);
    setConfirmedYtdWages(false);
    setIncludesBonusOrCommission(false);
    setIsMultiStateOrReciprocity(false);
    setInput((prev) => {
      const yr: SupportedTaxYear = prev.taxYear === 2027 ? 2027 : 2026;
      const cleanBase = createDefaultPaycheckInput({
        taxYear: yr,
        payDate: yr === 2027 ? '2027-02-15' : '2026-07-15',
        stateCode: prev.stateCode,
        localId: prev.localId,
        filingStatus: externalPreset.filingStatus,
        payFrequency: 'biweekly',
        section125Annual: 0,
        retirement401k403b: { annualContribution: 0, ytdAmount: 0, ageBracket: 'under50' },
        retirement457b: { annualContribution: 0, ytdAmount: 0, ageBracket: 'under50' },
        postTaxDeductionsAnnual: 0,
        obbbaOvertimeDeduction: 0,
        obbbaTipDeduction: 0,
      });
      if (externalPreset.payMode === 'hourly') {
        return {
          ...cleanBase,
          payMode: 'hourly',
          hourlyRate: externalPreset.hourlyRate ?? prev.hourlyRate,
          hoursPerWeek: 40,
          overtimeHoursPerWeek: 0,
          overtimeMultiplier: 1.5,
        };
      }
      return {
        ...cleanBase,
        payMode: 'salary',
        annualSalary: externalPreset.salary ?? prev.annualSalary,
      };
    });
  }, [externalPreset]);

  const taxYear: SupportedTaxYear = input.taxYear === 2027 ? 2027 : 2026;
  const fedRules = getFederalRules(taxYear);
  const allStates = getAllStates(taxYear);
  const currentState = getStateRules(input.stateCode, taxYear);
  const localOptions = getLocalOptionsForState(input.stateCode);
  const workLocalOptions = useMemo(
    () =>
      input.workStateCode && input.workStateCode !== input.stateCode
        ? getWorkLocalOptionsForState(input.workStateCode)
        : [],
    [input.workStateCode, input.stateCode]
  );

  const estimatedGrossAnnual = useMemo(() => {
    if (input.payMode === 'hourly') {
      const reg = Math.max(0, input.hourlyRate) * Math.max(0, input.hoursPerWeek) * 52;
      const ot =
        Math.max(0, input.hourlyRate) *
        (input.overtimeMultiplier ?? 1.5) *
        Math.max(0, input.overtimeHoursPerWeek ?? 0) *
        52;
      return round2(reg + ot);
    }
    return Math.max(0, input.annualSalary);
  }, [
    input.payMode,
    input.annualSalary,
    input.hourlyRate,
    input.hoursPerWeek,
    input.overtimeHoursPerWeek,
    input.overtimeMultiplier,
  ]);

  const active401kLimit = useMemo(() => {
    const base = fedRules.retirementLimits.limit401k403b;
    const tier = input.retirement401k403b.ageBracket ?? 'under50';
    if (tier === 'age60to63') return base + fedRules.retirementLimits.superCatchup60To63;
    if (tier === 'age50to59' || tier === 'age64plus') {
      return base + fedRules.retirementLimits.catchup50Plus;
    }
    return base;
  }, [fedRules, input.retirement401k403b.ageBracket]);

  const activeHsaLimit = useMemo(() => {
    const coverage = input.hsaCoverage === 'family' ? 'family' : 'self';
    const base = coverage === 'family' ? fedRules.hsaLimits.family : fedRules.hsaLimits.selfOnly;
    const tier = input.retirement401k403b.ageBracket ?? 'under50';
    const includesCatchup = tier === 'age60to63' || tier === 'age64plus';
    return base + (includesCatchup ? fedRules.hsaLimits.catchup55Plus : 0);
  }, [fedRules, input.hsaCoverage, input.retirement401k403b.ageBracket]);

  const hsaAddsBackForState =
    input.stateCode === 'CA' ||
    input.stateCode === 'NJ' ||
    input.workStateCode === 'CA' ||
    input.workStateCode === 'NJ';

  useEffect(() => {
    if (k401Mode !== 'percent') return;
    const target = Math.round(estimatedGrossAnnual * (k401Percent / 100));
    setInput((prev) =>
      prev.retirement401k403b.annualContribution === target
        ? prev
        : {
            ...prev,
            retirement401k403b: {
              ...prev.retirement401k403b,
              annualContribution: target,
            },
          }
    );
  }, [k401Mode, k401Percent, estimatedGrossAnnual]);

  const withholdingResult = useMemo(() => calculatePayrollWithholding(input), [input]);
  const verifyExpectedResult = useMemo(() => {
    if (workbenchMode !== 'verify') return withholdingResult;
    return calculatePayrollWithholding({
      ...input,
      ytd: {
        ...input.ytd,
        singleCheckFicaMode: true,
      },
    });
  }, [workbenchMode, input, withholdingResult]);
  const annualResult = useMemo(() => calculateAnnualTaxLiability(input), [input]);
  const activeResult = engineMode === 'withholding' ? withholdingResult : annualResult;

  const reverseResult = useMemo(() => {
    if (workbenchMode !== 'reverse') return null;
    return solveNetToGross({
      baseInput: input,
      targetNetAmount: Number.isFinite(targetNetAmount) ? targetNetAmount : 0,
      targetBasis,
      engine: engineMode,
      retirement401kPercent: k401Mode === 'percent' ? k401Percent : undefined,
    });
  }, [workbenchMode, input, targetNetAmount, targetBasis, engineMode, k401Mode, k401Percent]);

  const effectiveActualNetInput = hasEditedActualNet
    ? actualNetInput
    : verifyExpectedResult.netPayPeriod.toFixed(2);

  const verificationResult = useMemo(() => {
    if (workbenchMode !== 'verify') return null;
    const parsedActual = parseFloat(effectiveActualNetInput);
    const validActual = Number.isFinite(parsedActual) && parsedActual >= 0 ? parsedActual : 0;
    const parseOptionalLine = (raw: string): number | undefined => {
      if (raw.trim() === '') return undefined;
      const n = parseFloat(raw);
      return Number.isFinite(n) && n >= 0 ? n : undefined;
    };
    return diagnosePaycheckVariance({
      actualNetPayPeriod: validActual,
      expectedResult: verifyExpectedResult,
      paycheckInput: {
        ...input,
        ytd: {
          ...input.ytd,
          singleCheckFicaMode: true,
        },
      },
      actualFederalTaxPeriod: parseOptionalLine(actualFedInput),
      actualStateLocalTaxPeriod: parseOptionalLine(actualStateLocalInput),
      actualFicaTaxPeriod: parseOptionalLine(actualFicaInput),
      confirmedW4Details,
      confirmedPreTaxTypes,
      confirmedYtdWages,
      includesBonusOrCommission,
      isMultiStateOrReciprocity,
    });
  }, [
    workbenchMode,
    effectiveActualNetInput,
    actualFedInput,
    actualStateLocalInput,
    actualFicaInput,
    verifyExpectedResult,
    input,
    confirmedW4Details,
    confirmedPreTaxTypes,
    confirmedYtdWages,
    includesBonusOrCommission,
    isMultiStateOrReciprocity,
  ]);

  const displayedResult =
    workbenchMode === 'verify'
      ? verifyExpectedResult
      : workbenchMode === 'reverse' && reverseResult
        ? reverseResult.verifiedResult
        : activeResult;

  const auditInput = useMemo<PaycheckInput>(() => {
    if (workbenchMode === 'reverse' && reverseResult) {
      return {
        ...input,
        payMode: 'salary',
        annualSalary: reverseResult.requiredGrossAnnual,
        ...(k401Mode === 'percent'
          ? {
              retirement401k403b: {
                ...input.retirement401k403b,
                annualContribution: round2(
                  reverseResult.verifiedResult.preTax401kAnnual +
                    (reverseResult.verifiedResult.mandatoryRothCatchupAnnual ?? 0)
                ),
              },
            }
          : {}),
      };
    }
    return input;
  }, [workbenchMode, reverseResult, input, k401Mode]);

  const auditWithholdingResult = useMemo(() => {
    if (workbenchMode === 'reverse' && reverseResult) {
      return calculatePayrollWithholding(auditInput);
    }
    return withholdingResult;
  }, [workbenchMode, reverseResult, auditInput, withholdingResult]);

  const auditAnnualResult = useMemo(() => {
    if (workbenchMode === 'reverse' && reverseResult) {
      return calculateAnnualTaxLiability(auditInput);
    }
    return annualResult;
  }, [workbenchMode, reverseResult, auditInput, annualResult]);

  const annualSchedule = useMemo(
    () => (ledgerView === 'schedule' ? generateAnnualPaySchedule(auditInput) : null),
    [ledgerView, auditInput]
  );

  const w4Reconciliation = useMemo(
    () => computeW4Reconciliation(auditWithholdingResult, auditAnnualResult, auditInput),
    [auditWithholdingResult, auditAnnualResult, auditInput]
  );

  const bracketSummary = useMemo(() => {
    const useStep2HalfBrackets =
      displayedResult.engine === 'withholding' && input.w4.step2MultipleJobs;
    const baseStdDed = fedRules.standardDeduction[input.filingStatus];
    const stdDed = useStep2HalfBrackets ? baseStdDed / 2 : baseStdDed;
    const totalPreTax =
      displayedResult.preTaxSection125Annual +
      displayedResult.preTaxHsaAnnual +
      displayedResult.preTax401kAnnual +
      displayedResult.preTax457bAnnual;
    const obbbaTotal =
      displayedResult.engine === 'annual'
        ? (displayedResult.allowableObbbaDeductionAnnual ?? 0)
        : 0;
    const adjustedGross =
      displayedResult.grossAnnual -
      totalPreTax +
      Math.max(0, input.w4.step4aOtherIncome) -
      Math.max(0, input.w4.step4bDeductions) -
      obbbaTotal;
    const taxableIncome = Math.max(0, adjustedGross - stdDed);
    return computeFederalBracketSlices(
      taxYear,
      input.filingStatus,
      taxableIncome,
      useStep2HalfBrackets
    );
  }, [
    fedRules,
    taxYear,
    input.filingStatus,
    input.w4.step2MultipleJobs,
    input.w4.step4aOtherIncome,
    input.w4.step4bDeductions,
    displayedResult.allowableObbbaDeductionAnnual,
    displayedResult.engine,
    displayedResult.grossAnnual,
    displayedResult.preTaxSection125Annual,
    displayedResult.preTaxHsaAnnual,
    displayedResult.preTax401kAnnual,
    displayedResult.preTax457bAnnual,
  ]);

  const handleTaxYearSwitch = (yr: SupportedTaxYear) => {
    if (yr !== taxYear) {
      clearVerifyActualInputs();
    }
    const nextPayDate = yr === 2027 ? '2027-02-15' : '2026-07-15';
    const upgradedLocal =
      yr === 2027 && input.stateCode === 'PA' && input.localId === 'PA_NONE'
        ? 'PA_PHILA_RES'
        : undefined;
    setInput((prev) => ({
      ...prev,
      taxYear: yr,
      payDate: nextPayDate,
      localId:
        yr === 2027 && prev.stateCode === 'PA' && prev.localId === 'PA_NONE'
          ? 'PA_PHILA_RES'
          : prev.localId,
      workLocalId:
        yr === 2027 &&
        prev.workStateCode === 'PA' &&
        prev.stateCode !== 'PA' &&
        !prev.workLocalId
          ? 'PA_PHILA_NONRES'
          : prev.workLocalId,
    }));
    if (upgradedLocal) {
      onLocalChange?.(upgradedLocal);
    }
    onTaxYearChange?.(yr);
  };

  const handlePayDateChange = (nextDate: string) => {
    if (!nextDate || !/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
      const fallback = taxYear === 2027 ? '2027-02-15' : '2026-07-15';
      setInput((prev) => ({ ...prev, payDate: fallback }));
      return;
    }
    const yearPrefix = Number(nextDate.slice(0, 4));
    if (yearPrefix === 2026 || yearPrefix === 2027) {
      const nextYear: SupportedTaxYear = yearPrefix;
      const upgradedLocal =
        nextYear === 2027 && input.stateCode === 'PA' && input.localId === 'PA_NONE'
          ? 'PA_PHILA_RES'
          : undefined;
      setInput((prev) => ({
        ...prev,
        taxYear: nextYear,
        payDate: nextDate,
        localId:
          nextYear === 2027 && prev.stateCode === 'PA' && prev.localId === 'PA_NONE'
            ? 'PA_PHILA_RES'
            : prev.localId,
        workLocalId:
          nextYear === 2027 &&
          prev.workStateCode === 'PA' &&
          prev.stateCode !== 'PA' &&
          !prev.workLocalId
            ? 'PA_PHILA_NONRES'
            : prev.workLocalId,
      }));
      if (upgradedLocal) {
        onLocalChange?.(upgradedLocal);
      }
      if (nextYear !== taxYear) {
        clearVerifyActualInputs();
        onTaxYearChange?.(nextYear);
      }
      return;
    }
    // Clamp out-of-range typed dates strictly to supported 2027 rule bounds
    const clampedYear: SupportedTaxYear = yearPrefix < 2026 ? 2026 : 2027;
    const clampedDate = clampedYear === 2026 ? '2026-01-01' : '2027-12-31';
    const upgradedLocal =
      clampedYear === 2027 && input.stateCode === 'PA' && input.localId === 'PA_NONE'
        ? 'PA_PHILA_RES'
        : undefined;
    setInput((prev) => ({
      ...prev,
      taxYear: clampedYear,
      payDate: clampedDate,
      localId:
        clampedYear === 2027 && prev.stateCode === 'PA' && prev.localId === 'PA_NONE'
          ? 'PA_PHILA_RES'
          : prev.localId,
      workLocalId:
        clampedYear === 2027 &&
        prev.workStateCode === 'PA' &&
        prev.stateCode !== 'PA' &&
        !prev.workLocalId
          ? 'PA_PHILA_NONRES'
          : prev.workLocalId,
    }));
    if (upgradedLocal) {
      onLocalChange?.(upgradedLocal);
    }
    if (clampedYear !== taxYear) {
      clearVerifyActualInputs();
      onTaxYearChange?.(clampedYear);
    }
  };

  const handleStateSelect = (code: StateCode) => {
    if (code !== input.stateCode) {
      clearVerifyActualInputs();
    }
    const st = getStateRules(code, taxYear);
    setInput((prev) => ({
      ...prev,
      stateCode: code,
      workStateCode: prev.workStateCode === code ? undefined : prev.workStateCode,
      workLocalId: prev.workStateCode === code ? undefined : prev.workLocalId,
      localId: st.defaultLocalId,
    }));
    onStateChange?.(code);
    onLocalChange?.(st.defaultLocalId);
  };

  const handleLocalSelect = (localId: string) => {
    setInput((prev) => ({ ...prev, localId }));
    onLocalChange?.(localId);
  };

  const addMedDivergence =
    Math.abs(auditWithholdingResult.additionalMedicareAnnual - auditAnnualResult.additionalMedicareAnnual) >= 1;
  const fedTaxDivergence =
    Math.abs(auditWithholdingResult.federalIncomeTaxAnnual - auditAnnualResult.federalIncomeTaxAnnual) >= 25;

  const hasGross = displayedResult.grossAnnual > 0;
  const gross = Math.max(displayedResult.grossAnnual, 1);
  const ficaAnnual =
    displayedResult.socialSecurityAnnual +
    displayedResult.medicareAnnual +
    displayedResult.additionalMedicareAnnual;
  const stateLocalAnnual =
    displayedResult.stateIncomeTaxAnnual +
    displayedResult.localTaxAnnual +
    displayedResult.mandatoryProgramsAnnual;
  const incomeTaxAnnual = displayedResult.federalIncomeTaxAnnual + stateLocalAnnual;
  const ficaAndDedAnnual = hasGross
    ? Math.max(0, displayedResult.grossAnnual - displayedResult.netPayAnnual - incomeTaxAnnual)
    : 0;
  const totalTaxesAnnual = incomeTaxAnnual + ficaAnnual;
  const takeHomePct = hasGross
    ? Math.max(0, Math.min(100, (displayedResult.netPayAnnual / gross) * 100))
    : 0;
  const incomeTaxPct = hasGross
    ? Math.max(0, Math.min(100 - takeHomePct, (incomeTaxAnnual / gross) * 100))
    : 0;
  const ficaAndDedPct = hasGross ? Math.max(0, 100 - takeHomePct - incomeTaxPct) : 0;
  const clampedSliderSalary = Math.min(350000, Math.max(25000, input.annualSalary));
  const salarySliderPct = ((clampedSliderSalary - 25000) / (350000 - 25000)) * 100;

  const canExport = async () => !isScopeBlocked && await primaryScopeAccess.revalidate()
    && (!input.workStateCode || input.workStateCode === input.stateCode || await workScopeAccess.revalidate());

  const handleCopySummary = async () => {
    if (isScopeBlocked) return;
    if (!(await canExport())) return;
    const lines = formatPaycheckSummaryText({
      result: displayedResult,
      taxYear,
      stateName: currentState.name,
      frequencyLabel: FREQUENCY_LABELS[input.payFrequency].split(' ')[0],
    });

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(lines).catch(() => {});
    }
    setCopiedSummary(true);
    window.setTimeout(() => setCopiedSummary(false), 1800);
  };

  const handlePrint = async () => {
    if (isScopeBlocked || typeof window === 'undefined') return;
    if (!(await canExport())) return;
    window.print();
  };

  const handleCopyShareLink = () => {
    if (typeof window === 'undefined') return;
    const query = encodeWorkbenchQuery(auditInput, engineMode, workbenchMode, {
      targetNetAmount: workbenchMode === 'reverse' ? targetNetAmount : undefined,
      targetBasis: workbenchMode === 'reverse' ? targetBasis : undefined,
      k401Percent: k401Mode === 'percent' ? k401Percent : undefined,
    });
    const fullUrl = shareScenario(query);
    if (!fullUrl) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(fullUrl).catch(() => {});
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const persistSavedScenarios = (next: SavedScenario[]) => {
    setSavedScenarios(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(SAVED_SCENARIOS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota or private-mode restrictions
      }
    }
  };

  const handleSaveScenario = (customName: string) => {
    const query = encodeWorkbenchQuery(auditInput, engineMode, workbenchMode, {
      targetNetAmount: workbenchMode === 'reverse' ? targetNetAmount : undefined,
      targetBasis: workbenchMode === 'reverse' ? targetBasis : undefined,
      k401Percent: k401Mode === 'percent' ? k401Percent : undefined,
    });
    const trimmed = customName.trim();
    const scenario: SavedScenario = {
      id: `sc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name:
        trimmed ||
        buildDefaultScenarioName({
          stateCode: auditInput.stateCode,
          workStateCode: auditInput.workStateCode,
          grossAnnual: displayedResult.grossAnnual,
          taxYear,
        }),
      savedAt: new Date().toISOString(),
      query,
      stateCode: auditInput.stateCode,
      workStateCode:
        auditInput.workStateCode && auditInput.workStateCode !== auditInput.stateCode
          ? auditInput.workStateCode
          : undefined,
      taxYear,
      engineMode,
      payFrequency: auditInput.payFrequency,
      grossAnnual: displayedResult.grossAnnual,
      netPayAnnual: displayedResult.netPayAnnual,
      netPayPeriod: displayedResult.netPayPeriod,
    };
    persistSavedScenarios(upsertSavedScenario(savedScenarios, scenario));
  };

  const prevExternalTaxYearRef = useRef<SupportedTaxYear | undefined>(externalTaxYear);
  useEffect(() => {
    if (externalTaxYear && externalTaxYear !== prevExternalTaxYearRef.current) {
      prevExternalTaxYearRef.current = externalTaxYear;
      if (externalTaxYear !== input.taxYear) {
        handleTaxYearSwitch(externalTaxYear);
      }
    }
  }, [externalTaxYear]);

  const handleLoadScenario = (scenario: SavedScenario) => {
    if (!lockStateSelection && onStateChange && scenario.stateCode !== input.stateCode) {
      onStateChange(scenario.stateCode, scenario.query);
      return;
    }

    const decoded = decodeWorkbenchQuery(scenario.query, scenario.stateCode);
    const nextInput = buildInputFromUrlState(decoded);
    const resolvedState =
      !lockStateSelection && !onStateChange ? scenario.stateCode : input.stateCode;
    const finalInput: PaycheckInput =
      resolvedState === nextInput.stateCode
        ? nextInput
        : {
            ...nextInput,
            stateCode: resolvedState,
            localId: getStateRules(resolvedState, nextInput.taxYear as SupportedTaxYear).defaultLocalId,
          };
    setInput(finalInput);
    setWorkbenchMode(decoded.workbenchMode ?? 'stub');
    setEngineMode(decoded.engineMode ?? scenario.engineMode);
    setK401Mode(decoded.k401Percent !== undefined ? 'percent' : 'dollar');
    setK401Percent(decoded.k401Percent ?? 0);
    setSec125Unit('annual');
    setTargetNetAmount(decoded.targetNetAmount ?? 85000);
    setTargetBasis(decoded.targetBasis ?? 'annual');
    setShowAdvanced(Boolean(decoded.hasAdvancedParams));
    clearVerifyActualInputs();
    setConfirmedW4Details(false);
    setConfirmedPreTaxTypes(false);
    setConfirmedYtdWages(false);
    setIncludesBonusOrCommission(false);
    setIsMultiStateOrReciprocity(false);
    onTaxYearChange?.(finalInput.taxYear === 2027 ? 2027 : 2026);
    if (finalInput.localId) onLocalChange?.(finalInput.localId);
  };

  const handleDeleteScenario = (id: string) => {
    persistSavedScenarios(removeSavedScenario(savedScenarios, id));
  };

  const handleApplyW4Step4c = () => {
    if (w4Reconciliation.recommendedExtraStep4cPerPeriod <= 0) return;
    setInput((prev) => ({
      ...prev,
      w4: {
        ...prev.w4,
        step4cExtraWithholdingPerPeriod:
          prev.w4.step4cExtraWithholdingPerPeriod + w4Reconciliation.recommendedExtraStep4cPerPeriod,
      },
    }));
    setShowAdvanced(true);
  };

  const handleExportCsv = async () => {
    if (!(await canExport())) return;
    if (ledgerView === 'schedule' && annualSchedule) {
      const schedRows: string[][] = [
        [
          'Check #',
          'Gross ($)',
          'Pre-Tax ($)',
          'Federal ($)',
          'Social Security ($)',
          'Medicare + Addl ($)',
          'State/Local/Insurance ($)',
          'Post-Tax ($)',
          'Net Pay ($)',
          'YTD Net ($)',
          'Milestones',
        ],
      ];
      for (const p of annualSchedule.periods) {
        schedRows.push([
          String(p.periodNumber),
          p.gross.toFixed(2),
          (p.preTaxBenefits + p.preTaxRetirement).toFixed(2),
          p.federalTax.toFixed(2),
          p.socialSecurity.toFixed(2),
          (p.medicare + p.additionalMedicare).toFixed(2),
          (p.stateTax + p.localTax + p.mandatoryPrograms).toFixed(2),
          p.postTax.toFixed(2),
          p.netPay.toFixed(2),
          p.ytdNet.toFixed(2),
          p.milestones.join(' | '),
        ]);
      }
      schedRows.push([
        'TOTAL',
        annualSchedule.totals.gross.toFixed(2),
        (annualSchedule.totals.preTaxBenefits + annualSchedule.totals.preTaxRetirement).toFixed(2),
        annualSchedule.totals.federalTax.toFixed(2),
        annualSchedule.totals.socialSecurity.toFixed(2),
        (annualSchedule.totals.medicare + annualSchedule.totals.additionalMedicare).toFixed(2),
        (
          annualSchedule.totals.stateTax +
          annualSchedule.totals.localTax +
          annualSchedule.totals.mandatoryPrograms
        ).toFixed(2),
        annualSchedule.totals.postTax.toFixed(2),
        annualSchedule.totals.netPay.toFixed(2),
        annualSchedule.totals.netPay.toFixed(2),
        '',
      ]);
      const schedCsv = schedRows
        .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
        .join('\n');
      const blob = new Blob([schedCsv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `paycheck-schedule-${annualSchedule.taxYear}-${currentState.code.toLowerCase()}-${annualSchedule.periodsPerYear}checks.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      return;
    }

    const freqLabel = FREQUENCY_LABELS[input.payFrequency].split(' ')[0];
    const rows: Array<[string, string, string, string]> = [
      ['Pay Stub Component', `Per ${freqLabel} ($)`, 'Annualized ($)', '% of Gross'],
      [
        'Gross Compensation',
        displayedResult.grossPeriod.toFixed(2),
        displayedResult.grossAnnual.toFixed(2),
        hasGross ? '100.0%' : '0.0%',
      ],
    ];
    const pushRow = (label: string, period: number, annual: number) => {
      rows.push([
        label,
        (-period).toFixed(2),
        (-annual).toFixed(2),
        `${hasGross ? ((annual / gross) * 100).toFixed(2) : '0.00'}%`,
      ]);
    };
    if (displayedResult.preTaxSection125Annual > 0) {
      pushRow('Section 125 Pre-Tax Benefits', displayedResult.preTaxSection125Period, displayedResult.preTaxSection125Annual);
    }
    if (displayedResult.preTaxHsaAnnual > 0) {
      pushRow('HSA Pre-Tax Payroll Contribution', displayedResult.preTaxHsaPeriod, displayedResult.preTaxHsaAnnual);
    }
    if (displayedResult.preTax401kAnnual > 0) {
      pushRow('401(k)/403(b) Pre-Tax Deferral', displayedResult.preTax401kPeriod, displayedResult.preTax401kAnnual);
    }
    if (displayedResult.preTax457bAnnual > 0) {
      pushRow('457(b) Independent Pool Deferral', displayedResult.preTax457bPeriod, displayedResult.preTax457bAnnual);
    }
    pushRow('Federal Income Tax', displayedResult.federalIncomeTaxPeriod, displayedResult.federalIncomeTaxAnnual);
    pushRow('Social Security (6.2%)', displayedResult.socialSecurityPeriod, displayedResult.socialSecurityAnnual);
    pushRow('Medicare (1.45%)', displayedResult.medicarePeriod, displayedResult.medicareAnnual);
    if (displayedResult.additionalMedicareAnnual > 0 || displayedResult.additionalMedicarePeriod > 0) {
      pushRow('Additional Medicare (+0.9%)', displayedResult.additionalMedicarePeriod, displayedResult.additionalMedicareAnnual);
    }
    pushRow(
      displayedResult.crossStateSummary
        ? formatCrossStateCsvStateTaxLabel(displayedResult.crossStateSummary, currentState.name)
        : `${currentState.name} State Income Tax`,
      displayedResult.stateIncomeTaxPeriod,
      displayedResult.stateIncomeTaxAnnual
    );
    if (displayedResult.localTaxAnnual > 0 || displayedResult.localTaxPeriod > 0) {
      pushRow(`Local Tax (${displayedResult.localLabelApplied})`, displayedResult.localTaxPeriod, displayedResult.localTaxAnnual);
    }
    for (const prog of displayedResult.mandatoryPrograms) {
      pushRow(prog.name, prog.periodAmount, prog.annualAmount);
    }
    const mandatoryRothAnnualCsv = displayedResult.mandatoryRothCatchupAnnual ?? 0;
    const mandatoryRothPeriodCsv = displayedResult.mandatoryRothCatchupPeriod ?? 0;
    if (mandatoryRothAnnualCsv > 0) {
      pushRow(
        'Mandatory Roth Catch-Up (SECURE 2.0)',
        mandatoryRothPeriodCsv,
        mandatoryRothAnnualCsv
      );
    }
    const otherPostTaxAnnualCsv = round2(
      Math.max(0, displayedResult.postTaxAnnual - mandatoryRothAnnualCsv)
    );
    const otherPostTaxPeriodCsv = round2(
      Math.max(0, displayedResult.postTaxPeriod - mandatoryRothPeriodCsv)
    );
    if (otherPostTaxAnnualCsv > 0) {
      pushRow('Post-Tax Deductions', otherPostTaxPeriodCsv, otherPostTaxAnnualCsv);
    }
    rows.push([
      'Net Take-Home Pay',
      displayedResult.netPayPeriod.toFixed(2),
      displayedResult.netPayAnnual.toFixed(2),
      `${takeHomePct.toFixed(2)}%`,
    ]);

    const csv = rows
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `paycheck-studio-${taxYear}-${currentState.code.toLowerCase()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const defaultBaseline = useMemo(
    () =>
      createDefaultPaycheckInput({
        payMode: initialPayMode,
        annualSalary: 120000,
        hourlyRate: initialPayMode === 'hourly' ? 35 : 55,
      }),
    [initialPayMode]
  );
  const defaultPayDateForYear = taxYear === 2027 ? '2027-02-15' : '2026-07-15';

  const isInputModified =
    input.annualSalary !== defaultBaseline.annualSalary ||
    input.payMode !== defaultBaseline.payMode ||
    input.hourlyRate !== defaultBaseline.hourlyRate ||
    input.hoursPerWeek !== defaultBaseline.hoursPerWeek ||
    (input.overtimeHoursPerWeek ?? 0) !== (defaultBaseline.overtimeHoursPerWeek ?? 0) ||
    (input.overtimeMultiplier ?? 1.5) !== (defaultBaseline.overtimeMultiplier ?? 1.5) ||
    input.localId !== currentState.defaultLocalId ||
    Boolean(input.workStateCode && input.workStateCode !== input.stateCode) ||
    Boolean(input.workLocalId) ||
    input.payDate !== defaultPayDateForYear ||
    input.filingStatus !== defaultBaseline.filingStatus ||
    input.payFrequency !== defaultBaseline.payFrequency ||
    input.section125Annual !== defaultBaseline.section125Annual ||
    (input.hsaAnnual ?? 0) !== (defaultBaseline.hsaAnnual ?? 0) ||
    (input.hsaCoverage ?? 'self') !== (defaultBaseline.hsaCoverage ?? 'self') ||
    input.retirement401k403b.annualContribution !== defaultBaseline.retirement401k403b.annualContribution ||
    input.retirement401k403b.ytdAmount !== defaultBaseline.retirement401k403b.ytdAmount ||
    input.retirement401k403b.ageBracket !== defaultBaseline.retirement401k403b.ageBracket ||
    Boolean(input.retirement401k403b.mandatoryRothCatchup) ||
    input.retirement457b.annualContribution !== defaultBaseline.retirement457b.annualContribution ||
    input.retirement457b.ytdAmount !== defaultBaseline.retirement457b.ytdAmount ||
    input.retirement457b.ageBracket !== defaultBaseline.retirement457b.ageBracket ||
    input.postTaxDeductionsAnnual !== defaultBaseline.postTaxDeductionsAnnual ||
    input.ytd.ytdEmployerSsTaxableWages !== defaultBaseline.ytd.ytdEmployerSsTaxableWages ||
    input.ytd.ytdEmployerMedicareTaxableWages !== defaultBaseline.ytd.ytdEmployerMedicareTaxableWages ||
    input.ytd.ytdEmployerSsWithheld !== defaultBaseline.ytd.ytdEmployerSsWithheld ||
    input.ytd.ytdEmployerMedicareWithheld !== defaultBaseline.ytd.ytdEmployerMedicareWithheld ||
    input.ytd.ytdAllEmployersGrossTaxableIncome !== defaultBaseline.ytd.ytdAllEmployersGrossTaxableIncome ||
    (input.ytd.remainingPayPeriods ?? 0) !== (defaultBaseline.ytd.remainingPayPeriods ?? 0) ||
    input.ytd.ytdFedWithheld !== defaultBaseline.ytd.ytdFedWithheld ||
    input.ytd.ytdStateWithheld !== defaultBaseline.ytd.ytdStateWithheld ||
    input.w4.step2MultipleJobs !== defaultBaseline.w4.step2MultipleJobs ||
    input.w4.step3DependentsCredit !== defaultBaseline.w4.step3DependentsCredit ||
    input.w4.step4aOtherIncome !== defaultBaseline.w4.step4aOtherIncome ||
    input.w4.step4bDeductions !== defaultBaseline.w4.step4bDeductions ||
    input.w4.step4cExtraWithholdingPerPeriod !== defaultBaseline.w4.step4cExtraWithholdingPerPeriod ||
    (input.obbbaOvertimeDeduction ?? 0) !== (defaultBaseline.obbbaOvertimeDeduction ?? 0) ||
    (input.obbbaTipDeduction ?? 0) !== (defaultBaseline.obbbaTipDeduction ?? 0) ||
    (workbenchMode === 'reverse' && (targetNetAmount !== 85000 || targetBasis !== 'annual')) ||
    (workbenchMode === 'verify' &&
      (hasEditedActualNet ||
        actualFedInput.trim() !== '' ||
        actualStateLocalInput.trim() !== '' ||
        actualFicaInput.trim() !== '' ||
        confirmedW4Details ||
        confirmedPreTaxTypes ||
        confirmedYtdWages ||
        includesBonusOrCommission ||
        isMultiStateOrReciprocity));

  const handleResetDefaults = () => {
    const st = getStateRules(input.stateCode, taxYear);
    setEngineMode('withholding');
    setSec125Unit('annual');
    setK401Mode('dollar');
    setK401Percent(0);
    setTargetNetAmount(85000);
    setTargetBasis('annual');
    setHasEditedActualNet(false);
    setActualNetInput('');
    setActualFedInput('');
    setActualStateLocalInput('');
    setActualFicaInput('');
    setConfirmedW4Details(false);
    setConfirmedPreTaxTypes(false);
    setConfirmedYtdWages(false);
    setIncludesBonusOrCommission(false);
    setIsMultiStateOrReciprocity(false);
    setInput(
      createDefaultPaycheckInput({
        taxYear,
        payDate: taxYear === 2027 ? '2027-02-15' : '2026-07-15',
        stateCode: input.stateCode,
        localId: st.defaultLocalId,
        payMode: initialPayMode,
        annualSalary: 120000,
        hourlyRate: initialPayMode === 'hourly' ? 35 : 55,
      })
    );
    onLocalChange?.(st.defaultLocalId);
    if (typeof window !== 'undefined' && readScenario()) {
      const cleanSearch = workbenchMode === 'stub' ? '' : `?mode=${workbenchMode}`;
      window.history.replaceState({}, '', `${window.location.pathname}${scenarioFragment(cleanSearch)}`);
    }
  };

  const fmtOutflow = (v: number) => (v > 0 ? `-${formatCurrency(v)}` : '$0.00');

  const renderLedgerPct = (
    annualAmount: number,
    barTone: 'dark' | 'muted' = 'dark',
    decimals = 2
  ) => {
    const pct = hasGross ? Math.max(0, Math.min(1, annualAmount / gross)) : 0;
    return (
      <div className="flex flex-col items-end gap-1">
        <span>{formatPercent(pct, decimals)}</span>
        <span className="w-12 h-[3px] bg-[#ECECE6] rounded-[1px] overflow-hidden block" aria-hidden="true">
          <span
            style={{ transform: `scaleX(${pct})`, transformOrigin: 'right' }}
            className={`block w-full h-full transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              barTone === 'dark' ? 'bg-[#0B0D0E]' : 'bg-[#7A7F82]'
            }`}
          />
        </span>
      </div>
    );
  };

  const primaryScopeAccess = useRuleManifestScope({
    jurisdiction: input.stateCode,
    localId: input.localId,
    taxYear,
    payDate: input.payDate,
  });
  const workScopeAccess = useRuleManifestScope({
    jurisdiction:
      input.workStateCode && input.workStateCode !== input.stateCode
        ? input.workStateCode
        : undefined,
    localId:
      input.workStateCode && input.workStateCode !== input.stateCode
        ? input.workLocalId
        : undefined,
    taxYear,
    payDate: input.payDate,
  });
  const isScopeBlocked = primaryScopeAccess.blocked || workScopeAccess.blocked;
  const activeBlockedAccess = primaryScopeAccess.blocked ? primaryScopeAccess : workScopeAccess;

  const is2027StateCarryover = taxYear === 2027 && currentState.status !== 'verified';

  const inputClass =
    'w-full px-3 py-2 bg-[#FCFCFA] border border-[#D4D4CC] rounded-[3px] text-sm text-[#0B0D0E] focus:outline-none focus:border-[#0B0D0E] focus:bg-white transition-colors';

  return (
    <section aria-label="Interactive Paycheck Workbench" className="space-y-6">
      {/* Unified Blueprint Mode & Tax-Year Bar */}
      <div className="bg-white border border-[#D4D4CC] rounded-[4px] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* 3 Workbench Modes with GPU-gliding active indicator */}
        <SlidingSwitch<WorkbenchMode>
          ariaLabel="Workbench Mode"
          controlRole="tablist"
          tone="obsidian"
          className="w-full sm:w-auto sm:min-w-[330px]"
          value={workbenchMode}
          onChange={(nextMode) => {
            setWorkbenchMode(nextMode);
            if (typeof window !== 'undefined') {
              const nextSearch = resolveModeSwitchSearch(
                readScenario(),
                nextMode,
                auditInput,
                engineMode,
                initialStateCode,
                {
                  targetNetAmount: nextMode === 'reverse' ? targetNetAmount : undefined,
                  targetBasis: nextMode === 'reverse' ? targetBasis : undefined,
                  k401Percent: k401Mode === 'percent' ? k401Percent : undefined,
                }
              );
              if (onModeChange) {
                onModeChange(nextMode, nextSearch);
              } else if (decodeWorkbenchQuery(readScenario(), initialStateCode).hasParams) {
                window.history.replaceState({}, '', `${window.location.pathname}${scenarioFragment(nextSearch)}`);
              }
            } else {
              onModeChange?.(nextMode);
            }
          }}
          options={[
            { value: 'stub', label: 'Paycheck Stub', shortLabel: 'Paycheck' },
            { value: 'verify', label: 'Verify Stub', shortLabel: 'Verify' },
            { value: 'reverse', label: 'Net-to-Gross', shortLabel: 'Net→Gross' },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Tax Year Switch */}
          <SlidingSwitch<SupportedTaxYear>
            ariaLabel="Tax Year"
            controlRole="group"
            tone="obsidian"
            className="min-w-[228px]"
            value={taxYear}
            onChange={handleTaxYearSwitch}
            options={[
              { value: 2026, label: '2026 archive' },
              { value: 2027, label: 'Tax Year 2027' },
            ]}
          />

          {/* Engine Mode Switch */}
          {workbenchMode !== 'verify' && (
            <SlidingSwitch<EngineMode>
              ariaLabel="Calculation Engine"
              controlRole="group"
              tone="chartreuse"
              className="min-w-[196px]"
              value={engineMode}
              onChange={setEngineMode}
              options={[
                { value: 'withholding', label: 'Pub 15-T' },
                { value: 'annual', label: 'Annual Tax' },
              ]}
            />
          )}
        </div>
      </div>

      {/* 2027 State Carryover Clarity Notice */}
      {is2027StateCarryover && (
        <div
          role="note"
          data-testid="state-2027-carryover-note"
          className="bg-[#FEFCE8] border border-[#CA8A04]/40 rounded-[4px] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#713F12]"
        >
          <span>
            <strong className="font-mono text-[11px] uppercase mr-1.5">2027 review in progress:</strong>
            Full take-home estimates for {currentState.name} are pending official withholding tables. Switch to 2026 for verified take-home pay, or review gross pay below.
          </span>
        </div>
      )}

      {/* Top Grid: Fig. 01 Input Parameters (5 cols) | Obsidian Readout + Fig. 02 Bracket Chart (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT 5 COLS: Fig. 01 — Input Parameters */}
        <div className="lg:col-span-5 bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
          <div className="px-4 sm:px-5 py-3 border-b border-[#E5E5DF] flex flex-wrap items-center justify-between gap-2 bg-[#F7F7F3]">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="font-mono text-[11px] font-medium text-[#4D5154] whitespace-nowrap">
                [ fig. 01 — <span className="sm:hidden">inputs</span>
                <span className="hidden sm:inline">input parameters</span> ]
              </span>
              {isInputModified && (
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  aria-label="Reset calculator inputs to defaults"
                  className="shrink-0 inline-flex items-center gap-1 font-mono text-[10px] font-medium text-[#54585A] hover:text-[#0B0D0E] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
            {workbenchMode !== 'reverse' && (
              <SlidingSwitch<PayMode>
                ariaLabel="Pay Type"
                controlRole="group"
                tone="obsidian"
                size="xs"
                className="shrink-0 min-w-[126px]"
                value={input.payMode}
                onChange={(mode) => setInput((prev) => ({ ...prev, payMode: mode }))}
                options={[
                  { value: 'salary', label: 'Salary' },
                  { value: 'hourly', label: 'Hourly' },
                ]}
              />
            )}
          </div>

          <div className="p-5 space-y-5">
            {/* Reverse Net-to-Gross Input OR Gross Compensation */}
            {workbenchMode === 'reverse' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="target-net-input" className="font-mono text-xs font-semibold text-[#0B0D0E]">
                    Target Take-Home Pay
                  </label>
                  <SlidingSwitch<'annual' | 'period'>
                    ariaLabel="Target Take-Home Basis"
                    controlRole="group"
                    tone="obsidian"
                    size="xs"
                    className="min-w-[136px]"
                    value={targetBasis}
                    onChange={(nextBasis) => {
                      if (nextBasis === targetBasis) return;
                      const periods = Math.max(1, displayedResult.periodsPerYear);
                      setTargetBasis(nextBasis);
                      setTargetNetAmount((prev) => {
                        const safe = Number.isFinite(prev) && prev > 0 ? prev : 0;
                        if (nextBasis === 'period') {
                          return round2(safe / periods);
                        }
                        return Math.round(safe * periods);
                      });
                    }}
                    options={[
                      { value: 'annual', label: 'Annual' },
                      { value: 'period', label: 'Period' },
                    ]}
                  />
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-[#6B7073]">
                    $
                  </span>
                  <input
                    id="target-net-input"
                    type="number"
                    min={0}
                    step={targetBasis === 'annual' ? 1000 : 0.01}
                    value={targetNetAmount}
                    onChange={(e) => setTargetNetAmount(parseNonNegative(e.target.value))}
                    className={`${inputClass} pl-7 font-mono text-base font-semibold tabular-nums`}
                  />
                </div>
                <p className="text-xs text-[#54585A] leading-relaxed">
                  Solves required gross salary within &lt;$0.05 round-trip error while preserving your 401(k), 457(b), and Section 125 deductions.
                </p>
              </div>
            ) : input.payMode === 'salary' ? (
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="annual-salary" className="font-mono text-xs font-semibold text-[#0B0D0E]">
                    Gross Annual Salary
                  </label>
                  <div className="flex items-center border border-[#D4D4CC] rounded-[3px] px-2.5 py-1 bg-[#FCFCFA]">
                    <span className="font-mono text-xs text-[#6B7073] mr-1">$</span>
                    <input
                      id="annual-salary"
                      type="number"
                      min={0}
                      step={1000}
                      value={input.annualSalary}
                      onChange={(e) =>
                        setInput((prev) => ({
                          ...prev,
                          annualSalary: parseNonNegative(e.target.value),
                        }))
                      }
                      className="w-28 font-mono text-sm font-semibold text-right text-[#0B0D0E] bg-transparent focus:outline-none tabular-nums"
                    />
                  </div>
                </div>

                <input
                  type="range"
                  aria-label="Adjust annual salary"
                  min={25000}
                  max={350000}
                  step={1000}
                  value={clampedSliderSalary}
                  style={{ '--slider-pct': `${salarySliderPct.toFixed(2)}%` } as React.CSSProperties}
                  onChange={(e) =>
                    setInput((prev) => ({ ...prev, annualSalary: Number(e.target.value) }))
                  }
                  className="w-full warp-slider"
                />

                <div className="grid grid-cols-5 gap-1.5">
                  {SALARY_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setInput((prev) => ({ ...prev, annualSalary: preset }))}
                      className={`warp-btn-press py-1.5 font-mono text-xs font-medium border rounded-[2px] whitespace-nowrap cursor-pointer tabular-nums ${
                        input.annualSalary === preset
                          ? 'bg-[#C4F82A] border-[#0B0D0E] text-[#0B0D0E] font-semibold'
                          : 'bg-[#FCFCFA] border-[#DCDCD5] text-[#4D5154] hover:border-[#0B0D0E] hover:text-[#0B0D0E]'
                      }`}
                    >
                      ${preset / 1000}k
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label htmlFor="hourly-rate" className="block font-mono text-[11px] text-[#54585A] mb-1">
                      Hourly ($)
                    </label>
                    <input
                      id="hourly-rate"
                      type="number"
                      min={0}
                      step={0.5}
                      value={input.hourlyRate}
                      onChange={(e) =>
                        setInput((prev) => ({
                          ...prev,
                          hourlyRate: parseNonNegative(e.target.value),
                        }))
                      }
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label htmlFor="hours-week" className="block font-mono text-[11px] text-[#54585A] mb-1">
                      Reg Hrs/Wk
                    </label>
                    <input
                      id="hours-week"
                      type="number"
                      min={0}
                      max={100}
                      value={input.hoursPerWeek}
                      onChange={(e) =>
                        setInput((prev) => ({
                          ...prev,
                          hoursPerWeek: parseNonNegative(e.target.value),
                        }))
                      }
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label htmlFor="ot-hours-week" className="block font-mono text-[11px] text-[#54585A] mb-1">
                      OT Hrs/Wk
                    </label>
                    <input
                      id="ot-hours-week"
                      type="number"
                      min={0}
                      max={60}
                      value={input.overtimeHoursPerWeek ?? 0}
                      onChange={(e) =>
                        setInput((prev) => ({
                          ...prev,
                          overtimeHoursPerWeek: parseNonNegative(e.target.value),
                        }))
                      }
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label htmlFor="ot-mult" className="block font-mono text-[11px] text-[#54585A] mb-1">
                      OT Rate
                    </label>
                    <select
                      id="ot-mult"
                      value={input.overtimeMultiplier ?? 1.5}
                      onChange={(e) =>
                        setInput((prev) => ({
                          ...prev,
                          overtimeMultiplier: Number(e.target.value) as 1.5 | 2.0,
                        }))
                      }
                      className={`${inputClass} font-mono tabular-nums`}
                    >
                      <option value={1.5}>1.5×</option>
                      <option value={2.0}>2.0×</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-1.5">
                  {HOURLY_PRESETS.map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => setInput((prev) => ({ ...prev, hourlyRate: rate }))}
                      className={`warp-btn-press py-1.5 font-mono text-xs font-medium border rounded-[2px] whitespace-nowrap cursor-pointer tabular-nums ${
                        input.hourlyRate === rate
                          ? 'bg-[#C4F82A] border-[#0B0D0E] text-[#0B0D0E] font-semibold'
                          : 'bg-[#FCFCFA] border-[#DCDCD5] text-[#4D5154] hover:border-[#0B0D0E] hover:text-[#0B0D0E]'
                      }`}
                    >
                      ${rate}/hr
                    </button>
                  ))}
                </div>
                <p className="font-mono text-[11px] text-[#54585A] tabular-nums">
                  Annualized Gross: <span className="font-semibold text-[#0B0D0E]">{formatCurrency(estimatedGrossAnnual)}/yr</span> ({input.hoursPerWeek}h reg{(input.overtimeHoursPerWeek ?? 0) > 0 ? ` + ${input.overtimeHoursPerWeek}h OT @ ${input.overtimeMultiplier ?? 1.5}×` : ''})
                </p>
              </div>
            )}

            {/* State, Filing Status, Pay Frequency, Pay Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-4 border-t border-[#ECECE6]">
              <div>
                <label htmlFor="state-select" className="block font-mono text-[11px] text-[#54585A] mb-1">
                  {input.workStateCode && input.workStateCode !== input.stateCode
                    ? 'Residence State (Home)'
                    : 'Work / Tax State'}
                </label>
                <select
                  id="state-select"
                  value={input.stateCode}
                  disabled={lockStateSelection}
                  onChange={(e) => handleStateSelect(e.target.value as StateCode)}
                  className={`${inputClass} disabled:bg-[#F3F3EE] disabled:text-[#54585A]`}
                >
                  {allStates.map((st) => (
                    <option key={st.code} value={st.code}>
                      {st.name} ({st.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="filing-status" className="block font-mono text-[11px] text-[#54585A] mb-1">
                  Filing Status
                </label>
                <select
                  id="filing-status"
                  value={input.filingStatus}
                  onChange={(e) =>
                    setInput((prev) => ({ ...prev, filingStatus: e.target.value as FilingStatus }))
                  }
                  className={inputClass}
                >
                  {(Object.keys(FILING_LABELS) as FilingStatus[]).map((fs) => (
                    <option key={fs} value={fs}>
                      {FILING_LABELS[fs]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="pay-frequency" className="block font-mono text-[11px] text-[#54585A] mb-1">
                  Pay Frequency
                </label>
                <select
                  id="pay-frequency"
                  value={input.payFrequency}
                  onChange={(e) => {
                    const nextFreq = e.target.value as PayFrequency;
                    const maxRem = getPeriodsPerYear(nextFreq);
                    setInput((prev) => ({
                      ...prev,
                      payFrequency: nextFreq,
                      ytd:
                        prev.ytd.remainingPayPeriods !== undefined &&
                        prev.ytd.remainingPayPeriods > maxRem
                          ? { ...prev.ytd, remainingPayPeriods: maxRem }
                          : prev.ytd,
                    }));
                  }}
                  className={inputClass}
                >
                  {(Object.keys(FREQUENCY_LABELS) as PayFrequency[]).map((freq) => (
                    <option key={freq} value={freq}>
                      {FREQUENCY_LABELS[freq]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="pay-date" className="block font-mono text-[11px] text-[#54585A] mb-1">
                  Pay Date (Rate Version)
                </label>
                <input
                  id="pay-date"
                  type="date"
                  value={input.payDate}
                  min="2026-01-01"
                  max="2027-12-31"
                  onChange={(e) => handlePayDateChange(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            {/* Local Jurisdiction Selector */}
            {localOptions.length > 1 && (
              <div className="pt-1">
                <label htmlFor="local-select" className="block font-mono text-[11px] text-[#54585A] mb-1">
                  City / County Local Tax Jurisdiction
                </label>
                <select
                  id="local-select"
                  value={input.localId ?? localOptions[0].id}
                  onChange={(e) => handleLocalSelect(e.target.value)}
                  className={inputClass}
                >
                  {localOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {input.stateCode === 'PA' && (
                  <p className="mt-1.5 text-[11px] text-[#54585A] leading-relaxed">
                    Confirm your local payroll taxes before relying on a Pennsylvania estimate.
                  </p>
                )}
              </div>
            )}

            {/* Pre-Tax Section 125 & 401(k) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-4 border-t border-[#ECECE6]">
              <div>
                <div className="flex items-center justify-between gap-1 mb-1">
                  <label htmlFor="sec125-annual" className="font-mono text-[11px] text-[#54585A]">
                    Sec. 125 Benefits
                  </label>
                  <div className="inline-flex border border-[#D4D4CC] rounded-[2px] overflow-hidden font-mono text-[10px]">
                    <button
                      type="button"
                      onClick={() => setSec125Unit('annual')}
                      aria-pressed={sec125Unit === 'annual'}
                      className={`px-1.5 py-0.5 cursor-pointer ${
                        sec125Unit === 'annual'
                          ? 'bg-[#0B0D0E] text-[#C4F82A] font-semibold'
                          : 'bg-[#F7F7F3] text-[#54585A] hover:text-[#0B0D0E]'
                      }`}
                    >
                      $/yr
                    </button>
                    <button
                      type="button"
                      onClick={() => setSec125Unit('period')}
                      aria-pressed={sec125Unit === 'period'}
                      className={`px-1.5 py-0.5 border-l border-[#D4D4CC] cursor-pointer ${
                        sec125Unit === 'period'
                          ? 'bg-[#0B0D0E] text-[#C4F82A] font-semibold'
                          : 'bg-[#F7F7F3] text-[#54585A] hover:text-[#0B0D0E]'
                      }`}
                    >
                      $/chk
                    </button>
                  </div>
                </div>
                <input
                  id="sec125-annual"
                  type="number"
                  min={0}
                  step={sec125Unit === 'annual' ? 200 : 10}
                  value={
                    sec125Unit === 'annual'
                      ? input.section125Annual
                      : round2(input.section125Annual / Math.max(1, displayedResult.periodsPerYear))
                  }
                  onChange={(e) => {
                    const raw = parseNonNegative(e.target.value);
                    const annualVal =
                      sec125Unit === 'period'
                        ? round2(raw * Math.max(1, displayedResult.periodsPerYear))
                        : raw;
                    setInput((prev) => ({
                      ...prev,
                      section125Annual: annualVal,
                    }));
                  }}
                  className={`${inputClass} font-mono tabular-nums`}
                />
                <p className="mt-1 text-[11px] text-[#6B7073] tabular-nums">
                  {sec125Unit === 'period'
                    ? `= ${formatCurrencyWhole(input.section125Annual)}/yr · Saves 7.65% FICA`
                    : 'Health/Dental/FSA · Saves 7.65% FICA'}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between gap-1 mb-1">
                  <label htmlFor="ret-401k" className="font-mono text-[11px] text-[#54585A]">
                    401(k) / 403(b)
                  </label>
                  <div className="flex items-center gap-1">
                    <div className="inline-flex border border-[#D4D4CC] rounded-[2px] overflow-hidden font-mono text-[10px]">
                      <button
                        type="button"
                        onClick={() => {
                          if (k401Mode === 'percent' && workbenchMode === 'reverse' && reverseResult) {
                            setInput((prev) => ({
                              ...prev,
                              retirement401k403b: {
                                ...prev.retirement401k403b,
                                annualContribution: Math.round(
                                  reverseResult.verifiedResult.preTax401kAnnual +
                                    (reverseResult.verifiedResult.mandatoryRothCatchupAnnual ?? 0)
                                ),
                              },
                            }));
                          }
                          setK401Mode('dollar');
                        }}
                        aria-pressed={k401Mode === 'dollar'}
                        className={`px-1.5 py-0.5 cursor-pointer ${
                          k401Mode === 'dollar'
                            ? 'bg-[#0B0D0E] text-[#C4F82A] font-semibold'
                            : 'bg-[#F7F7F3] text-[#54585A] hover:text-[#0B0D0E]'
                        }`}
                      >
                        $
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const basisGross =
                            workbenchMode === 'reverse' && reverseResult
                              ? reverseResult.requiredGrossAnnual
                              : estimatedGrossAnnual;
                          const pct =
                            basisGross > 0
                              ? Math.min(
                                  100,
                                  round2(
                                    (input.retirement401k403b.annualContribution / basisGross) *
                                      100
                                  )
                                )
                              : 0;
                          setK401Percent(pct);
                          setK401Mode('percent');
                        }}
                        aria-pressed={k401Mode === 'percent'}
                        className={`px-1.5 py-0.5 border-l border-[#D4D4CC] cursor-pointer ${
                          k401Mode === 'percent'
                            ? 'bg-[#0B0D0E] text-[#C4F82A] font-semibold'
                            : 'bg-[#F7F7F3] text-[#54585A] hover:text-[#0B0D0E]'
                        }`}
                      >
                        %
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setK401Mode('dollar');
                        setInput((prev) => ({
                          ...prev,
                          retirement401k403b: {
                            ...prev.retirement401k403b,
                            annualContribution: active401kLimit,
                          },
                        }));
                      }}
                      title={`Set 401(k) to ${taxYear} IRS max ($${active401kLimit.toLocaleString()})`}
                      className="px-1.5 py-0.5 font-mono text-[10px] font-semibold border border-[#0B0D0E] rounded-[2px] bg-[#C4F82A]/50 hover:bg-[#C4F82A] text-[#0B0D0E] cursor-pointer"
                    >
                      Max
                    </button>
                  </div>
                </div>
                <input
                  id="ret-401k"
                  type="number"
                  min={0}
                  max={k401Mode === 'percent' ? 100 : undefined}
                  step={k401Mode === 'percent' ? 1 : 500}
                  value={
                    k401Mode === 'percent'
                      ? k401Percent
                      : input.retirement401k403b.annualContribution
                  }
                  onChange={(e) => {
                    const raw = parseNonNegative(e.target.value);
                    if (k401Mode === 'percent') {
                      const clamped = Math.min(100, raw);
                      setK401Percent(clamped);
                      setInput((prev) => ({
                        ...prev,
                        retirement401k403b: {
                          ...prev.retirement401k403b,
                          annualContribution: Math.round(estimatedGrossAnnual * (clamped / 100)),
                        },
                      }));
                    } else {
                      setInput((prev) => ({
                        ...prev,
                        retirement401k403b: {
                          ...prev.retirement401k403b,
                          annualContribution: raw,
                        },
                      }));
                    }
                  }}
                  className={`${inputClass} font-mono tabular-nums`}
                />
                <p className="mt-1 text-[11px] text-[#6B7073] tabular-nums">
                  {k401Mode === 'percent'
                    ? `= ${formatCurrencyWhole(
                        workbenchMode === 'reverse' && reverseResult
                          ? round2(
                              reverseResult.verifiedResult.preTax401kAnnual +
                                (reverseResult.verifiedResult.mandatoryRothCatchupAnnual ?? 0)
                            )
                          : input.retirement401k403b.annualContribution
                      )}/yr · Cap $${active401kLimit.toLocaleString()}`
                    : `IRS max $${active401kLimit.toLocaleString()} · FICA applies`}
                </p>
              </div>
            </div>

            {/* Dedicated Pre-Tax HSA (Payroll) with CA/NJ State Add-Back Enforcement */}
            <div className="pt-3 border-t border-[#ECECE6]">
              <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                <label htmlFor="hsa-annual" className="font-mono text-[11px] text-[#54585A]">
                  HSA Contribution (Pre-Tax Payroll · $/yr)
                </label>
                <div className="flex items-center gap-1">
                  <div className="inline-flex border border-[#D4D4CC] rounded-[2px] overflow-hidden font-mono text-[10px]">
                    <button
                      type="button"
                      onClick={() => setInput((prev) => ({ ...prev, hsaCoverage: 'self' }))}
                      aria-pressed={(input.hsaCoverage ?? 'self') === 'self'}
                      className={`px-1.5 py-0.5 cursor-pointer ${
                        (input.hsaCoverage ?? 'self') === 'self'
                          ? 'bg-[#0B0D0E] text-[#C4F82A] font-semibold'
                          : 'bg-[#F7F7F3] text-[#54585A] hover:text-[#0B0D0E]'
                      }`}
                    >
                      Self
                    </button>
                    <button
                      type="button"
                      onClick={() => setInput((prev) => ({ ...prev, hsaCoverage: 'family' }))}
                      aria-pressed={input.hsaCoverage === 'family'}
                      className={`px-1.5 py-0.5 border-l border-[#D4D4CC] cursor-pointer ${
                        input.hsaCoverage === 'family'
                          ? 'bg-[#0B0D0E] text-[#C4F82A] font-semibold'
                          : 'bg-[#F7F7F3] text-[#54585A] hover:text-[#0B0D0E]'
                      }`}
                    >
                      Family
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setInput((prev) => ({
                        ...prev,
                        hsaAnnual: activeHsaLimit,
                      }))
                    }
                    title={`Set HSA to ${taxYear} IRS max ($${activeHsaLimit.toLocaleString()})`}
                    className="px-1.5 py-0.5 font-mono text-[10px] font-semibold border border-[#0B0D0E] rounded-[2px] bg-[#C4F82A]/50 hover:bg-[#C4F82A] text-[#0B0D0E] cursor-pointer"
                  >
                    Max
                  </button>
                </div>
              </div>
              <input
                id="hsa-annual"
                type="number"
                min={0}
                step={250}
                value={input.hsaAnnual ?? 0}
                onChange={(e) =>
                  setInput((prev) => ({
                    ...prev,
                    hsaAnnual: parseNonNegative(e.target.value),
                  }))
                }
                className={`${inputClass} font-mono tabular-nums`}
              />
              <p className="mt-1 text-[11px] text-[#6B7073] tabular-nums leading-relaxed">
                {hsaAddsBackForState
                  ? `${taxYear} cap $${activeHsaLimit.toLocaleString()} · Exempt from Federal & 7.65% FICA · CA/NJ add-back enforced (taxable for state income tax)`
                  : `${taxYear} cap $${activeHsaLimit.toLocaleString()} (${(input.hsaCoverage ?? 'self') === 'family' ? 'Family' : 'Self-Only'}) · Exempt from Federal, FICA & ${currentState.code} state tax`}
              </p>
            </div>

            {/* Expandable W-4, 457(b) & YTD Caps */}
            <div className="pt-3 border-t border-[#ECECE6]">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                aria-expanded={showAdvanced}
                className="w-full flex items-center justify-between py-1 font-mono text-xs font-semibold text-[#0B0D0E] hover:text-[#3F5900] transition-colors cursor-pointer"
              >
                <span>[ {showAdvanced ? '−' : '+'} ] W-4, Work State (Reciprocity), 457(b), YTD &amp; OBBBA</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    showAdvanced ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <div
                className="warp-accordion-grid"
                data-open={showAdvanced}
                aria-hidden={!showAdvanced}
                inert={!showAdvanced}
              >
                <div className="warp-accordion-inner">
                  <div className="mt-4 space-y-5 pt-4 border-t border-[#ECECE6]">
                  {/* Cross-State Commuter / Reciprocity Work State */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="work-state-select" className="font-mono text-[10px] uppercase tracking-wider text-[#54585A]">
                        Cross-State Commuter / Work State (Optional)
                      </label>
                      {input.workStateCode && input.workStateCode !== input.stateCode && (
                        <button
                          type="button"
                          onClick={() =>
                            setInput((prev) => ({
                              ...prev,
                              workStateCode: undefined,
                              workLocalId: undefined,
                            }))
                          }
                          className="font-mono text-[10px] text-[#0B0D0E] underline underline-offset-2 cursor-pointer"
                        >
                          Same as residence
                        </button>
                      )}
                    </div>
                    <select
                      id="work-state-select"
                      value={input.workStateCode ?? input.stateCode}
                      onChange={(e) => {
                        const nextWork = e.target.value as StateCode;
                        setInput((prev) => ({
                          ...prev,
                          workStateCode: nextWork === prev.stateCode ? undefined : nextWork,
                          workLocalId:
                            nextWork !== prev.stateCode && nextWork === 'PA' && taxYear === 2027
                              ? 'PA_PHILA_NONRES'
                              : undefined,
                        }));
                      }}
                      className={inputClass}
                    >
                      <option value={input.stateCode}>
                        Same as Residence State ({currentState.name})
                      </option>
                      {allStates
                        .filter((st) => st.code !== input.stateCode)
                        .map((st) => (
                          <option key={st.code} value={st.code}>
                            Work in {st.name} ({st.code}) · Live in {currentState.code}
                          </option>
                        ))}
                    </select>
                    {input.workStateCode &&
                      input.workStateCode !== input.stateCode &&
                      workLocalOptions.length > 1 && (
                        <div className="pt-1.5">
                          <label
                            htmlFor="work-local-select"
                            className="block font-mono text-[10px] uppercase tracking-wider text-[#54585A] mb-1"
                          >
                            Work-City Local Tax ({input.workStateCode})
                          </label>
                          <select
                            id="work-local-select"
                            value={input.workLocalId ?? workLocalOptions[0].id}
                            onChange={(e) => {
                              const nextId = e.target.value;
                              const isNone = workLocalOptions.find((o) => o.id === nextId)?.type === 'none';
                              setInput((prev) => ({
                                ...prev,
                                workLocalId: isNone ? undefined : nextId,
                              }));
                            }}
                            className={inputClass}
                          >
                            {workLocalOptions.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <p className="mt-1 text-[11px] text-[#6B7073] leading-relaxed">
                            Interstate state-tax reciprocity does not exempt workplace municipal wage taxes (e.g., Philadelphia Non-Resident, Columbus, Detroit Non-Resident).
                          </p>
                        </div>
                      )}
                    <p className="text-[11px] text-[#6B7073] leading-relaxed">
                      Applies official US interstate reciprocity forms (e.g., MD/VA, PA/NJ, DC D-4A) or dual-state resident tax credit math + work-state PFML/TDI situs.
                    </p>
                  </div>

                  {/* Retirement Pools & Post-Tax */}
                  <div className="space-y-3 pt-3 border-t border-[#ECECE6]">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#54585A]">
                      Retirement Pools &amp; After-Tax
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="ret-457b" className="block font-mono text-[11px] text-[#54585A] mb-1">
                          457(b) Independent Pool ($)
                        </label>
                        <input
                          id="ret-457b"
                          type="number"
                          min={0}
                          step={500}
                          value={input.retirement457b.annualContribution}
                          onChange={(e) =>
                            setInput((prev) => ({
                              ...prev,
                              retirement457b: {
                                ...prev.retirement457b,
                                annualContribution: parseNonNegative(e.target.value),
                              },
                            }))
                          }
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label htmlFor="age-bracket" className="block font-mono text-[11px] text-[#54585A] mb-1">
                          Catch-Up Tier ({taxYear === 2027 ? 'Notice 2026-66' : 'Notice 2025-67'})
                        </label>
                        <select
                          id="age-bracket"
                          value={input.retirement401k403b.ageBracket ?? 'under50'}
                          onChange={(e) => {
                            const ageBracket = e.target.value as PaycheckInput['retirement401k403b']['ageBracket'];
                            setInput((prev) => ({
                              ...prev,
                              retirement401k403b: {
                                ...prev.retirement401k403b,
                                ageBracket,
                                ...(ageBracket === 'under50' ? { mandatoryRothCatchup: false } : {}),
                              },
                              retirement457b: { ...prev.retirement457b, ageBracket },
                            }));
                          }}
                          className={inputClass}
                        >
                          <option value="under50">
                            Under 50 (${fedRules.retirementLimits.limit401k403b.toLocaleString()})
                          </option>
                          <option value="age50to59">
                            Age 50–59 (+${fedRules.retirementLimits.catchup50Plus.toLocaleString()})
                          </option>
                          <option value="age60to63">
                            Age 60–63 (+${fedRules.retirementLimits.superCatchup60To63.toLocaleString()})
                          </option>
                          <option value="age64plus">
                            Age 64+ (+${fedRules.retirementLimits.catchup50Plus.toLocaleString()})
                          </option>
                        </select>
                      </div>
                    </div>
                    {(input.retirement401k403b.ageBracket === 'age50to59' ||
                      input.retirement401k403b.ageBracket === 'age60to63' ||
                      input.retirement401k403b.ageBracket === 'age64plus') && (
                      <label
                        htmlFor="mandatory-roth-catchup"
                        className="flex items-start gap-2.5 p-2.5 rounded-[3px] border border-[#D4D4CC] bg-[#F7F7F3] text-xs text-[#25282A] cursor-pointer"
                      >
                        <input
                          id="mandatory-roth-catchup"
                          type="checkbox"
                          checked={Boolean(input.retirement401k403b.mandatoryRothCatchup)}
                          onChange={(e) =>
                            setInput((prev) => ({
                              ...prev,
                              retirement401k403b: {
                                ...prev.retirement401k403b,
                                mandatoryRothCatchup: e.target.checked,
                              },
                            }))
                          }
                          className="mt-0.5 w-4 h-4 accent-[#0B0D0E] shrink-0"
                        />
                        <span className="leading-relaxed">
                          <span className="font-semibold text-[#0B0D0E]">
                            SECURE 2.0 Mandatory Roth Catch-Up:
                          </span>{' '}
                          Prior-year FICA wages exceeded $
                          {fedRules.retirementLimits.mandatoryRothCatchupPriorFicaThreshold.toLocaleString()}{' '}
                          — route catch-up above $
                          {fedRules.retirementLimits.limit401k403b.toLocaleString()} into Roth (after-tax) withholding.
                        </span>
                      </label>
                    )}
                    <div>
                      <label htmlFor="post-tax-annual" className="block font-mono text-[11px] text-[#54585A] mb-1">
                        Post-Tax Deductions ($/yr · Roth 401(k), Union Dues, Life Ins.)
                      </label>
                      <input
                        id="post-tax-annual"
                        type="number"
                        min={0}
                        step={250}
                        value={input.postTaxDeductionsAnnual}
                        onChange={(e) =>
                          setInput((prev) => ({
                            ...prev,
                            postTaxDeductionsAnnual: parseNonNegative(e.target.value),
                          }))
                        }
                        className={`${inputClass} font-mono tabular-nums`}
                      />
                    </div>
                  </div>

                  {/* Form W-4 Steps 2–4 */}
                  <div className="space-y-2.5 pt-3 border-t border-[#ECECE6]">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#54585A]">
                      Form W-4 Withholding Elections
                    </p>
                    <label className="flex items-center gap-2 text-xs text-[#25282A] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={input.w4.step2MultipleJobs}
                        onChange={(e) =>
                          setInput((prev) => ({
                            ...prev,
                            w4: { ...prev.w4, step2MultipleJobs: e.target.checked },
                          }))
                        }
                        className="w-4 h-4 accent-[#0B0D0E]"
                      />
                      <span>W-4 Step 2(c): Multiple Jobs / Working Spouse</span>
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="w4-step3" className="block font-mono text-[11px] text-[#54585A] mb-1">
                          Step 3 Dependents ($)
                        </label>
                        <input
                          id="w4-step3"
                          type="number"
                          min={0}
                          step={500}
                          value={input.w4.step3DependentsCredit}
                          onChange={(e) =>
                            setInput((prev) => ({
                              ...prev,
                              w4: { ...prev.w4, step3DependentsCredit: parseNonNegative(e.target.value) },
                            }))
                          }
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label htmlFor="w4-step4c" className="block font-mono text-[11px] text-[#54585A] mb-1">
                          Step 4(c) Extra / Period ($)
                        </label>
                        <input
                          id="w4-step4c"
                          type="number"
                          min={0}
                          step={10}
                          value={input.w4.step4cExtraWithholdingPerPeriod}
                          onChange={(e) =>
                            setInput((prev) => ({
                              ...prev,
                              w4: {
                                ...prev.w4,
                                step4cExtraWithholdingPerPeriod: parseNonNegative(e.target.value),
                              },
                            }))
                          }
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label htmlFor="w4-step4a" className="block font-mono text-[11px] text-[#54585A] mb-1">
                          Step 4(a) Other Income ($)
                        </label>
                        <input
                          id="w4-step4a"
                          type="number"
                          min={0}
                          step={500}
                          value={input.w4.step4aOtherIncome}
                          onChange={(e) =>
                            setInput((prev) => ({
                              ...prev,
                              w4: { ...prev.w4, step4aOtherIncome: parseNonNegative(e.target.value) },
                            }))
                          }
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label htmlFor="w4-step4b" className="block font-mono text-[11px] text-[#54585A] mb-1">
                          Step 4(b) Deductions ($)
                        </label>
                        <input
                          id="w4-step4b"
                          type="number"
                          min={0}
                          step={500}
                          value={input.w4.step4bDeductions}
                          onChange={(e) =>
                            setInput((prev) => ({
                              ...prev,
                              w4: { ...prev.w4, step4bDeductions: parseNonNegative(e.target.value) },
                            }))
                          }
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Current-Employer YTD Caps & Multi-Employer Year-End Reconciliation */}
                  <div className="space-y-3 pt-3 border-t border-[#ECECE6]">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#54585A]">
                      YTD Employer Caps &amp; Year-End Reconciliation
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="ytd-ss" className="block font-mono text-[11px] text-[#54585A] mb-1">
                          YTD Employer SS Wages ($)
                        </label>
                        <input
                          id="ytd-ss"
                          type="number"
                          min={0}
                          step={5000}
                          value={input.ytd.ytdEmployerSsTaxableWages}
                          onChange={(e) =>
                            setInput((prev) => ({
                              ...prev,
                              ytd: {
                                ...prev.ytd,
                                ytdEmployerSsTaxableWages: parseNonNegative(e.target.value),
                              },
                            }))
                          }
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label htmlFor="ytd-med" className="block font-mono text-[11px] text-[#54585A] mb-1">
                          YTD Employer Med Wages ($)
                        </label>
                        <input
                          id="ytd-med"
                          type="number"
                          min={0}
                          step={5000}
                          value={input.ytd.ytdEmployerMedicareTaxableWages}
                          onChange={(e) =>
                            setInput((prev) => ({
                              ...prev,
                              ytd: {
                                ...prev.ytd,
                                ytdEmployerMedicareTaxableWages: parseNonNegative(e.target.value),
                              },
                            }))
                          }
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label htmlFor="ytd-all-gross" className="block font-mono text-[11px] text-[#54585A] mb-1">
                          All-Employers YTD Gross ($)
                        </label>
                        <input
                          id="ytd-all-gross"
                          type="number"
                          min={0}
                          step={5000}
                          value={input.ytd.ytdAllEmployersGrossTaxableIncome}
                          onChange={(e) =>
                            setInput((prev) => ({
                              ...prev,
                              ytd: {
                                ...prev.ytd,
                                ytdAllEmployersGrossTaxableIncome: parseNonNegative(e.target.value),
                              },
                            }))
                          }
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label htmlFor="ytd-rem-periods" className="block font-mono text-[11px] text-[#54585A] mb-1">
                          Remaining Pay Periods
                        </label>
                        <input
                          id="ytd-rem-periods"
                          type="number"
                          min={0}
                          max={displayedResult.periodsPerYear}
                          step={1}
                          value={input.ytd.remainingPayPeriods ?? 0}
                          onChange={(e) => {
                            const maxRem = displayedResult.periodsPerYear;
                            const clamped = Math.min(
                              maxRem,
                              Math.round(parseNonNegative(e.target.value))
                            );
                            setInput((prev) => ({
                              ...prev,
                              ytd: {
                                ...prev.ytd,
                                remainingPayPeriods: clamped,
                              },
                            }));
                          }}
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label htmlFor="ytd-ss-wh" className="block font-mono text-[11px] text-[#54585A] mb-1">
                          YTD Employer SS Withheld ($)
                        </label>
                        <input
                          id="ytd-ss-wh"
                          type="number"
                          min={0}
                          step={250}
                          value={input.ytd.ytdEmployerSsWithheld}
                          onChange={(e) =>
                            setInput((prev) => ({
                              ...prev,
                              ytd: {
                                ...prev.ytd,
                                ytdEmployerSsWithheld: parseNonNegative(e.target.value),
                              },
                            }))
                          }
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label htmlFor="ytd-med-wh" className="block font-mono text-[11px] text-[#54585A] mb-1">
                          YTD Employer Med Withheld ($)
                        </label>
                        <input
                          id="ytd-med-wh"
                          type="number"
                          min={0}
                          step={100}
                          value={input.ytd.ytdEmployerMedicareWithheld}
                          onChange={(e) =>
                            setInput((prev) => ({
                              ...prev,
                              ytd: {
                                ...prev.ytd,
                                ytdEmployerMedicareWithheld: parseNonNegative(e.target.value),
                              },
                            }))
                          }
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label htmlFor="ytd-fed-wh" className="block font-mono text-[11px] text-[#54585A] mb-1">
                          YTD Fed Tax Withheld ($)
                        </label>
                        <input
                          id="ytd-fed-wh"
                          type="number"
                          min={0}
                          step={500}
                          value={input.ytd.ytdFedWithheld}
                          onChange={(e) =>
                            setInput((prev) => ({
                              ...prev,
                              ytd: { ...prev.ytd, ytdFedWithheld: parseNonNegative(e.target.value) },
                            }))
                          }
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label htmlFor="ytd-state-wh" className="block font-mono text-[11px] text-[#54585A] mb-1">
                          YTD State Tax Withheld ($)
                        </label>
                        <input
                          id="ytd-state-wh"
                          type="number"
                          min={0}
                          step={250}
                          value={input.ytd.ytdStateWithheld}
                          onChange={(e) =>
                            setInput((prev) => ({
                              ...prev,
                              ytd: { ...prev.ytd, ytdStateWithheld: parseNonNegative(e.target.value) },
                            }))
                          }
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* OBBBA Schedule 1-A Annual Deductions */}
                  <div className="space-y-3 pt-3 border-t border-[#ECECE6]">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#54585A]">
                      OBBBA Schedule 1-A Deductions (Annual Engine)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="obbba-ot-ded" className="block font-mono text-[11px] text-[#54585A] mb-1">
                          Qualified OT 0.5× ($/yr)
                        </label>
                        <input
                          id="obbba-ot-ded"
                          type="number"
                          min={0}
                          max={input.filingStatus === 'mfj' ? 25000 : 12500}
                          step={500}
                          value={input.obbbaOvertimeDeduction ?? 0}
                          onChange={(e) =>
                            setInput((prev) => ({
                              ...prev,
                              obbbaOvertimeDeduction: parseNonNegative(e.target.value),
                            }))
                          }
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                      <div>
                        <label htmlFor="obbba-tip-ded" className="block font-mono text-[11px] text-[#54585A] mb-1">
                          Qualified Tips ($/yr)
                        </label>
                        <input
                          id="obbba-tip-ded"
                          type="number"
                          min={0}
                          max={25000}
                          step={500}
                          value={input.obbbaTipDeduction ?? 0}
                          onChange={(e) =>
                            setInput((prev) => ({
                              ...prev,
                              obbbaTipDeduction: parseNonNegative(e.target.value),
                            }))
                          }
                          className={`${inputClass} font-mono tabular-nums`}
                        />
                      </div>
                    </div>
                    <p className="text-[11px] text-[#6B7073] leading-relaxed">
                      Reduces Annual Return federal taxable income (and conforming states only); FICA Social Security &amp; Medicare remain unchanged.
                      {input.filingStatus === 'mfs' && (
                        <span className="block mt-1 font-medium text-[#B45309]">
                          Married Filing Separately (MFS) is statutorily ineligible for OBBBA Schedule 1-A deductions ($0 applied).
                        </span>
                      )}
                      {input.filingStatus !== 'mfs' &&
                        displayedResult.engine === 'withholding' &&
                        (input.obbbaOvertimeDeduction ?? 0) + (input.obbbaTipDeduction ?? 0) > 0 && (
                          <span className="block mt-1 font-medium text-[#0B0D0E]">
                            Switch to Annual Tax above to view OBBBA savings in the main readout (already reflected in Dual-Engine Audit below).
                          </span>
                        )}
                    </p>
                  </div>
                </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT 7 COLS: High-Contrast Obsidian Readout + Mode Panels + Fig. 02 Live Bracket Chart */}
        <div className="lg:col-span-7 flex flex-col gap-6 lg:sticky lg:top-20 lg:self-start">
          {isScopeBlocked ? (
            <RuleUnavailablePanel
              access={activeBlockedAccess}
              scopeLabel={`${currentState.code} · ${taxYear} · ${input.payDate}`}
              onSwitchTo2026={taxYear === 2027 ? () => handleTaxYearSwitch(2026) : undefined}
            />
          ) : (
            <>
          {/* High-Contrast Obsidian Readout Band */}
          <div className="bg-[#0B0D0E] text-[#FCFCFA] rounded-[4px] border border-[#0B0D0E] overflow-hidden shadow-[0_18px_40px_-24px_rgba(11,13,14,0.65)]">
            <div className="h-[2px] w-full accent-top-rule" aria-hidden="true" />
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="space-y-1">
                  <p className="font-mono text-[11px] text-[#A2A8AC]">
                    NET PAY · {FREQUENCY_LABELS[input.payFrequency].split(' ')[0].toUpperCase()}
                  </p>
                  <p className="font-mono text-3xl sm:text-[34px] font-semibold text-[#C4F82A] tabular-nums leading-none">
                    <AnimatedNumber
                      data-testid="net-pay-period"
                      value={displayedResult.netPayPeriod}
                      format={formatCurrency}
                      duration={190}
                    />
                  </p>
                  <p className="font-mono text-[11px] text-[#8E9599] tabular-nums">
                    {takeHomePct.toFixed(1)}% retained of gross
                  </p>
                </div>

                <div className="space-y-1 sm:border-l sm:border-white/15 sm:pl-6">
                  <p className="font-mono text-[11px] text-[#A2A8AC]">ANNUAL TAKE-HOME</p>
                  <p className="font-mono text-2xl sm:text-[26px] font-semibold text-white tabular-nums leading-tight">
                    <AnimatedNumber
                      data-testid="net-pay-annual"
                      value={displayedResult.netPayAnnual}
                      format={formatCurrencyWhole}
                      duration={190}
                    />
                  </p>
                  <p className="font-mono text-[11px] text-[#8E9599] tabular-nums">
                    Tax burden{' '}
                    <AnimatedNumber
                      value={totalTaxesAnnual}
                      format={formatCurrencyWhole}
                      duration={190}
                    />
                    /yr
                  </p>
                </div>

                <div className="space-y-1 sm:border-l sm:border-white/15 sm:pl-6">
                  <p className="font-mono text-[11px] text-[#A2A8AC]">EFFECTIVE / MARGINAL</p>
                  <p className="font-mono text-2xl sm:text-[26px] font-semibold text-white tabular-nums leading-tight">
                    <AnimatedNumber
                      value={displayedResult.effectiveTaxRate}
                      format={formatPercent}
                      duration={190}
                    />{' '}
                    <span className="text-sm text-[#C4F82A]">
                      / {Math.round(displayedResult.marginalFederalRate * 100)}%
                    </span>
                  </p>
                  <p className="font-mono text-[11px] text-[#8E9599] tabular-nums">
                    {displayedResult.crossStateSummary
                      ? `${displayedResult.crossStateSummary.workStateCode}→${displayedResult.crossStateSummary.residenceStateCode}`
                      : currentState.code}{' '}
                    · {displayedResult.engine === 'withholding' ? 'Pub 15-T' : 'Annual'}
                  </p>
                </div>
              </div>

              {/* Interactive 3-Part Live Gross Allocation Bar */}
              <div
                className="pt-4 border-t border-white/10 space-y-2.5"
                onMouseLeave={() => setHoveredAllocation(null)}
              >
                <div
                  className="h-2.5 w-full bg-[#1C2022] rounded-[2px] overflow-hidden flex gap-[2px]"
                  role="img"
                  aria-label={`Gross allocation: ${takeHomePct.toFixed(1)}% take-home, ${incomeTaxPct.toFixed(1)}% income and state tax, ${ficaAndDedPct.toFixed(1)}% FICA and deductions`}
                >
                  <div
                    onMouseEnter={() => setHoveredAllocation('takeHome')}
                    style={{ width: `${takeHomePct}%` }}
                    className={`h-full bg-[#C4F82A] transition-[width,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer ${
                      hoveredAllocation && hoveredAllocation !== 'takeHome' ? 'opacity-35' : 'opacity-100'
                    }`}
                  />
                  <div
                    onMouseEnter={() => setHoveredAllocation('incomeTax')}
                    style={{ width: `${incomeTaxPct}%` }}
                    className={`h-full bg-[#9BA1A6] transition-[width,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer ${
                      hoveredAllocation && hoveredAllocation !== 'incomeTax' ? 'opacity-35' : 'opacity-100'
                    }`}
                  />
                  <div
                    onMouseEnter={() => setHoveredAllocation('ficaAndDed')}
                    style={{ width: `${ficaAndDedPct}%` }}
                    className={`h-full bg-[#4A5156] transition-[width,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer ${
                      hoveredAllocation && hoveredAllocation !== 'ficaAndDed' ? 'opacity-35' : 'opacity-100'
                    }`}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 font-mono text-[10px] tabular-nums">
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredAllocation('takeHome')}
                    onFocus={() => setHoveredAllocation('takeHome')}
                    onBlur={() => setHoveredAllocation(null)}
                    className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      hoveredAllocation === 'takeHome' ? 'text-[#C4F82A]' : 'text-[#9BA1A6] hover:text-white'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-[1px] bg-[#C4F82A]" aria-hidden="true" />
                    Take-Home {takeHomePct.toFixed(1)}%
                    {hoveredAllocation === 'takeHome' && (
                      <span className="text-white">· {formatCurrencyWhole(displayedResult.netPayAnnual)}/yr</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredAllocation('incomeTax')}
                    onFocus={() => setHoveredAllocation('incomeTax')}
                    onBlur={() => setHoveredAllocation(null)}
                    className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      hoveredAllocation === 'incomeTax' ? 'text-white' : 'text-[#9BA1A6] hover:text-white'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-[1px] bg-[#9BA1A6]" aria-hidden="true" />
                    Fed &amp; State {incomeTaxPct.toFixed(1)}%
                    {hoveredAllocation === 'incomeTax' && (
                      <span className="text-[#C4F82A]">· {formatCurrencyWhole(incomeTaxAnnual)}/yr</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredAllocation('ficaAndDed')}
                    onFocus={() => setHoveredAllocation('ficaAndDed')}
                    onBlur={() => setHoveredAllocation(null)}
                    className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      hoveredAllocation === 'ficaAndDed' ? 'text-white' : 'text-[#9BA1A6] hover:text-white'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-[1px] bg-[#4A5156]" aria-hidden="true" />
                    FICA &amp; Benefits {ficaAndDedPct.toFixed(1)}%
                    {hoveredAllocation === 'ficaAndDed' && (
                      <span className="text-[#C4F82A]">· {formatCurrencyWhole(ficaAndDedAnnual)}/yr</span>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Mode Panel: Verify Paycheck Diagnostic */}
          {workbenchMode === 'verify' && verificationResult && (
            <div className="warp-panel-enter bg-white border border-[#0B0D0E] rounded-[4px] overflow-hidden">
              <div className="px-5 py-3 border-b border-[#E5E5DF] bg-[#F7F7F3] flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold text-[#0B0D0E]">
                  [ verify — real pay stub variance diagnostic ]
                </span>
                <span className="font-mono text-[11px] text-[#54585A]">
                  Completeness: {verificationResult.completenessPercent}%
                </span>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label htmlFor="actual-net-pay" className="block font-mono text-[11px] text-[#54585A]">
                        Actual Net Pay on Your Stub (Per Period)
                      </label>
                      {hasEditedActualNet && (
                        <button
                          type="button"
                          onClick={() => {
                            setHasEditedActualNet(false);
                            setActualNetInput('');
                          }}
                          className="font-mono text-[10px] text-[#54585A] hover:text-[#0B0D0E] underline underline-offset-2 cursor-pointer"
                        >
                          Match expected
                        </button>
                      )}
                    </div>
                    <input
                      id="actual-net-pay"
                      type="number"
                      min={0}
                      step={0.01}
                      value={effectiveActualNetInput}
                      onChange={(e) => {
                        setHasEditedActualNet(true);
                        setActualNetInput(e.target.value);
                      }}
                      className={`${inputClass} font-mono text-base font-semibold tabular-nums`}
                    />
                  </div>
                  <div className="bg-[#F7F7F3] border border-[#DCDCD5] rounded-[3px] px-4 py-2.5 flex flex-col justify-center">
                    <span className="font-mono text-[11px] text-[#54585A]">EXPECTED NET (PUB 15-T)</span>
                    <span className="font-mono text-xl font-semibold text-[#0B0D0E] tabular-nums">
                      {formatCurrency(verificationResult.expectedNetPayPeriod)}
                    </span>
                  </div>
                </div>

                {/* Optional Line-Item Stub Reconciliation (Per Period) */}
                <div className="pt-3 border-t border-[#ECECE6] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#54585A]">
                      Optional Line-Item Stub Reconciliation (Per Period)
                    </span>
                    {(actualFedInput.trim() !== '' ||
                      actualStateLocalInput.trim() !== '' ||
                      actualFicaInput.trim() !== '') && (
                      <button
                        type="button"
                        onClick={() => {
                          setActualFedInput('');
                          setActualStateLocalInput('');
                          setActualFicaInput('');
                        }}
                        className="font-mono text-[10px] text-[#54585A] hover:text-[#0B0D0E] underline underline-offset-2 cursor-pointer"
                      >
                        Clear lines
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label htmlFor="actual-fed-tax" className="block font-mono text-[10px] text-[#54585A] mb-1">
                        Actual Fed Tax (Est. {formatCurrency(verifyExpectedResult.federalIncomeTaxPeriod)})
                      </label>
                      <input
                        id="actual-fed-tax"
                        type="number"
                        min={0}
                        step={0.01}
                        placeholder={verifyExpectedResult.federalIncomeTaxPeriod.toFixed(2)}
                        value={actualFedInput}
                        onChange={(e) => setActualFedInput(e.target.value)}
                        className={`${inputClass} font-mono text-xs tabular-nums`}
                      />
                    </div>
                    <div>
                      <label htmlFor="actual-state-local-tax" className="block font-mono text-[10px] text-[#54585A] mb-1">
                        Actual State/Local (Est.{' '}
                        {formatCurrency(
                          round2(
                            verifyExpectedResult.stateIncomeTaxPeriod +
                              verifyExpectedResult.localTaxPeriod +
                              verifyExpectedResult.mandatoryProgramsPeriod
                          )
                        )}
                        )
                      </label>
                      <input
                        id="actual-state-local-tax"
                        type="number"
                        min={0}
                        step={0.01}
                        placeholder={round2(
                          verifyExpectedResult.stateIncomeTaxPeriod +
                            verifyExpectedResult.localTaxPeriod +
                            verifyExpectedResult.mandatoryProgramsPeriod
                        ).toFixed(2)}
                        value={actualStateLocalInput}
                        onChange={(e) => setActualStateLocalInput(e.target.value)}
                        className={`${inputClass} font-mono text-xs tabular-nums`}
                      />
                    </div>
                    <div>
                      <label htmlFor="actual-fica-tax" className="block font-mono text-[10px] text-[#54585A] mb-1">
                        Actual FICA (Est.{' '}
                        {formatCurrency(
                          round2(
                            verifyExpectedResult.socialSecurityPeriod +
                              verifyExpectedResult.medicarePeriod +
                              verifyExpectedResult.additionalMedicarePeriod
                          )
                        )}
                        )
                      </label>
                      <input
                        id="actual-fica-tax"
                        type="number"
                        min={0}
                        step={0.01}
                        placeholder={round2(
                          verifyExpectedResult.socialSecurityPeriod +
                            verifyExpectedResult.medicarePeriod +
                            verifyExpectedResult.additionalMedicarePeriod
                        ).toFixed(2)}
                        value={actualFicaInput}
                        onChange={(e) => setActualFicaInput(e.target.value)}
                        className={`${inputClass} font-mono text-xs tabular-nums`}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#25282A]">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={confirmedW4Details}
                      onChange={(e) => setConfirmedW4Details(e.target.checked)}
                      className="accent-[#0B0D0E]"
                    />
                    <span>Confirmed W-4 Steps 2–4 match HR</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={confirmedPreTaxTypes}
                      onChange={(e) => setConfirmedPreTaxTypes(e.target.checked)}
                      className="accent-[#0B0D0E]"
                    />
                    <span>Confirmed Sec. 125 vs. 401(k) items</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={confirmedYtdWages}
                      onChange={(e) => setConfirmedYtdWages(e.target.checked)}
                      className="accent-[#0B0D0E]"
                    />
                    <span>Entered YTD SS &amp; Medicare wages</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includesBonusOrCommission}
                      onChange={(e) => setIncludesBonusOrCommission(e.target.checked)}
                      className="accent-[#0B0D0E]"
                    />
                    <span>Check includes bonus / commission</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={isMultiStateOrReciprocity}
                      onChange={(e) => setIsMultiStateOrReciprocity(e.target.checked)}
                      className="accent-[#0B0D0E]"
                    />
                    <span>I live in a different state than my work location (reciprocity)</span>
                  </label>
                </div>

                <div className="border border-[#D4D4CC] rounded-[3px] p-4 bg-[#FCFCFA] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {verificationResult.statusLabel === 'Within Rounding Tolerance' ? (
                        <CheckCircle2 className="w-4 h-4 text-[#0B0D0E] shrink-0" />
                      ) : (
                        <Scale className="w-4 h-4 text-[#B45309] shrink-0" />
                      )}
                      <span className="font-blueprint font-semibold text-sm text-[#0B0D0E]">
                        {verificationResult.statusLabel}
                      </span>
                    </div>
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#0B0D0E]">
                      {formatCurrency(verificationResult.deltaAmount, true)} (
                      {verificationResult.deltaPercent >= 0 ? '+' : ''}
                      {verificationResult.deltaPercent.toFixed(2)}%)
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#54585A] pt-1 border-t border-[#ECECE6]">
                    <span>SCOPE: {verificationResult.ruleCoverage}</span>
                    <span>COMPLETENESS: {verificationResult.completenessPercent}%</span>
                  </div>
                  <p className="text-xs text-[#4D5154] leading-relaxed">
                    {verificationResult.summaryStatement}
                  </p>
                  {verificationResult.itemizedVariances.length > 0 && (
                    <div
                      data-testid="itemized-variance-breakdown"
                      className="pt-2 border-t border-[#ECECE6] space-y-1.5"
                    >
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#54585A]">
                        Itemized Stub Reconciliation
                      </p>
                      <div className="grid grid-cols-1 gap-1 font-mono text-[11px] tabular-nums">
                        {verificationResult.itemizedVariances.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-[2px] bg-white border border-[#E5E5DF]"
                          >
                            <span className="font-sans text-xs font-medium text-[#0B0D0E]">
                              {item.label}
                            </span>
                            <span className="text-[#54585A]">
                              Stub {formatCurrency(item.actual)} vs Est {formatCurrency(item.expected)} ·{' '}
                              <span
                                className={
                                  item.status === 'match'
                                    ? 'font-semibold text-[#3F5900]'
                                    : 'font-semibold text-[#B45309]'
                                }
                              >
                                {formatCurrency(item.delta, true)}
                              </span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {verificationResult.missingInputs.length > 0 && (
                    <div className="pt-1.5 border-t border-[#ECECE6] text-[11px] text-[#54585A]">
                      <span className="font-mono font-semibold text-[#0B0D0E]">Unconfirmed inputs: </span>
                      <span>{verificationResult.missingInputs.join(' · ')}</span>
                    </div>
                  )}
                </div>

                {verificationResult.candidateCauses.length > 0 && (
                  <div className="divide-y divide-[#ECECE6] border border-[#D4D4CC] rounded-[3px]">
                    {verificationResult.candidateCauses.map((cause) => (
                      <div key={cause.id} className="p-3.5 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#0B0D0E]">{cause.label}</span>
                          <span className="font-mono text-[11px] text-[#54585A]">
                            {cause.confidence} confidence
                          </span>
                        </div>
                        <p className="text-xs text-[#4D5154] leading-relaxed">{cause.explanation}</p>
                        {cause.estimatedImpactHint && (
                          <p className="text-xs font-mono text-[#0B0D0E]">{cause.estimatedImpactHint}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Mode Panel: Reverse Net-to-Gross Result */}
          {workbenchMode === 'reverse' && reverseResult && (
            <div className="warp-panel-enter bg-[#F7F7F3] border border-[#0B0D0E] rounded-[4px] p-5 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <p className="font-mono text-[11px] text-[#54585A]">REQUIRED ANNUAL GROSS SALARY</p>
                  <p className="font-mono text-3xl font-semibold text-[#0B0D0E] tabular-nums mt-0.5">
                    <AnimatedNumber
                      value={reverseResult.requiredGrossAnnual}
                      format={formatCurrency}
                      duration={190}
                    />
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-[11px] text-[#54585A]">REQUIRED GROSS / PAYCHECK</p>
                  <p className="font-mono text-xl font-semibold text-[#0B0D0E] tabular-nums mt-0.5">
                    <AnimatedNumber
                      value={reverseResult.requiredGrossPeriod}
                      format={formatCurrency}
                      duration={190}
                    />
                  </p>
                </div>
              </div>
              <p className="font-mono text-[11px] text-[#54585A] pt-2 border-t border-[#DCDCD5]">
                Target Net:{' '}
                {targetBasis === 'period'
                  ? `${formatCurrency(targetNetAmount)}/paycheck (${formatCurrency(reverseResult.targetNetAnnual)}/yr)`
                  : `${formatCurrency(reverseResult.targetNetAnnual)}/yr`}{' '}
                · Round-Trip Error: {formatCurrency(reverseResult.roundTripErrorAnnual)}
              </p>
            </div>
          )}

          {/* Fig. 02 — Live Interactive Federal Marginal Bracket Step-Chart */}
          <div className="bg-white border border-[#D4D4CC] rounded-[4px] flex flex-col">
            <div className="px-5 py-3 border-b border-[#E5E5DF] flex items-center justify-between bg-[#F7F7F3]">
              <span className="font-mono text-[11px] font-medium text-[#4D5154]">
                [ fig. 02 — {taxYear} federal marginal brackets ({FILING_LABELS[input.filingStatus].toLowerCase()}) ]
              </span>
              <span className="font-mono text-[11px] font-semibold text-[#0B0D0E]">7 IRS Tiers</span>
            </div>
            <div className="p-5">
              <FederalBracketChart summary={bracketSummary} />
            </div>
          </div>
            </>
          )}
        </div>
      </div>

      {/* Raise / Promotion Impact & Browser-Local Saved Scenarios Strip */}
      {!isScopeBlocked && workbenchMode !== 'reverse' && (
        <RaiseAndScenariosPanel
          input={auditInput}
          engineMode={workbenchMode === 'verify' ? 'withholding' : engineMode}
          k401Percent={k401Mode === 'percent' ? k401Percent : undefined}
          currentNetAnnual={displayedResult.netPayAnnual}
          frequencyShortLabel={FREQUENCY_LABELS[input.payFrequency].split(' ')[0]}
          savedScenarios={savedScenarios}
          onApplyRaise={(raisedInput) => {
            setInput(raisedInput);
          }}
          onSaveScenario={handleSaveScenario}
          onLoadScenario={handleLoadScenario}
          onDeleteScenario={handleDeleteScenario}
        />
      )}

      {/* Bottom Grid: Fig. 03 Period Pay Stub Audit Ledger / Full-Year Schedule (8 cols) | Dual-Engine Audit & Notes (4 cols) */}
      {!isScopeBlocked && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
          <div className="px-5 py-3 border-b border-[#E5E5DF] flex flex-wrap items-center justify-between gap-2.5 bg-[#F7F7F3]">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-[11px] font-medium text-[#4D5154]">
                {ledgerView === 'ledger'
                  ? '[ fig. 03 — period pay stub audit ledger ]'
                  : ledgerView === 'stub'
                    ? '[ fig. 03 — formatted earnings statement ]'
                    : '[ fig. 03 — full-year paycheck calendar ]'}
              </span>
              <SlidingSwitch<'ledger' | 'stub' | 'schedule'>
                ariaLabel="Ledger, Pay Stub, or Full-Year Schedule View"
                controlRole="tablist"
                tone="obsidian"
                size="xs"
                className="w-full sm:w-auto sm:min-w-[304px]"
                value={ledgerView}
                onChange={setLedgerView}
                options={[
                  { value: 'ledger', label: 'Ledger' },
                  { value: 'stub', label: 'Pay Stub' },
                  { value: 'schedule', label: `Full Year (${FREQUENCY_LABELS[input.payFrequency].match(/\d+/)?.[0] ?? '26'})` },
                ]}
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 print:hidden">
              <button
                type="button"
                onClick={handleCopyShareLink}
                aria-label="Copy shareable scenario link"
                className="warp-btn-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-white hover:border-[#0B0D0E] font-mono text-[11px] font-medium text-[#0B0D0E] cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3 h-3 text-[#3F5900]" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-3 h-3 text-[#54585A]" />
                    <span>Share</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => void handleCopySummary()}
                disabled={isScopeBlocked}
                aria-label="Copy pay stub breakdown summary"
                className="warp-btn-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-white hover:border-[#0B0D0E] font-mono text-[11px] font-medium text-[#0B0D0E] cursor-pointer disabled:opacity-50"
              >
                {copiedSummary ? (
                  <>
                    <Check className="w-3 h-3 text-[#3F5900]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-[#54585A]" />
                    <span>Copy Stub</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                aria-label={
                  ledgerView === 'schedule'
                    ? 'Export full-year paycheck schedule as CSV'
                    : 'Export pay stub ledger as CSV'
                }
                className="warp-btn-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-white hover:border-[#0B0D0E] font-mono text-[11px] font-medium text-[#0B0D0E] cursor-pointer"
              >
                <Download className="w-3 h-3 text-[#54585A]" />
                <span>{ledgerView === 'schedule' ? 'Schedule CSV' : 'CSV'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handlePrint()}
                disabled={isScopeBlocked}
                aria-label="Print or save pay stub as PDF"
                className="warp-btn-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-white hover:border-[#0B0D0E] font-mono text-[11px] font-medium text-[#0B0D0E] cursor-pointer disabled:opacity-50"
              >
                <Printer className="w-3 h-3 text-[#54585A]" />
                <span>Print</span>
              </button>
            </div>
          </div>

          {ledgerView === 'schedule' && annualSchedule ? (
            <AnnualScheduleTable
              schedule={annualSchedule}
              stateCode={currentState.code}
              frequencyLabel={FREQUENCY_LABELS[input.payFrequency].split(' ')[0]}
              hideExportButton
            />
          ) : ledgerView === 'stub' ? (
            <PayStubPreview
              input={auditInput}
              result={displayedResult}
              stateName={currentState.name}
              stateCode={currentState.code}
              frequencyLabel={FREQUENCY_LABELS[input.payFrequency]}
              filingLabel={FILING_LABELS[input.filingStatus]}
            />
          ) : (
          <div className="p-5 overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#0B0D0E] text-left font-mono text-[11px] text-[#54585A]">
                  <th className="py-2 font-medium">Pay Stub Component</th>
                  <th className="py-2 font-medium text-right">Per Paycheck</th>
                  <th className="py-2 font-medium text-right">Annualized</th>
                  <th className="py-2 font-medium text-right">% Gross</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE6] font-mono text-xs tabular-nums">
                <tr className="font-semibold text-[#0B0D0E]">
                  <td className="py-2.5 font-sans text-[13px]">Gross Compensation</td>
                  <td className="py-2.5 text-right">{formatCurrency(displayedResult.grossPeriod)}</td>
                  <td className="py-2.5 text-right">{formatCurrency(displayedResult.grossAnnual)}</td>
                  <td className="py-2.5 text-right text-[#54585A]">{hasGross ? '100.0%' : '0.0%'}</td>
                </tr>

                {displayedResult.preTaxSection125Annual > 0 && (
                  <tr className="warp-row-hover">
                    <td className="py-2.5 font-sans text-[13px] text-[#35393C]">
                      Section 125 Pre-Tax Benefits (FICA-exempt)
                    </td>
                    <td className="py-2.5 text-right">-{formatCurrency(displayedResult.preTaxSection125Period)}</td>
                    <td className="py-2.5 text-right">-{formatCurrency(displayedResult.preTaxSection125Annual)}</td>
                    <td className="py-2.5 text-right text-[#54585A]">
                      {renderLedgerPct(displayedResult.preTaxSection125Annual, 'muted')}
                    </td>
                  </tr>
                )}

                {displayedResult.preTaxHsaAnnual > 0 && (
                  <tr className="warp-row-hover">
                    <td className="py-2.5 font-sans text-[13px] text-[#35393C]">
                      HSA Pre-Tax Payroll{' '}
                      <span className="font-mono text-[11px] text-[#6B7073]">
                        ({hsaAddsBackForState ? 'Fed/FICA-exempt · CA/NJ state add-back' : 'Fed/FICA/State-exempt'})
                      </span>
                    </td>
                    <td className="py-2.5 text-right">-{formatCurrency(displayedResult.preTaxHsaPeriod)}</td>
                    <td className="py-2.5 text-right">-{formatCurrency(displayedResult.preTaxHsaAnnual)}</td>
                    <td className="py-2.5 text-right text-[#54585A]">
                      {renderLedgerPct(displayedResult.preTaxHsaAnnual, 'muted')}
                    </td>
                  </tr>
                )}

                {displayedResult.preTax401kAnnual > 0 && (
                  <tr className="warp-row-hover">
                    <td className="py-2.5 font-sans text-[13px] text-[#35393C]">
                      401(k) / 403(b) Pre-Tax Deferral
                    </td>
                    <td className="py-2.5 text-right">-{formatCurrency(displayedResult.preTax401kPeriod)}</td>
                    <td className="py-2.5 text-right">-{formatCurrency(displayedResult.preTax401kAnnual)}</td>
                    <td className="py-2.5 text-right text-[#54585A]">
                      {renderLedgerPct(displayedResult.preTax401kAnnual, 'muted')}
                    </td>
                  </tr>
                )}

                {displayedResult.preTax457bAnnual > 0 && (
                  <tr className="warp-row-hover">
                    <td className="py-2.5 font-sans text-[13px] text-[#35393C]">
                      457(b) Independent Pool Deferral
                    </td>
                    <td className="py-2.5 text-right">-{formatCurrency(displayedResult.preTax457bPeriod)}</td>
                    <td className="py-2.5 text-right">-{formatCurrency(displayedResult.preTax457bAnnual)}</td>
                    <td className="py-2.5 text-right text-[#54585A]">
                      {renderLedgerPct(displayedResult.preTax457bAnnual, 'muted')}
                    </td>
                  </tr>
                )}

                <tr className="warp-row-hover">
                  <td className="py-2.5 font-sans text-[13px] text-[#35393C]">
                    Federal Income Tax{' '}
                    <span className="font-mono text-[11px] text-[#6B7073]">
                      ({displayedResult.engine === 'withholding' ? 'Pub 15-T' : `${taxYear} Brackets`})
                    </span>
                  </td>
                  <td className="py-2.5 text-right">{fmtOutflow(displayedResult.federalIncomeTaxPeriod)}</td>
                  <td className="py-2.5 text-right">{fmtOutflow(displayedResult.federalIncomeTaxAnnual)}</td>
                  <td className="py-2.5 text-right text-[#54585A]">
                    {renderLedgerPct(displayedResult.federalIncomeTaxAnnual, 'dark')}
                  </td>
                </tr>

                <tr className="warp-row-hover">
                  <td className="py-2.5 font-sans text-[13px] text-[#35393C]">
                    Social Security (6.2% · Cap ${fedRules.fica.socialSecurityWageCap.toLocaleString()})
                  </td>
                  <td className="py-2.5 text-right">{fmtOutflow(displayedResult.socialSecurityPeriod)}</td>
                  <td className="py-2.5 text-right">{fmtOutflow(displayedResult.socialSecurityAnnual)}</td>
                  <td className="py-2.5 text-right text-[#54585A]">
                    {renderLedgerPct(displayedResult.socialSecurityAnnual, 'muted')}
                  </td>
                </tr>

                <tr className="warp-row-hover">
                  <td className="py-2.5 font-sans text-[13px] text-[#35393C]">Medicare (1.45% uncapped)</td>
                  <td className="py-2.5 text-right">{fmtOutflow(displayedResult.medicarePeriod)}</td>
                  <td className="py-2.5 text-right">{fmtOutflow(displayedResult.medicareAnnual)}</td>
                  <td className="py-2.5 text-right text-[#54585A]">
                    {renderLedgerPct(displayedResult.medicareAnnual, 'muted')}
                  </td>
                </tr>

                {(displayedResult.additionalMedicareAnnual > 0 ||
                  displayedResult.additionalMedicarePeriod > 0) && (
                  <tr className="warp-row-hover">
                    <td className="py-2.5 font-sans text-[13px] text-[#35393C]">
                      Additional Medicare (+0.9%)
                    </td>
                    <td className="py-2.5 text-right">{fmtOutflow(displayedResult.additionalMedicarePeriod)}</td>
                    <td className="py-2.5 text-right">{fmtOutflow(displayedResult.additionalMedicareAnnual)}</td>
                    <td className="py-2.5 text-right text-[#54585A]">
                      {renderLedgerPct(displayedResult.additionalMedicareAnnual, 'muted')}
                    </td>
                  </tr>
                )}

                <tr className="warp-row-hover">
                  <td className="py-2.5 font-sans text-[13px] text-[#35393C]">
                    {displayedResult.crossStateSummary
                      ? displayedResult.crossStateSummary.mode === 'reciprocity'
                        ? `${currentState.name} State Tax (${displayedResult.crossStateSummary.workStateCode} Exempt · ${displayedResult.crossStateSummary.reciprocityForm})`
                        : displayedResult.crossStateSummary.mode === 'no_state_income_tax'
                          ? `State Income Tax (${displayedResult.crossStateSummary.workStateCode} & ${displayedResult.crossStateSummary.residenceStateCode} — No Income Tax)`
                          : displayedResult.crossStateSummary.mode === 'single_taxing_state'
                            ? displayedResult.crossStateSummary.workStateHasNoIncomeTax
                              ? `${currentState.name} State Income Tax (${displayedResult.crossStateSummary.workStateCode} No Income Tax)`
                              : `${displayedResult.crossStateSummary.workStateCode} Non-Resident State Tax (${displayedResult.crossStateSummary.residenceStateCode} No Income Tax)`
                            : `Combined State Tax (${displayedResult.crossStateSummary.workStateCode} Work + ${displayedResult.crossStateSummary.residenceStateCode} Credit)`
                      : `${currentState.name} State Income Tax`}
                  </td>
                  <td className="py-2.5 text-right">{fmtOutflow(displayedResult.stateIncomeTaxPeriod)}</td>
                  <td className="py-2.5 text-right">{fmtOutflow(displayedResult.stateIncomeTaxAnnual)}</td>
                  <td className="py-2.5 text-right text-[#54585A]">
                    {renderLedgerPct(displayedResult.stateIncomeTaxAnnual, 'dark')}
                  </td>
                </tr>

                {(displayedResult.localTaxAnnual > 0 || displayedResult.localTaxPeriod > 0) && (
                  <tr className="warp-row-hover">
                    <td className="py-2.5 font-sans text-[13px] text-[#35393C]">
                      Local Tax — {displayedResult.localLabelApplied}
                    </td>
                    <td className="py-2.5 text-right">{fmtOutflow(displayedResult.localTaxPeriod)}</td>
                    <td className="py-2.5 text-right">{fmtOutflow(displayedResult.localTaxAnnual)}</td>
                    <td className="py-2.5 text-right text-[#54585A]">
                      {renderLedgerPct(
                        displayedResult.localTaxAnnual,
                        'dark',
                        hasGross &&
                          Math.abs(
                            Math.round((displayedResult.localTaxAnnual / gross) * 100000) % 10
                          ) !== 0
                          ? 3
                          : 2
                      )}
                    </td>
                  </tr>
                )}

                {displayedResult.mandatoryPrograms.map((prog) => (
                  <tr key={prog.id} className="warp-row-hover">
                    <td className="py-2.5 font-sans text-[13px] text-[#35393C]">
                      {prog.name}{' '}
                      <span className="font-mono text-[11px] text-[#6B7073]">
                        (
                        {(prog.employeeRate * 100).toFixed(
                          Math.abs(Math.round(prog.employeeRate * 100000) % 10) !== 0 ? 3 : 2
                        )}
                        %)
                      </span>
                    </td>
                    <td className="py-2.5 text-right">{fmtOutflow(prog.periodAmount)}</td>
                    <td className="py-2.5 text-right">{fmtOutflow(prog.annualAmount)}</td>
                    <td className="py-2.5 text-right text-[#54585A]">
                      {renderLedgerPct(
                        prog.annualAmount,
                        'muted',
                        hasGross &&
                          Math.abs(Math.round((prog.annualAmount / gross) * 100000) % 10) !== 0
                          ? 3
                          : 2
                      )}
                    </td>
                  </tr>
                ))}

                {(displayedResult.mandatoryRothCatchupAnnual ?? 0) > 0 && (
                  <tr className="warp-row-hover" data-testid="mandatory-roth-catchup-row">
                    <td className="py-2.5 font-sans text-[13px] text-[#35393C]">
                      Mandatory Roth Catch-Up{' '}
                      <span className="font-mono text-[11px] text-[#6B7073]">
                        (SECURE 2.0 § 603 · After-Tax)
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      {fmtOutflow(displayedResult.mandatoryRothCatchupPeriod ?? 0)}
                    </td>
                    <td className="py-2.5 text-right">
                      {fmtOutflow(displayedResult.mandatoryRothCatchupAnnual ?? 0)}
                    </td>
                    <td className="py-2.5 text-right text-[#54585A]">
                      {renderLedgerPct(displayedResult.mandatoryRothCatchupAnnual ?? 0, 'muted')}
                    </td>
                  </tr>
                )}

                {round2(
                  Math.max(
                    0,
                    displayedResult.postTaxAnnual - (displayedResult.mandatoryRothCatchupAnnual ?? 0)
                  )
                ) > 0 && (
                  <tr className="warp-row-hover">
                    <td className="py-2.5 font-sans text-[13px] text-[#35393C]">
                      Post-Tax Deductions (Roth 401(k) / Dues / Life)
                    </td>
                    <td className="py-2.5 text-right">
                      {fmtOutflow(
                        round2(
                          Math.max(
                            0,
                            displayedResult.postTaxPeriod -
                              (displayedResult.mandatoryRothCatchupPeriod ?? 0)
                          )
                        )
                      )}
                    </td>
                    <td className="py-2.5 text-right">
                      {fmtOutflow(
                        round2(
                          Math.max(
                            0,
                            displayedResult.postTaxAnnual -
                              (displayedResult.mandatoryRothCatchupAnnual ?? 0)
                          )
                        )
                      )}
                    </td>
                    <td className="py-2.5 text-right text-[#54585A]">
                      {renderLedgerPct(
                        round2(
                          Math.max(
                            0,
                            displayedResult.postTaxAnnual -
                              (displayedResult.mandatoryRothCatchupAnnual ?? 0)
                          )
                        ),
                        'muted'
                      )}
                    </td>
                  </tr>
                )}

                <tr className="bg-[#0B0D0E] text-white font-semibold">
                  <td className="py-3 px-2 font-sans text-sm">Net Take-Home Pay</td>
                  <td className="py-3 text-right text-[#C4F82A]">
                    {formatCurrency(displayedResult.netPayPeriod)}
                  </td>
                  <td className="py-3 text-right">{formatCurrency(displayedResult.netPayAnnual)}</td>
                  <td className="py-3 pr-2 text-right">{takeHomePct.toFixed(1)}%</td>
                </tr>
              </tbody>
            </table>
          </div>
          )}
        </div>

        {/* RIGHT 4 COLS: Cross-State Audit + Dual-Engine Audit + W-4 Refund Planner + 2026->2027 Delta + Provenance */}
        <div className="lg:col-span-4 space-y-4">
          {displayedResult.crossStateSummary && (
            <div
              data-testid="cross-state-audit-card"
              className="bg-white border border-[#0B0D0E] rounded-[4px] overflow-hidden"
            >
              <div className="px-4 py-2 bg-[#0B0D0E] text-[#FCFCFA] flex items-center justify-between font-mono text-[10px] uppercase tracking-wider">
                <span>
                  {displayedResult.crossStateSummary.mode === 'reciprocity'
                    ? '[ cross-state reciprocity ]'
                    : displayedResult.crossStateSummary.mode === 'no_state_income_tax'
                      ? '[ no state income tax ]'
                      : displayedResult.crossStateSummary.mode === 'single_taxing_state'
                        ? displayedResult.crossStateSummary.workStateHasNoIncomeTax
                          ? '[ residence state tax only ]'
                          : '[ work-state non-res tax ]'
                        : '[ dual-state tax credit ]'}
                </span>
                <span className="text-[#C4F82A]">
                  {displayedResult.crossStateSummary.workStateCode} → {displayedResult.crossStateSummary.residenceStateCode}
                </span>
              </div>
              <div className="p-4 space-y-2.5">
                <p className="text-xs text-[#2B3033] leading-relaxed">
                  {displayedResult.crossStateSummary.summaryNote}
                </p>
                <div className="space-y-1.5 text-xs font-mono tabular-nums pt-2 border-t border-[#ECECE6]">
                  {displayedResult.crossStateSummary.mode === 'reciprocity' ? (
                    <>
                      <div className="flex justify-between py-0.5">
                        <span className="text-[#54585A]">Exemption Form</span>
                        <span className="font-semibold text-[#3F5900]">
                          {displayedResult.crossStateSummary.reciprocityForm}
                        </span>
                      </div>
                      <div className="flex justify-between py-0.5">
                        <span className="text-[#54585A]">
                          {displayedResult.crossStateSummary.workStateCode} Work State Tax
                        </span>
                        <span className="font-semibold text-[#0B0D0E]">$0.00 (Exempt)</span>
                      </div>
                      <div className="flex justify-between py-0.5">
                        <span className="text-[#54585A]">
                          {displayedResult.crossStateSummary.residenceStateCode} Residence Tax
                        </span>
                        <span className="font-semibold text-[#0B0D0E]">
                          {displayedResult.crossStateSummary.residenceStateHasNoIncomeTax
                            ? '$0.00 (No Income Tax)'
                            : formatCurrency(displayedResult.crossStateSummary.residenceStateNetTaxAnnual)}
                        </span>
                      </div>
                    </>
                  ) : displayedResult.crossStateSummary.mode === 'no_state_income_tax' ? (
                    <>
                      <div className="flex justify-between py-0.5">
                        <span className="text-[#54585A]">
                          {displayedResult.crossStateSummary.workStateCode} Work State Tax
                        </span>
                        <span className="font-semibold text-[#0B0D0E]">$0.00 (No Income Tax)</span>
                      </div>
                      <div className="flex justify-between py-0.5">
                        <span className="text-[#54585A]">
                          {displayedResult.crossStateSummary.residenceStateCode} Residence Tax
                        </span>
                        <span className="font-semibold text-[#0B0D0E]">$0.00 (No Income Tax)</span>
                      </div>
                    </>
                  ) : displayedResult.crossStateSummary.mode === 'single_taxing_state' ? (
                    displayedResult.crossStateSummary.workStateHasNoIncomeTax ? (
                      <>
                        <div className="flex justify-between py-0.5">
                          <span className="text-[#54585A]">
                            {displayedResult.crossStateSummary.workStateCode} Work State Tax
                          </span>
                          <span className="font-semibold text-[#0B0D0E]">$0.00 (No Income Tax)</span>
                        </div>
                        <div className="flex justify-between py-0.5">
                          <span className="text-[#54585A]">
                            {displayedResult.crossStateSummary.residenceStateCode} Residence Tax
                          </span>
                          <span className="font-semibold text-[#0B0D0E]">
                            {formatCurrency(displayedResult.crossStateSummary.residenceStateNetTaxAnnual)}
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex justify-between py-0.5">
                          <span className="text-[#54585A]">
                            {displayedResult.crossStateSummary.workStateCode} Non-Res Tax
                          </span>
                          <span className="font-semibold text-[#0B0D0E]">
                            {formatCurrency(displayedResult.crossStateSummary.workStateIncomeTaxAnnual)}
                          </span>
                        </div>
                        <div className="flex justify-between py-0.5">
                          <span className="text-[#54585A]">
                            {displayedResult.crossStateSummary.residenceStateCode} Residence Tax
                          </span>
                          <span className="font-semibold text-[#0B0D0E]">$0.00 (No Income Tax)</span>
                        </div>
                      </>
                    )
                  ) : (
                    <>
                      <div className="flex justify-between py-0.5">
                        <span className="text-[#54585A]">
                          {displayedResult.crossStateSummary.workStateCode} Non-Res Tax
                        </span>
                        <span className="font-semibold text-[#0B0D0E]">
                          {formatCurrency(displayedResult.crossStateSummary.workStateIncomeTaxAnnual)}
                        </span>
                      </div>
                      <div className="flex justify-between py-0.5">
                        <span className="text-[#54585A]">
                          {displayedResult.crossStateSummary.residenceStateCode} Resident Credit
                        </span>
                        <span className="font-semibold text-[#3F5900]">
                          -{formatCurrency(displayedResult.crossStateSummary.residentTaxCreditAnnual)}
                        </span>
                      </div>
                      <div className="flex justify-between py-0.5">
                        <span className="text-[#54585A]">
                          {displayedResult.crossStateSummary.residenceStateCode} Net Balance
                        </span>
                        <span className="font-semibold text-[#0B0D0E]">
                          {formatCurrency(displayedResult.crossStateSummary.residenceStateNetTaxAnnual)}
                        </span>
                      </div>
                    </>
                  )}
                  {displayedResult.crossStateSummary.workLocalTaxAnnual !== undefined &&
                    displayedResult.crossStateSummary.workLocalTaxAnnual > 0 && (
                      <div className="flex justify-between py-0.5">
                        <span className="text-[#54585A]">
                          Work-City Tax ({displayedResult.crossStateSummary.workStateCode})
                        </span>
                        <span className="font-semibold text-[#0B0D0E]">
                          {formatCurrency(displayedResult.crossStateSummary.workLocalTaxAnnual)}
                        </span>
                      </div>
                    )}
                  <div className="flex justify-between pt-1 border-t border-[#ECECE6]">
                    <span className="text-[#54585A]">Mandatory Ins. Situs</span>
                    <span className="font-semibold text-[#0B0D0E]">
                      {displayedResult.crossStateSummary.mandatoryProgramsSitus}
                    </span>
                  </div>
                </div>
                {displayedResult.crossStateSummary.convenienceRuleApplies && (
                  <p className="text-[11px] text-[#7C4706] bg-[#FEF9EE] border border-[#E6B85C] rounded-[2px] px-2.5 py-1.5 leading-relaxed">
                    Convenience Rule: {displayedResult.crossStateSummary.workStateCode} taxes remote wages assigned to a {displayedResult.crossStateSummary.workStateCode} office.
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="bg-white border border-[#D4D4CC] rounded-[4px] p-5 space-y-3">
            <p className="font-mono text-[11px] text-[#54585A]">[ dual-engine audit &amp; w-4 forecast ]</p>
            <div className="space-y-2 text-xs font-mono tabular-nums">
              <div className="flex justify-between py-1.5 border-b border-[#ECECE6]">
                <span className="text-[#54585A]">Pub 15-T Net/yr</span>
                <span className="font-semibold text-[#0B0D0E]">
                  {formatCurrency(auditWithholdingResult.netPayAnnual)}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#ECECE6]">
                <span className="text-[#54585A]">Annual Return Net/yr</span>
                <span className="font-semibold text-[#0B0D0E]">
                  {formatCurrency(auditAnnualResult.netPayAnnual)}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#ECECE6]">
                <span className="text-[#54585A]">FICA Total/yr</span>
                <span className="font-semibold text-[#0B0D0E]">{formatCurrency(ficaAnnual)}</span>
              </div>
              {(input.obbbaOvertimeDeduction ?? 0) + (input.obbbaTipDeduction ?? 0) > 0 && (
                <div className="flex justify-between py-1.5 border-b border-[#ECECE6]">
                  <span className="text-[#54585A]">OBBBA Sched. 1-A Ded.</span>
                  <span className="font-semibold text-[#0B0D0E]">
                    {input.filingStatus === 'mfs'
                      ? '$0.00 (MFS)'
                      : (auditAnnualResult.allowableObbbaDeductionAnnual ?? 0) > 0
                        ? `-${formatCurrency(auditAnnualResult.allowableObbbaDeductionAnnual ?? 0)}`
                        : '$0.00 (Phased Out)'}
                  </span>
                </div>
              )}
              <div className="flex justify-between py-1.5 border-b border-[#ECECE6]">
                <span className="text-[#54585A]">Withholding Delta</span>
                <span className="font-semibold text-[#0B0D0E]">
                  {formatCurrency(auditWithholdingResult.netPayAnnual - auditAnnualResult.netPayAnnual, true)}
                </span>
              </div>
              <div className="flex justify-between pt-1">
                <span className="text-[#54585A]">
                  {w4Reconciliation.status === 'owe'
                    ? 'Est. Federal Tax Due'
                    : w4Reconciliation.status === 'refund'
                      ? 'Est. Federal Refund'
                      : 'Filing Reconciliation'}
                </span>
                <span
                  className={`font-semibold ${
                    w4Reconciliation.status === 'owe'
                      ? 'text-[#991B1B]'
                      : w4Reconciliation.status === 'refund'
                        ? 'text-[#3F5900]'
                        : 'text-[#0B0D0E]'
                  }`}
                >
                  {w4Reconciliation.status === 'balanced'
                    ? 'On Target'
                    : formatCurrency(w4Reconciliation.combinedFederalDeltaAnnual, true)}
                </span>
              </div>
            </div>
            <div className="pt-2 border-t border-[#ECECE6] space-y-2">
              <p className="text-[11px] text-[#4D5154] leading-relaxed">
                {w4Reconciliation.summaryText}
              </p>
              {w4Reconciliation.recommendedExtraStep4cPerPeriod > 0 && (
                <button
                  type="button"
                  onClick={handleApplyW4Step4c}
                  className="warp-btn-press w-full py-2 px-3 bg-[#0B0D0E] text-[#C4F82A] hover:bg-[#1E2224] font-mono text-[11px] font-medium rounded-[3px] cursor-pointer text-center"
                >
                  Apply +${w4Reconciliation.recommendedExtraStep4cPerPeriod.toLocaleString()}/check to W-4 Step 4(c)
                </button>
              )}
            </div>
          </div>

          {auditWithholdingResult.ytdFicaAudit && (
            <div
              data-testid="ytd-fica-audit-card"
              className="bg-white border border-[#0B0D0E] rounded-[4px] p-5 space-y-2.5"
            >
              <p className="font-mono text-[11px] font-semibold text-[#0B0D0E]">
                [ ytd employer fica withheld audit ]
              </p>
              <div className="space-y-1.5 text-xs font-mono tabular-nums">
                <div className="flex justify-between py-1 border-b border-[#ECECE6]">
                  <span className="text-[#54585A]">YTD + Check SS</span>
                  <span className="font-semibold text-[#0B0D0E]">
                    {formatCurrency(auditWithholdingResult.ytdFicaAudit.projectedTotalSsWithheld)}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#ECECE6]">
                  <span className="text-[#54585A]">{taxYear} Statutory SS Cap</span>
                  <span className="font-semibold text-[#0B0D0E]">
                    {formatCurrency(auditWithholdingResult.ytdFicaAudit.statutoryAnnualSsMax)}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#ECECE6]">
                  <span className="text-[#54585A]">Remaining SS Tax Room</span>
                  <span className="font-semibold text-[#0B0D0E]">
                    {formatCurrency(auditWithholdingResult.ytdFicaAudit.remainingSsTaxRoom)}
                  </span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-[#54585A]">YTD + Check Medicare</span>
                  <span className="font-semibold text-[#0B0D0E]">
                    {formatCurrency(auditWithholdingResult.ytdFicaAudit.projectedTotalMedicareWithheld)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {auditAnnualResult.ytdReconciliation && (
            <div
              data-testid="ytd-reconciliation-card"
              className="bg-white border border-[#0B0D0E] rounded-[4px] p-5 space-y-2.5"
            >
              <p className="font-mono text-[11px] font-semibold text-[#0B0D0E]">
                [ ytd multi-employer reconciliation ]
              </p>
              <div className="space-y-1.5 text-xs font-mono tabular-nums">
                {(auditAnnualResult.ytdReconciliation.projectedExcessSsCredit > 0 ||
                  (!auditAnnualResult.ytdReconciliation.hasFedWithholdingData &&
                    !auditAnnualResult.ytdReconciliation.hasStateWithholdingData)) && (
                  <div className="flex justify-between py-1 border-b border-[#ECECE6] last:border-b-0">
                    <span className="text-[#54585A]">Excess SS Credit</span>
                    <span className="font-semibold text-[#0B0D0E]">
                      {auditAnnualResult.ytdReconciliation.projectedExcessSsCredit > 0
                        ? `+${formatCurrency(auditAnnualResult.ytdReconciliation.projectedExcessSsCredit)}`
                        : '$0.00'}
                    </span>
                  </div>
                )}
                {auditAnnualResult.ytdReconciliation.hasFedWithholdingData && (
                  <div className="flex justify-between py-1 border-b border-[#ECECE6] last:border-b-0">
                    <span className="text-[#54585A]">Proj. Fed Refund / Due</span>
                    <span className="font-semibold text-[#0B0D0E]">
                      {formatCurrency(
                        auditAnnualResult.ytdReconciliation.estimatedFedRefundOrDue,
                        true
                      )}
                    </span>
                  </div>
                )}
                {auditAnnualResult.ytdReconciliation.hasStateWithholdingData && (
                  <div className="flex justify-between py-1 border-b border-[#ECECE6] last:border-b-0">
                    <span className="text-[#54585A]">Proj. State Refund / Due</span>
                    <span className="font-semibold text-[#0B0D0E]">
                      {formatCurrency(
                        auditAnnualResult.ytdReconciliation.estimatedStateRefundOrDue,
                        true
                      )}
                    </span>
                  </div>
                )}
              </div>
              {(!auditAnnualResult.ytdReconciliation.hasFedWithholdingData ||
                !auditAnnualResult.ytdReconciliation.hasStateWithholdingData) && (
                <p className="text-[11px] text-[#54585A] leading-relaxed">
                  Enter YTD Fed/State withheld &amp; remaining pay periods to project filing refund or balance due.
                </p>
              )}
            </div>
          )}

          {(addMedDivergence || fedTaxDivergence) && (
            <div className="bg-white border border-[#0B0D0E] rounded-[4px] p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-mono text-[11px] font-semibold text-[#0B0D0E]">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>ENGINE DIVERGENCE</span>
              </div>
              {addMedDivergence && (
                <p className="text-xs text-[#4D5154] leading-relaxed">
                  Additional Medicare (+0.9%) withholds{' '}
                  <span className="font-mono text-[#0B0D0E]">
                    {formatCurrency(auditWithholdingResult.additionalMedicareAnnual)}
                  </span>{' '}
                  above $200K vs.{' '}
                  <span className="font-mono text-[#0B0D0E]">
                    {formatCurrency(auditAnnualResult.additionalMedicareAnnual)}
                  </span>{' '}
                  annual return liability (credited on Form 8959).
                </p>
              )}
              {fedTaxDivergence && (
                <p className="text-xs text-[#4D5154] leading-relaxed">
                  Pub 15-T projects{' '}
                  <span className="font-mono text-[#0B0D0E]">
                    {formatCurrency(auditWithholdingResult.federalIncomeTaxAnnual)}/yr
                  </span>{' '}
                  vs.{' '}
                  <span className="font-mono text-[#0B0D0E]">
                    {formatCurrency(auditAnnualResult.federalIncomeTaxAnnual)}/yr
                  </span>{' '}
                  under {taxYear} brackets.
                </p>
              )}
            </div>
          )}

          {(displayedResult.retirementLimitWarnings.length > 0 ||
            displayedResult.conformityNotes.length > 0) && (
            <div className="bg-[#FEFCE8] border border-[#CA8A04]/40 rounded-[4px] p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-mono text-[11px] font-semibold text-[#854D0E]">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>STATUTORY &amp; CONFORMITY NOTES</span>
              </div>
              <ul className="space-y-1 text-xs text-[#713F12] list-disc pl-4">
                {displayedResult.retirementLimitWarnings.map((w, i) => (
                  <li key={`ret-${i}`}>{w}</li>
                ))}
                {displayedResult.conformityNotes.map((n, i) => (
                  <li key={`conf-${i}`}>{n}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="bg-[#F7F7F3] border border-[#D4D4CC] rounded-[4px] p-4 font-mono text-[11px] text-[#54585A] space-y-1">
            <p className="text-[#0B0D0E] font-semibold">
              {is2027StateCarryover ? '[ rule provenance · 2027 carryover ]' : '[ verified rule provenance ]'}
            </p>
            <p>{fedRules.source_label}</p>
            <p>{currentState.source_label}</p>
            <p>Effective {currentState.effective_date} · Local Browser Execution</p>
          </div>
        </div>
      </div>
      )}
    </section>
  );
}
