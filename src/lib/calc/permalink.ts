import { getLocalOptionsForState, getWorkLocalOptionsForState } from '../tax/locals';
import { getAllStates, getStateRules } from '../tax/states';
import { getPeriodsPerYear, round2 } from './helpers';
import type {
  EngineMode,
  FilingStatus,
  PayFrequency,
  PayMode,
  PaycheckInput,
  StateCode,
  SupportedTaxYear,
} from '../tax/types';

type RetirementAgeBracket = NonNullable<PaycheckInput['retirement401k403b']['ageBracket']>;

export interface EncodeWorkbenchOptions {
  targetNetAmount?: number;
  targetBasis?: 'annual' | 'period';
  k401Percent?: number;
}

export interface DecodedWorkbenchQuery {
  hasParams: boolean;
  hasAdvancedParams?: boolean;
  engineMode?: EngineMode;
  workbenchMode?: 'stub' | 'verify' | 'reverse';
  targetNetAmount?: number;
  targetBasis?: 'annual' | 'period';
  k401Percent?: number;
  ageBracket?: RetirementAgeBracket;
  mandatoryRothCatchup?: boolean;
  patch: Partial<PaycheckInput>;
}

const VALID_FILING: ReadonlySet<string> = new Set<FilingStatus>(['single', 'mfj', 'mfs', 'hoh']);
const VALID_FREQ: ReadonlySet<string> = new Set<PayFrequency>([
  'weekly',
  'biweekly',
  'semimonthly',
  'monthly',
  'annual',
]);
const VALID_PAY_MODE: ReadonlySet<string> = new Set<PayMode>(['salary', 'hourly']);
const VALID_AGE_BRACKET: ReadonlySet<string> = new Set<RetirementAgeBracket>([
  'under50',
  'age50to59',
  'age60to63',
  'age64plus',
]);
const VALID_STATES: ReadonlySet<string> = new Set(getAllStates(2027).map((s) => s.code));

function parseBoundedNumber(raw: string | null, min: number, max: number): number | undefined {
  if (raw === null || raw.trim() === '') return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n)) return undefined;
  return Math.min(max, Math.max(min, n));
}

/**
 * Encodes a PaycheckWorkbench configuration into a compact, human-readable
 * browser-local query string for zero-server scenario sharing & bookmarking.
 */
export function encodeWorkbenchQuery(
  input: PaycheckInput,
  engineMode: EngineMode,
  workbenchMode: 'stub' | 'verify' | 'reverse',
  options?: EncodeWorkbenchOptions
): string {
  const params = new URLSearchParams();
  if (workbenchMode !== 'stub') params.set('mode', workbenchMode);
  params.set('y', String(input.taxYear));
  params.set('st', input.stateCode);
  if (input.workStateCode && input.workStateCode !== input.stateCode) {
    params.set('wst', input.workStateCode);
    if (input.workLocalId) {
      params.set('wloc', input.workLocalId);
    }
  }
  if (input.localId) params.set('loc', input.localId);
  params.set('fs', input.filingStatus);
  params.set('freq', input.payFrequency);
  params.set('eng', engineMode);

  if (workbenchMode === 'reverse' && options?.targetNetAmount !== undefined) {
    const safeTarget = Math.max(0, options.targetNetAmount);
    params.set(
      'tnet',
      options.targetBasis === 'period'
        ? String(round2(safeTarget))
        : String(Math.round(safeTarget))
    );
    params.set('tbas', options.targetBasis === 'period' ? 'period' : 'annual');
  }

  if (input.payMode === 'hourly') {
    params.set('pm', 'hourly');
    params.set('hr', String(input.hourlyRate));
    params.set('h', String(input.hoursPerWeek));
    if ((input.overtimeHoursPerWeek ?? 0) > 0) params.set('ot', String(input.overtimeHoursPerWeek));
    if ((input.overtimeMultiplier ?? 1.5) !== 1.5) params.set('otm', String(input.overtimeMultiplier));
  } else {
    params.set('sal', String(Math.round(input.annualSalary)));
  }

  // Always serialize s125 and k401 explicitly (including 0) so reloading a $0 scenario
  // does not revert to the workbench default baseline ($2,600 / $5,100).
  params.set('s125', String(Math.round(Math.max(0, input.section125Annual))));
  if ((input.hsaAnnual ?? 0) > 0) {
    params.set('hsa', String(Math.round(input.hsaAnnual ?? 0)));
    if (input.hsaCoverage === 'family') {
      params.set('hsac', 'family');
    }
  }
  params.set('k401', String(Math.round(Math.max(0, input.retirement401k403b.annualContribution))));
  if (options?.k401Percent !== undefined && options.k401Percent >= 0) {
    params.set('k401p', String(Math.round(options.k401Percent * 100) / 100));
  }

  if (input.retirement457b.annualContribution !== 0) {
    params.set('k457', String(Math.round(input.retirement457b.annualContribution)));
  }
  if (input.retirement401k403b.ageBracket && input.retirement401k403b.ageBracket !== 'under50') {
    params.set('age', input.retirement401k403b.ageBracket);
    if (input.retirement401k403b.mandatoryRothCatchup) {
      params.set('rothc', '1');
    }
  }
  if (input.postTaxDeductionsAnnual !== 0) {
    params.set('post', String(Math.round(input.postTaxDeductionsAnnual)));
  }
  if (input.w4.step2MultipleJobs) params.set('w4s2', '1');
  if (input.w4.step3DependentsCredit > 0) params.set('w4s3', String(Math.round(input.w4.step3DependentsCredit)));
  if (input.w4.step4aOtherIncome > 0) params.set('w4s4a', String(Math.round(input.w4.step4aOtherIncome)));
  if (input.w4.step4bDeductions > 0) params.set('w4s4b', String(Math.round(input.w4.step4bDeductions)));
  if (input.w4.step4cExtraWithholdingPerPeriod > 0) {
    params.set('w4s4c', String(Math.round(input.w4.step4cExtraWithholdingPerPeriod)));
  }
  if (input.ytd.ytdEmployerSsTaxableWages > 0) {
    params.set('yss', String(Math.round(input.ytd.ytdEmployerSsTaxableWages)));
  }
  if (input.ytd.ytdEmployerMedicareTaxableWages > 0) {
    params.set('ymed', String(Math.round(input.ytd.ytdEmployerMedicareTaxableWages)));
  }
  if (input.ytd.ytdEmployerSsWithheld > 0) {
    params.set('yssw', String(Math.round(input.ytd.ytdEmployerSsWithheld)));
  }
  if (input.ytd.ytdEmployerMedicareWithheld > 0) {
    params.set('ymedw', String(Math.round(input.ytd.ytdEmployerMedicareWithheld)));
  }
  if (input.ytd.ytdAllEmployersGrossTaxableIncome > 0) {
    params.set('yall', String(Math.round(input.ytd.ytdAllEmployersGrossTaxableIncome)));
  }
  if ((input.ytd.remainingPayPeriods ?? 0) > 0) {
    params.set('yrem', String(Math.round(input.ytd.remainingPayPeriods ?? 0)));
  }
  if (input.ytd.ytdFedWithheld > 0) {
    params.set('yfed', String(Math.round(input.ytd.ytdFedWithheld)));
  }
  if (input.ytd.ytdStateWithheld > 0) {
    params.set('yst', String(Math.round(input.ytd.ytdStateWithheld)));
  }
  if ((input.obbbaOvertimeDeduction ?? 0) > 0) {
    params.set('obbot', String(Math.round(input.obbbaOvertimeDeduction ?? 0)));
  }
  if ((input.obbbaTipDeduction ?? 0) > 0) {
    params.set('obbtip', String(Math.round(input.obbbaTipDeduction ?? 0)));
  }
  if (input.payDate && /^\d{4}-\d{2}-\d{2}$/.test(input.payDate)) {
    params.set('dt', input.payDate);
  }

  return `?${params.toString()}`;
}

/**
 * Safely parses and sanitizes shared URL parameters into a PaycheckInput patch.
 * Unknown or malformed values are cleanly ignored; numeric inputs are strictly clamped.
 */
export function decodeWorkbenchQuery(
  search: string,
  fallbackStateCode: StateCode
): DecodedWorkbenchQuery {
  const params = new URLSearchParams(search);
  const scenarioKeys = [
    'y',
    'st',
    'wst',
    'wloc',
    'loc',
    'fs',
    'freq',
    'eng',
    'pm',
    'sal',
    'hr',
    'tnet',
    'tbas',
    's125',
    'hsa',
    'hsac',
    'k401',
    'k401p',
    'k457',
    'age',
    'rothc',
    'post',
    'w4s2',
    'w4s3',
    'w4s4a',
    'w4s4b',
    'w4s4c',
    'yss',
    'ymed',
    'yssw',
    'ymedw',
    'yall',
    'yrem',
    'yfed',
    'yst',
    'obbot',
    'obbtip',
    'dt',
  ];
  const modeRawEarly = params.get('mode');
  const earlyWorkbenchMode: 'stub' | 'verify' | 'reverse' | undefined =
    modeRawEarly === 'verify' || modeRawEarly === 'reverse' || modeRawEarly === 'stub'
      ? modeRawEarly
      : undefined;

  const hasParams = scenarioKeys.some((k) => params.has(k));
  if (!hasParams) {
    return {
      hasParams: false,
      ...(earlyWorkbenchMode ? { workbenchMode: earlyWorkbenchMode } : {}),
      patch: {},
    };
  }

  const patch: Partial<PaycheckInput> = {};

  const yRaw = params.get('y');
  const hasExplicitYear = yRaw === '2026' || yRaw === '2027';
  const dtRaw = params.get('dt');
  const hasValidDate = Boolean(dtRaw && /^202[67]-\d{2}-\d{2}$/.test(dtRaw));

  let taxYear: SupportedTaxYear = yRaw === '2026' ? 2026 : 2027;
  if (hasExplicitYear) {
    patch.taxYear = taxYear;
  } else if (hasValidDate && dtRaw) {
    taxYear = dtRaw.startsWith('2027') ? 2027 : 2026;
    patch.taxYear = taxYear;
  }

  const stRaw = params.get('st')?.toUpperCase();
  const resolvedState: StateCode =
    stRaw && VALID_STATES.has(stRaw) ? (stRaw as StateCode) : fallbackStateCode;
  if (stRaw && VALID_STATES.has(stRaw)) {
    patch.stateCode = resolvedState;
  }

  const wstRaw = params.get('wst')?.toUpperCase();
  if (wstRaw && VALID_STATES.has(wstRaw) && wstRaw !== resolvedState) {
    patch.workStateCode = wstRaw as StateCode;
    const wlocRaw = params.get('wloc');
    const validWorkLocals = getWorkLocalOptionsForState(patch.workStateCode);
    if (wlocRaw && validWorkLocals.some((opt) => opt.id === wlocRaw)) {
      patch.workLocalId = wlocRaw;
    }
  }

  const locRaw = params.get('loc');
  const validLocals = getLocalOptionsForState(resolvedState);
  if (locRaw && validLocals.some((opt) => opt.id === locRaw)) {
    patch.localId = locRaw;
  } else if (patch.stateCode) {
    patch.localId = getStateRules(resolvedState, taxYear).defaultLocalId;
  }

  const fsRaw = params.get('fs');
  if (fsRaw && VALID_FILING.has(fsRaw)) {
    patch.filingStatus = fsRaw as FilingStatus;
  }

  const freqRaw = params.get('freq');
  if (freqRaw && VALID_FREQ.has(freqRaw)) {
    patch.payFrequency = freqRaw as PayFrequency;
  }

  const pmRaw = params.get('pm');
  if (pmRaw && VALID_PAY_MODE.has(pmRaw)) {
    patch.payMode = pmRaw as PayMode;
  }

  const sal = parseBoundedNumber(params.get('sal'), 0, 50_000_000);
  if (sal !== undefined) {
    patch.annualSalary = sal;
  }

  const hr = parseBoundedNumber(params.get('hr'), 0, 5000);
  if (hr !== undefined) patch.hourlyRate = hr;

  const hrs = parseBoundedNumber(params.get('h'), 0, 120);
  if (hrs !== undefined) patch.hoursPerWeek = hrs;

  const ot = parseBoundedNumber(params.get('ot'), 0, 80);
  if (ot !== undefined) patch.overtimeHoursPerWeek = ot;

  const otmRaw = params.get('otm');
  if (otmRaw === '1.5' || otmRaw === '2' || otmRaw === '2.0') {
    patch.overtimeMultiplier = otmRaw === '1.5' ? 1.5 : 2.0;
  }

  const s125 = parseBoundedNumber(params.get('s125'), 0, 100_000);
  if (s125 !== undefined) patch.section125Annual = s125;

  const hsa = parseBoundedNumber(params.get('hsa'), 0, 50_000);
  if (hsa !== undefined) patch.hsaAnnual = hsa;
  const hsac = params.get('hsac');
  if (hsac === 'self' || hsac === 'family') patch.hsaCoverage = hsac;

  const ageRaw = params.get('age');
  const ageBracket: RetirementAgeBracket | undefined =
    ageRaw && VALID_AGE_BRACKET.has(ageRaw) ? (ageRaw as RetirementAgeBracket) : undefined;
  const mandatoryRothCatchup =
    params.get('rothc') === '1' && Boolean(ageBracket && ageBracket !== 'under50');

  const k401 = parseBoundedNumber(params.get('k401'), 0, 100_000);
  if (k401 !== undefined) {
    patch.retirement401k403b = {
      annualContribution: k401,
      ytdAmount: 0,
      ...(ageBracket ? { ageBracket } : {}),
      ...(mandatoryRothCatchup ? { mandatoryRothCatchup: true } : {}),
    };
  }

  const k401Percent = parseBoundedNumber(params.get('k401p'), 0, 100);

  const k457 = parseBoundedNumber(params.get('k457'), 0, 100_000);
  if (k457 !== undefined) {
    patch.retirement457b = {
      annualContribution: k457,
      ytdAmount: 0,
      ...(ageBracket ? { ageBracket } : {}),
    };
  }

  const post = parseBoundedNumber(params.get('post'), 0, 500_000);
  if (post !== undefined) patch.postTaxDeductionsAnnual = post;

  const w4s2 = params.get('w4s2') === '1';
  const w4s3 = parseBoundedNumber(params.get('w4s3'), 0, 100_000);
  const w4s4a = parseBoundedNumber(params.get('w4s4a'), 0, 5_000_000);
  const w4s4b = parseBoundedNumber(params.get('w4s4b'), 0, 5_000_000);
  const w4s4c = parseBoundedNumber(params.get('w4s4c'), 0, 50_000);
  if (
    params.has('w4s2') ||
    w4s3 !== undefined ||
    w4s4a !== undefined ||
    w4s4b !== undefined ||
    w4s4c !== undefined
  ) {
    patch.w4 = {
      step2MultipleJobs: w4s2,
      step3DependentsCredit: w4s3 ?? 0,
      step4aOtherIncome: w4s4a ?? 0,
      step4bDeductions: w4s4b ?? 0,
      step4cExtraWithholdingPerPeriod: w4s4c ?? 0,
    };
  }

  const yss = parseBoundedNumber(params.get('yss'), 0, 50_000_000);
  const ymed = parseBoundedNumber(params.get('ymed'), 0, 50_000_000);
  const yssw = parseBoundedNumber(params.get('yssw'), 0, 500_000);
  const ymedw = parseBoundedNumber(params.get('ymedw'), 0, 2_000_000);
  const yall = parseBoundedNumber(params.get('yall'), 0, 50_000_000);
  const maxRemPeriods = getPeriodsPerYear(patch.payFrequency ?? 'biweekly');
  const yrem = parseBoundedNumber(params.get('yrem'), 0, maxRemPeriods);
  const yfed = parseBoundedNumber(params.get('yfed'), 0, 25_000_000);
  const yst = parseBoundedNumber(params.get('yst'), 0, 10_000_000);
  const hasYtdParams =
    yss !== undefined ||
    ymed !== undefined ||
    yssw !== undefined ||
    ymedw !== undefined ||
    yall !== undefined ||
    yrem !== undefined ||
    yfed !== undefined ||
    yst !== undefined;
  if (hasYtdParams) {
    patch.ytd = {
      ytdEmployerSsTaxableWages: yss ?? 0,
      ytdEmployerMedicareTaxableWages: ymed ?? 0,
      ytdEmployerSsWithheld: yssw ?? 0,
      ytdEmployerMedicareWithheld: ymedw ?? 0,
      ytdAllEmployersGrossTaxableIncome: yall ?? 0,
      ...(yrem !== undefined ? { remainingPayPeriods: Math.round(yrem) } : {}),
      ytdFedWithheld: yfed ?? 0,
      ytdStateWithheld: yst ?? 0,
      ytdBonusWages: 0,
    };
  }

  const obbot = parseBoundedNumber(params.get('obbot'), 0, 25_000);
  if (obbot !== undefined) patch.obbbaOvertimeDeduction = obbot;

  const obbtip = parseBoundedNumber(params.get('obbtip'), 0, 25_000);
  if (obbtip !== undefined) patch.obbbaTipDeduction = obbtip;

  if (hasValidDate && dtRaw) {
    patch.payDate = hasExplicitYear ? `${taxYear}${dtRaw.slice(4)}` : dtRaw;
  } else if (patch.taxYear) {
    patch.payDate = patch.taxYear === 2027 ? '2027-02-15' : '2026-07-15';
  }

  const engRaw = params.get('eng');
  const engineMode: EngineMode | undefined =
    engRaw === 'withholding' || engRaw === 'annual' ? engRaw : undefined;

  const modeRaw = params.get('mode');
  const workbenchMode: 'stub' | 'verify' | 'reverse' | undefined =
    modeRaw === 'verify' || modeRaw === 'reverse' || modeRaw === 'stub' ? modeRaw : undefined;

  const targetNetAmount = parseBoundedNumber(params.get('tnet'), 0, 50_000_000);
  const tbasRaw = params.get('tbas');
  const targetBasis: 'annual' | 'period' | undefined =
    tbasRaw === 'period' || tbasRaw === 'annual' ? tbasRaw : undefined;

  const hasAdvancedParams =
    Boolean(patch.w4) ||
    Boolean(patch.workStateCode) ||
    hasYtdParams ||
    (obbot ?? 0) > 0 ||
    (obbtip ?? 0) > 0 ||
    (k457 ?? 0) > 0 ||
    (post ?? 0) > 0 ||
    mandatoryRothCatchup ||
    (ageBracket !== undefined && ageBracket !== 'under50');

  return {
    hasParams: true,
    hasAdvancedParams,
    engineMode,
    workbenchMode,
    targetNetAmount,
    targetBasis,
    k401Percent,
    ageBracket,
    mandatoryRothCatchup,
    patch,
  };
}

/**
 * Computes the URL query string when switching workbench modes.
 * If the current URL already contains scenario query parameters (from Share or a deep link),
 * re-encodes the live workbench inputs so stale parameters (and reverse-only tnet/tbas) never linger.
 */
export function resolveModeSwitchSearch(
  currentSearch: string,
  nextMode: 'stub' | 'verify' | 'reverse',
  input: PaycheckInput,
  engineMode: EngineMode,
  fallbackStateCode: StateCode,
  options?: EncodeWorkbenchOptions
): string {
  const decoded = decodeWorkbenchQuery(currentSearch, fallbackStateCode);
  if (decoded.hasParams) {
    return encodeWorkbenchQuery(input, engineMode, nextMode, {
      ...options,
      targetNetAmount: nextMode === 'reverse' ? options?.targetNetAmount : undefined,
      targetBasis: nextMode === 'reverse' ? options?.targetBasis : undefined,
    });
  }
  return nextMode === 'stub' ? '' : `?mode=${nextMode}`;
}
