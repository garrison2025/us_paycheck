import { shareScenario, readScenario, scenarioFragment } from '../lib/privateLink';
import { AlertTriangle, ArrowRight, Check, CheckCircle2, Download, Link2 } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { SlidingSwitch } from '../components/SlidingSwitch';
import { formatCurrency } from '../lib/calc/helpers';
import {
  calculateOvertimeDeduction,
  calculateTipDeduction,
  canCarryTipsToW2Workbench,
} from '../lib/calc/obbba';
import {
  RuleUnavailablePanel,
  useRuleManifestScope,
} from '../lib/maintenance/manifestGuard';
import { getAllStates, getStateRules } from '../lib/tax/states';
import type { FilingStatus, StateCode, SupportedTaxYear } from '../lib/tax/types';

interface PolicyPageProps {
  searchQuery?: string;
  navSyncNonce?: number;
  onNavigate: (path: string) => void;
}

const INPUT_CLASS =
  'w-full px-3 py-2 bg-white border border-[#D4D4CC] rounded-[3px] text-sm text-[#0B0D0E] focus:outline-none focus:ring-1 focus:ring-[#0B0D0E] focus:border-[#0B0D0E]';

const VALID_FILING = new Set<string>(['single', 'mfj', 'mfs', 'hoh']);
const VALID_STATES = new Set<string>(getAllStates(2027).map((s) => s.code));
const VALID_OT_MODES = new Set<string>(['box12_tt', 'total_1_5x', 'total_2_0x']);

export function readInitialOvertimeParams(search = '') {
  const defaults = {
    taxYear: 2027 as SupportedTaxYear,
    filingStatus: 'single' as FilingStatus,
    stateCode: 'TX' as StateCode,
    magi: 90000,
    isFlsaEligible: true,
    inputMode: 'total_1_5x' as 'box12_tt' | 'total_1_5x' | 'total_2_0x',
    amountEntered: 15000,
  };
  if (!search) return defaults;
  const p = new URLSearchParams(search);
  const num = (key: string, fallback: number, max: number) => {
    const raw = p.get(key);
    if (raw === null || raw.trim() === '') return fallback;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.min(max, n) : fallback;
  };
  const stRaw = p.get('st')?.toUpperCase();
  const fsRaw = p.get('fs');
  const modeRaw = p.get('om');
  return {
    taxYear: (p.get('y') === '2026' ? 2026 : 2027) as SupportedTaxYear,
    filingStatus: (fsRaw && VALID_FILING.has(fsRaw) ? fsRaw : defaults.filingStatus) as FilingStatus,
    stateCode: (stRaw && VALID_STATES.has(stRaw) ? stRaw : defaults.stateCode) as StateCode,
    magi: num('magi', defaults.magi, 50_000_000),
    isFlsaEligible: p.get('flsa') !== '0',
    inputMode: (modeRaw && VALID_OT_MODES.has(modeRaw) ? modeRaw : defaults.inputMode) as
      | 'box12_tt'
      | 'total_1_5x'
      | 'total_2_0x',
    amountEntered: num('amt', defaults.amountEntered, 5_000_000),
  };
}

export function OvertimeTaxPage({ searchQuery, navSyncNonce = 0, onNavigate }: PolicyPageProps) {
  const effectiveSearch =
    searchQuery !== undefined
      ? searchQuery
      : typeof window !== 'undefined'
        ? readScenario()
        : '';

  const initial = useMemo(() => readInitialOvertimeParams(effectiveSearch), []);
  const [taxYear, setTaxYear] = useState<SupportedTaxYear>(initial.taxYear);
  const [filingStatus, setFilingStatus] = useState<FilingStatus>(initial.filingStatus);
  const [stateCode, setStateCode] = useState<StateCode>(initial.stateCode);
  const [magi, setMagi] = useState<number>(initial.magi);
  const [isFlsaEligible, setIsFlsaEligible] = useState<boolean>(initial.isFlsaEligible);
  const [inputMode, setInputMode] = useState<'box12_tt' | 'total_1_5x' | 'total_2_0x'>(
    initial.inputMode
  );
  const [amountEntered, setAmountEntered] = useState<number>(initial.amountEntered);
  const [copiedLink, setCopiedLink] = useState(false);

  const prevNavRef = useRef({ search: effectiveSearch, nonce: navSyncNonce });
  useEffect(() => {
    const prev = prevNavRef.current;
    if (prev.search === effectiveSearch && prev.nonce === navSyncNonce) return;
    prevNavRef.current = { search: effectiveSearch, nonce: navSyncNonce };
    const next = readInitialOvertimeParams(effectiveSearch);
    setTaxYear(next.taxYear);
    setFilingStatus(next.filingStatus);
    setStateCode(next.stateCode);
    setMagi(next.magi);
    setIsFlsaEligible(next.isFlsaEligible);
    setInputMode(next.inputMode);
    setAmountEntered(next.amountEntered);
  }, [effectiveSearch, navSyncNonce]);

  const states = getAllStates(taxYear);

  const result = useMemo(
    () =>
      calculateOvertimeDeduction({
        taxYear,
        filingStatus,
        stateCode,
        magi,
        isFlsaSection7Eligible: isFlsaEligible,
        inputMode,
        amountEntered,
      }),
    [taxYear, filingStatus, stateCode, magi, isFlsaEligible, inputMode, amountEntered]
  );

  const handleShareOvertimeLink = () => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams();
    p.set('y', String(taxYear));
    p.set('fs', filingStatus);
    p.set('st', stateCode);
    p.set('magi', String(Math.round(magi)));
    p.set('om', inputMode);
    p.set('amt', String(Math.round(amountEntered)));
    if (!isFlsaEligible) p.set('flsa', '0');
    const query = `?${p.toString()}`;
    const fullUrl = shareScenario(query);
    if (!fullUrl) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(fullUrl).catch(() => {});
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const scopeAccess = useRuleManifestScope({
    jurisdiction: stateCode,
    taxYear,
    payDate: taxYear === 2027 ? '2027-02-15' : '2026-07-15',
  });

  const handleExportOvertimeCsv = async () => {
    if (scopeAccess.blocked || !(await scopeAccess.revalidate())) return;
    const rows: Array<[string, string]> = [
      ['OBBBA Overtime Metric', 'Value'],
      ['Tax Year', String(taxYear)],
      ['Filing Status', filingStatus.toUpperCase()],
      ['State', stateCode],
      ['Annual MAGI ($)', magi.toFixed(2)],
      ['Input Mode', inputMode],
      ['Amount Entered ($)', amountEntered.toFixed(2)],
      ['Qualified FLSA 0.5x Premium ($)', result.qualifiedOvertimeHalfPremium.toFixed(2)],
      ['Statutory Annual Cap ($)', result.statutoryCap.toFixed(2)],
      ['MAGI Phase-Out Reduction ($)', (-result.phaseoutReductionAmount).toFixed(2)],
      ['Allowable Schedule 1-A Deduction ($)', result.allowableFederalDeduction.toFixed(2)],
      ['Estimated Federal Tax Savings ($)', result.estimatedFederalTaxSavings.toFixed(2)],
      ['Estimated State Tax Savings ($)', result.estimatedStateTaxSavings.toFixed(2)],
      ['Estimated Total Tax Savings ($)', result.estimatedTotalTaxSavings.toFixed(2)],
      ['FICA Tax Still Withheld ($)', result.ficaTaxOnOvertime.toFixed(2)],
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `overtime-tax-${taxYear}-${stateCode.toLowerCase()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-[#D4D4CC] flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
            [ mod. 01 — No Tax on Overtime · IRS Notice 2025-69 · Schedule 1-A · IRC § 225 ]
          </p>
          <h1 className="font-blueprint text-3xl sm:text-[40px] font-bold tracking-[-0.03em] text-[#0B0D0E] leading-tight">
            Overtime Tax Calculator ({taxYear}) — No Tax on Overtime
          </h1>
          <p className="text-sm text-[#4D5154] leading-relaxed">
            Calculate your qualified FLSA 0.5× overtime premium (W-2 Box 12 Code TT or 1.5×/2.0× pay), Schedule 1-A MAGI phase-out, FICA withholding, and state conformity.
          </p>
        </div>
        <SlidingSwitch<'overtime' | 'tips'>
          ariaLabel="OBBBA Policy Calculator"
          controlRole="tablist"
          tone="obsidian"
          className="min-w-[248px]"
          value="overtime"
          onChange={(next) => {
            if (next === 'tips') onNavigate('/tip-tax-calculator/');
          }}
          options={[
            { value: 'overtime', label: 'Overtime Tax' },
            { value: 'tips', label: 'No Tax on Tips' },
          ]}
        />
      </div>

      <div className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
        <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 font-mono text-[11px] text-[#54585A]">
          <span>[ fig. 01 — qualified FLSA 0.5× premium solver ]</span>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Overtime scenario presets">
            {[
              {
                label: 'Single $15K (1.5×)',
                apply: () => {
                  setFilingStatus('single');
                  setStateCode('GA');
                  setMagi(90000);
                  setInputMode('total_1_5x');
                  setAmountEntered(15000);
                  setIsFlsaEligible(true);
                },
              },
              {
                label: 'MFJ $24K Box TT',
                apply: () => {
                  setFilingStatus('mfj');
                  setStateCode('TX');
                  setMagi(165000);
                  setInputMode('box12_tt');
                  setAmountEntered(24000);
                  setIsFlsaEligible(true);
                },
              },
              {
                label: 'MAGI Phase-Out ($185K)',
                apply: () => {
                  setFilingStatus('single');
                  setStateCode('CA');
                  setMagi(185000);
                  setInputMode('box12_tt');
                  setAmountEntered(12000);
                  setIsFlsaEligible(true);
                },
              },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={preset.apply}
                className="warp-btn-press px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-white hover:border-[#0B0D0E] text-[#0B0D0E] text-[10px] font-medium cursor-pointer whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleShareOvertimeLink}
              aria-label="Copy shareable overtime scenario link"
              className="warp-btn-press inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-white hover:border-[#0B0D0E] text-[#0B0D0E] text-[10px] font-medium cursor-pointer whitespace-nowrap"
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
            {!scopeAccess.blocked && (
              <button
                type="button"
                onClick={() => void handleExportOvertimeCsv()}
                aria-label="Export overtime tax breakdown as CSV"
                className="warp-btn-press inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-white hover:border-[#0B0D0E] text-[#0B0D0E] text-[10px] font-medium cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3 h-3 text-[#54585A]" />
                <span>CSV</span>
              </button>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#D4D4CC]">
          <div className="lg:col-span-5 bg-[#FCFCFA] p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Tax Year
                </span>
                <SlidingSwitch<SupportedTaxYear>
                  ariaLabel="Overtime Tax Year"
                  controlRole="group"
                  tone="obsidian"
                  className="w-full"
                  value={taxYear}
                  onChange={setTaxYear}
                  options={[
                    { value: 2026, label: '2026 archive' },
                    { value: 2027, label: '2027' },
                  ]}
                />
              </div>
              <div>
                <label htmlFor="ot-filing" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Filing Status
                </label>
                <select
                  id="ot-filing"
                  value={filingStatus}
                  onChange={(e) => setFilingStatus(e.target.value as FilingStatus)}
                  className={INPUT_CLASS}
                >
                  <option value="single">Single ($12,500 cap)</option>
                  <option value="mfj">Married Filing Jointly ($25,000 cap)</option>
                  <option value="hoh">Head of Household ($12,500 cap)</option>
                  <option value="mfs">Married Filing Separately (Ineligible)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ot-state" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  State (Conformity)
                </label>
                <select
                  id="ot-state"
                  value={stateCode}
                  onChange={(e) => setStateCode(e.target.value as StateCode)}
                  className={INPUT_CLASS}
                >
                  {states.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ot-magi" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Annual MAGI ($)
                </label>
                <input
                  id="ot-magi"
                  type="number"
                  min={0}
                  step={5000}
                  value={magi}
                  onChange={(e) => setMagi(Math.max(0, Number(e.target.value) || 0))}
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-4 border-t border-[#E5E5DF]">
              <label htmlFor="ot-input-mode" className="block font-mono text-[11px] uppercase text-[#54585A]">
                Overtime Amount Source
              </label>
              <select
                id="ot-input-mode"
                value={inputMode}
                onChange={(e) => setInputMode(e.target.value as typeof inputMode)}
                className={INPUT_CLASS}
              >
                <option value="total_1_5x">Total 1.5× Overtime Pay (Qualified = ÷ 3)</option>
                <option value="total_2_0x">Total 2.0× Overtime Pay (Qualified = ÷ 4)</option>
                <option value="box12_tt">Direct W-2 Box 12 Code TT Qualified Premium</option>
              </select>

              <label htmlFor="ot-amount" className="block font-mono text-[11px] uppercase text-[#54585A] pt-1">
                {inputMode === 'box12_tt' ? 'W-2 Box 12 Code TT Amount ($)' : 'Total Overtime Wages Paid ($)'}
              </label>
              <input
                id="ot-amount"
                type="number"
                min={0}
                step={500}
                value={amountEntered}
                onChange={(e) => setAmountEntered(Math.max(0, Number(e.target.value) || 0))}
                className={`${INPUT_CLASS} font-mono text-base font-semibold tabular-nums`}
              />
            </div>

            <div className="pt-4 border-t border-[#E5E5DF]">
              <label className="flex items-start gap-2.5 text-sm text-[#2B3033] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFlsaEligible}
                  onChange={(e) => setIsFlsaEligible(e.target.checked)}
                  className="mt-1 rounded-[2px] border-[#D4D4CC] accent-[#0B0D0E]"
                />
                <span>
                  <strong>FLSA Section 7 Eligible:</strong> Overtime is statutorily required time-and-a-half pay for a non-exempt employee (not voluntary shift differentials or exempt bonuses).
                </span>
              </label>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white p-6 space-y-6">
            {scopeAccess.blocked ? (
              <RuleUnavailablePanel
                access={scopeAccess}
                scopeLabel={`${stateCode} · ${taxYear}`}
                onSwitchTo2026={taxYear === 2027 ? () => setTaxYear(2026) : undefined}
              />
            ) : (
              <>
            {!result.eligible && (
              <div className="p-4 rounded-[3px] bg-[#FEF9EE] border border-[#E6B85C] flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#7C4706]">Not Eligible for Federal Deduction ($0)</p>
                  <p className="text-sm text-[#7C4706]/90">{result.ineligibilityReason}</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pb-5 border-b border-[#ECECE6]">
              <div className="rounded-[3px] bg-[#0B0D0E] text-white p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#9BA1A6]">
                  Allowable Deduction
                </p>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#C4F82A] tabular-nums mt-1.5">
                  <AnimatedNumber
                    data-testid="ot-allowable"
                    value={result.allowableFederalDeduction}
                    format={formatCurrency}
                    duration={190}
                  />
                </p>
              </div>
              <div className="rounded-[3px] bg-[#F7F7F3] border border-[#D4D4CC] p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#54585A]">
                  {result.stateConforms && result.estimatedStateTaxSavings > 0
                    ? `Est. Fed + ${stateCode} Savings`
                    : 'Est. Federal Savings'}
                </p>
                <p
                  data-testid="ot-total-savings"
                  className="font-mono text-2xl font-semibold text-[#0B0D0E] tabular-nums mt-1.5"
                >
                  <AnimatedNumber
                    value={
                      result.stateConforms && result.estimatedStateTaxSavings > 0
                        ? result.estimatedTotalTaxSavings
                        : result.estimatedFederalTaxSavings
                    }
                    format={formatCurrency}
                    duration={190}
                  />
                </p>
                {result.stateConforms && result.estimatedStateTaxSavings > 0 && (
                  <p className="font-mono text-[10px] text-[#3F5900] mt-1 tabular-nums">
                    Fed {formatCurrency(result.estimatedFederalTaxSavings)} + {stateCode}{' '}
                    {formatCurrency(result.estimatedStateTaxSavings)}
                  </p>
                )}
              </div>
              <div className="rounded-[3px] bg-[#F7F7F3] border border-[#D4D4CC] p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#54585A]">
                  FICA Still Withheld
                </p>
                <p
                  data-testid="ot-fica-withheld"
                  className="font-mono text-2xl font-semibold text-[#0B0D0E] tabular-nums mt-1.5"
                >
                  <AnimatedNumber
                    value={result.ficaTaxOnOvertime}
                    format={formatCurrency}
                    duration={190}
                  />
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#54585A]">
                Schedule 1-A Qualified Overtime Deduction Breakdown
              </h2>
              <table className="w-full text-sm border-collapse">
              <tbody className="divide-y divide-[#ECECE6]">
                <tr>
                  <td className="py-2.5 text-[#4D5154]">Qualified 0.5× FLSA Premium (W-2 Box 12 Code TT)</td>
                  <td className="py-2.5 text-right font-mono font-medium text-[#0B0D0E] tabular-nums">
                    {formatCurrency(result.qualifiedOvertimeHalfPremium)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[#4D5154]">Statutory Annual Cap ({filingStatus.toUpperCase()})</td>
                  <td className="py-2.5 text-right font-mono text-[#0B0D0E] tabular-nums">
                    {formatCurrency(result.statutoryCap)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[#4D5154]">
                    MAGI Phase-Out Reduction ($100 per $1,000 over {formatCurrency(result.magiThreshold)})
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-[#B45309]">
                    -{formatCurrency(result.phaseoutReductionAmount)} ({result.phaseoutReductionSteps} steps)
                  </td>
                </tr>
                <tr className="font-semibold text-[#0B0D0E] bg-[#F7F7F3] border-t-2 border-[#0B0D0E]">
                  <td className="py-3 pl-2.5">Final Allowable Schedule 1-A Deduction</td>
                  <td className="py-3 pr-2.5 text-right font-mono tabular-nums text-[#0B0D0E]">
                    {formatCurrency(result.allowableFederalDeduction)}
                  </td>
                </tr>
              </tbody>
            </table>
            </div>

            <div className="p-4 rounded-[3px] bg-[#F7F7F3] border border-[#D4D4CC] space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#0B0D0E]">
                  Layer 4 State Conformity Check ({stateCode})
                </p>
                <span
                  className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${
                    result.stateConforms
                      ? 'text-[#3F5900]'
                      : getStateRules(stateCode, taxYear).taxType === 'none'
                        ? 'text-[#54585A]'
                        : 'text-[#B45309]'
                  }`}
                >
                  {result.stateConforms
                    ? 'CONFORMS'
                    : getStateRules(stateCode, taxYear).taxType === 'none'
                      ? 'NO STATE INCOME TAX'
                      : 'NON-CONFORMING'}
                </span>
              </div>
              <p className="text-xs text-[#2B3033] leading-relaxed">{result.stateConformityNote}</p>
              <p className="text-xs text-[#54585A]">
                Important: OBBBA overtime relief reduces federal income tax at filing time; Social Security (6.2% up to wage base) and Medicare (1.45% + 0.9% Additional Medicare above threshold) remain unchanged on every paycheck.
              </p>
            </div>

            {result.eligible && result.allowableFederalDeduction > 0 && (
              <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-[11px] text-[#54585A]">
                  Carry {formatCurrency(result.allowableFederalDeduction)} Schedule 1-A deduction into your {stateCode} Annual Tax workbench:
                </span>
                <button
                  type="button"
                  data-testid="ot-apply-to-workbench"
                  onClick={() =>
                    onNavigate(
                      `/${scenarioFragment(`?y=${taxYear}&st=${stateCode}&fs=${filingStatus}&sal=${Math.round(magi)}&s125=0&k401=0&eng=annual&obbot=${Math.round(result.prePhaseoutDeduction)}`)}`
                    )
                  }
                  className="warp-btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-[3px] bg-[#0B0D0E] text-[#C4F82A] hover:bg-[#1C2023] font-mono text-xs font-medium cursor-pointer"
                >
                  <span>Apply to Paycheck Calculator</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Independently Written OBBBA Overtime Tax Guide */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] p-6 space-y-5">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
            [ guide — irc § 225 qualified overtime deduction &amp; state conformity ]
          </p>
          <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
            How the 2027 &ldquo;No Tax on Overtime&rdquo; Deduction Actually Works
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-[#2B3033] leading-relaxed">
          <div className="space-y-3">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Only the Extra 0.5× FLSA Premium Qualifies—Not Total Overtime Pay
            </h3>
            <p>
              Under IRC § 225 and IRS Notice 2025-69, the deduction covers strictly the statutorily required FLSA Section 7 overtime premium (the &ldquo;half&rdquo; in time-and-a-half). If you earn $30/hr regular and $45/hr overtime, only the extra $15/hr qualifies—exactly <strong>one-third (÷ 3)</strong> of total 1.5× overtime wages, or <strong>one-quarter (÷ 4)</strong> of 2.0× double-time wages. Employers report this exact figure in <strong>W-2 Box 12 Code TT</strong>.
            </p>
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Why Your Weekly Paycheck Still Withholds Federal Tax &amp; FICA
            </h3>
            <p>
              The overtime deduction is claimed at filing time on <strong>Form 1040 Schedule 1-A</strong> (available whether you take the standard deduction or itemize). It does <em>not</em> eliminate 6.2% Social Security or 1.45% Medicare withholding on overtime hours, and married couples must file jointly—Married Filing Separately returns are statutorily ineligible.
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              State Conformity: Why CA, NY, GA, NJ &amp; PA Still Tax Overtime
            </h3>
            <p>
              Federal OBBBA deductions do not automatically flow through to state income taxes. Rolling-conformity states starting from Federal Taxable Income (such as Colorado, North Dakota, and Oregon, subject to legislative decoupling) may recognize part or all of the deduction, whereas fixed-date or decoupled states—including <strong>California, New York, Georgia, New Jersey, Pennsylvania, Illinois, and Massachusetts</strong>—continue taxing 100% of overtime wages at state rates.
            </p>
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              MAGI Phase-Out &amp; Exempt-Employee Exclusions
            </h3>
            <p>
              The $12,500 Single ($25,000 MFJ) cap phases down by $100 for every $1,000 (or fraction thereof) of MAGI above $150,000 Single / $300,000 MFJ—reaching $0 at $275,000 Single / $550,000 MFJ. Salaried FLSA-exempt employees receiving discretionary shift bonuses or weekend stipends do not qualify.
            </p>
          </div>
        </div>
      </section>

      <nav
        aria-label="Related paycheck and conformity tools"
        className="bg-white border border-[#D4D4CC] rounded-[4px] p-4 flex flex-wrap items-center justify-between gap-3"
      >
        <span className="font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
          [ related modules &amp; state conformity ]
        </span>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono">
          {[
            { label: 'Georgia Paycheck Estimator (Non-Conforming)', href: '/paycheck-calculator/georgia/' },
            { label: 'Colorado Paycheck Calculator (Conforming)', href: '/paycheck-calculator/colorado/' },
            { label: 'No Tax on Tips Calculator', href: '/tip-tax-calculator/' },
            { label: 'Bonus Tax Calculator', href: '/bonus-tax-calculator/' },
            { label: 'US Paycheck Calculator', href: '/' },
            { label: '2027 IRS Tax Tables', href: '/methodology/' },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onNavigate(link.href);
              }}
              className="inline-flex items-center gap-1 text-[#0B0D0E] hover:underline underline-offset-4"
            >
              {link.label} <ArrowRight className="w-3 h-3" />
            </a>
          ))}
        </div>
      </nav>
    </div>
  );
}

export function readInitialTipParams(search = '') {
  const defaults = {
    taxYear: 2027 as SupportedTaxYear,
    filingStatus: 'mfj' as FilingStatus,
    stateCode: 'NV' as StateCode,
    magi: 120000,
    reportedTips: 20000,
    isQualifiedOccupation: true,
    isVoluntaryTips: true,
    isSelfEmployed: false,
    selfEmployedNetIncome: 45000,
  };
  if (!search) return defaults;
  const p = new URLSearchParams(search);
  const num = (key: string, fallback: number, max: number) => {
    const raw = p.get(key);
    if (raw === null || raw.trim() === '') return fallback;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.min(max, n) : fallback;
  };
  const stRaw = p.get('st')?.toUpperCase();
  const fsRaw = p.get('fs');
  return {
    taxYear: (p.get('y') === '2026' ? 2026 : 2027) as SupportedTaxYear,
    filingStatus: (fsRaw && VALID_FILING.has(fsRaw) ? fsRaw : defaults.filingStatus) as FilingStatus,
    stateCode: (stRaw && VALID_STATES.has(stRaw) ? stRaw : defaults.stateCode) as StateCode,
    magi: num('magi', defaults.magi, 50_000_000),
    reportedTips: num('tips', defaults.reportedTips, 5_000_000),
    isQualifiedOccupation: p.get('occ') !== '0',
    isVoluntaryTips: p.get('vol') !== '0',
    isSelfEmployed: p.get('se') === '1',
    selfEmployedNetIncome: num('senet', defaults.selfEmployedNetIncome, 5_000_000),
  };
}

export function TipTaxPage({ searchQuery, navSyncNonce = 0, onNavigate }: PolicyPageProps) {
  const effectiveSearch =
    searchQuery !== undefined
      ? searchQuery
      : typeof window !== 'undefined'
        ? readScenario()
        : '';

  const initial = useMemo(() => readInitialTipParams(effectiveSearch), []);
  const [taxYear, setTaxYear] = useState<SupportedTaxYear>(initial.taxYear);
  const [filingStatus, setFilingStatus] = useState<FilingStatus>(initial.filingStatus);
  const [stateCode, setStateCode] = useState<StateCode>(initial.stateCode);
  const [magi, setMagi] = useState<number>(initial.magi);
  const [reportedTips, setReportedTips] = useState<number>(initial.reportedTips);
  const [isQualifiedOccupation, setIsQualifiedOccupation] = useState<boolean>(
    initial.isQualifiedOccupation
  );
  const [isVoluntaryTips, setIsVoluntaryTips] = useState<boolean>(initial.isVoluntaryTips);
  const [isSelfEmployed, setIsSelfEmployed] = useState<boolean>(initial.isSelfEmployed);
  const [selfEmployedNetIncome, setSelfEmployedNetIncome] = useState<number>(
    initial.selfEmployedNetIncome
  );
  const [copiedLink, setCopiedLink] = useState(false);

  const prevNavRef = useRef({ search: effectiveSearch, nonce: navSyncNonce });
  useEffect(() => {
    const prev = prevNavRef.current;
    if (prev.search === effectiveSearch && prev.nonce === navSyncNonce) return;
    prevNavRef.current = { search: effectiveSearch, nonce: navSyncNonce };
    const next = readInitialTipParams(effectiveSearch);
    setTaxYear(next.taxYear);
    setFilingStatus(next.filingStatus);
    setStateCode(next.stateCode);
    setMagi(next.magi);
    setReportedTips(next.reportedTips);
    setIsQualifiedOccupation(next.isQualifiedOccupation);
    setIsVoluntaryTips(next.isVoluntaryTips);
    setIsSelfEmployed(next.isSelfEmployed);
    setSelfEmployedNetIncome(next.selfEmployedNetIncome);
  }, [effectiveSearch, navSyncNonce]);

  const states = getAllStates(taxYear);

  const result = useMemo(
    () =>
      calculateTipDeduction({
        taxYear,
        filingStatus,
        stateCode,
        magi,
        reportedVoluntaryTips: reportedTips,
        isQualifiedOccupation,
        isVoluntaryTipsConfirmed: isVoluntaryTips,
        isSelfEmployed,
        selfEmployedNetBusinessIncome: selfEmployedNetIncome,
      }),
    [
      taxYear,
      filingStatus,
      stateCode,
      magi,
      reportedTips,
      isQualifiedOccupation,
      isVoluntaryTips,
      isSelfEmployed,
      selfEmployedNetIncome,
    ]
  );

  const handleShareTipLink = () => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams();
    p.set('y', String(taxYear));
    p.set('fs', filingStatus);
    p.set('st', stateCode);
    p.set('magi', String(Math.round(magi)));
    p.set('tips', String(Math.round(reportedTips)));
    if (!isQualifiedOccupation) p.set('occ', '0');
    if (!isVoluntaryTips) p.set('vol', '0');
    if (isSelfEmployed) {
      p.set('se', '1');
      p.set('senet', String(Math.round(selfEmployedNetIncome)));
    }
    const query = `?${p.toString()}`;
    const fullUrl = shareScenario(query);
    if (!fullUrl) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(fullUrl).catch(() => {});
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const scopeAccess = useRuleManifestScope({
    jurisdiction: stateCode,
    taxYear,
    payDate: taxYear === 2027 ? '2027-02-15' : '2026-07-15',
  });

  const handleExportTipCsv = async () => {
    if (scopeAccess.blocked || !(await scopeAccess.revalidate())) return;
    const rows: Array<[string, string]> = [
      ['OBBBA Tip Tax Metric', 'Value'],
      ['Tax Year', String(taxYear)],
      ['Filing Status', filingStatus.toUpperCase()],
      ['State', stateCode],
      ['Annual MAGI ($)', magi.toFixed(2)],
      ['Reported Voluntary Tips ($)', reportedTips.toFixed(2)],
      ['Self-Employed Mode', isSelfEmployed ? 'Yes (Schedule C)' : 'No (W-2)'],
      ['Statutory Annual Cap ($)', result.statutoryCap.toFixed(2)],
      ['MAGI Phase-Out Reduction ($)', (-result.phaseoutReductionAmount).toFixed(2)],
      ['Allowable Schedule 1-A Tip Deduction ($)', result.allowableFederalDeduction.toFixed(2)],
      ['Estimated Federal Tax Savings ($)', result.estimatedFederalTaxSavings.toFixed(2)],
      ['Estimated State Tax Savings ($)', result.estimatedStateTaxSavings.toFixed(2)],
      ['Estimated Total Tax Savings ($)', result.estimatedTotalTaxSavings.toFixed(2)],
      [isSelfEmployed ? 'SE Tax Still Owed ($)' : 'FICA Tax Still Owed ($)', result.ficaTaxOnTips.toFixed(2)],
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tip-tax-${taxYear}-${stateCode.toLowerCase()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-[#D4D4CC] flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
            [ mod. 02 — IRS Final Regulations · Schedule 1-A · $25,000 Annual Cap ]
          </p>
          <h1 className="font-blueprint text-3xl sm:text-[40px] font-bold tracking-[-0.03em] text-[#0B0D0E] leading-tight">
            No Tax on Tips Calculator ({taxYear}) — OBBBA Tip Deduction
          </h1>
          <p className="text-sm text-[#4D5154] leading-relaxed">
            Use this tip tax calculator to estimate federal Schedule 1-A savings on qualified voluntary tips up to the $25,000 annual cap, MAGI phase-out, FICA payroll tax, and 50-state + DC conformity.
          </p>
        </div>
        <SlidingSwitch<'overtime' | 'tips'>
          ariaLabel="OBBBA Policy Calculator"
          controlRole="tablist"
          tone="obsidian"
          className="min-w-[248px]"
          value="tips"
          onChange={(next) => {
            if (next === 'overtime') onNavigate('/overtime-tax-calculator/');
          }}
          options={[
            { value: 'overtime', label: 'Overtime Tax' },
            { value: 'tips', label: 'No Tax on Tips' },
          ]}
        />
      </div>

      <div className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
        <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 font-mono text-[11px] text-[#54585A]">
          <span>[ fig. 01 — qualified voluntary tip deduction solver ]</span>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Tip scenario presets">
            {[
              {
                label: 'Server $20K (NV)',
                apply: () => {
                  setFilingStatus('mfj');
                  setStateCode('NV');
                  setMagi(120000);
                  setReportedTips(20000);
                  setIsQualifiedOccupation(true);
                  setIsVoluntaryTips(true);
                  setIsSelfEmployed(false);
                },
              },
              {
                label: 'Stylist (Schedule C)',
                apply: () => {
                  setFilingStatus('single');
                  setStateCode('FL');
                  setMagi(72000);
                  setReportedTips(18000);
                  setIsQualifiedOccupation(true);
                  setIsVoluntaryTips(true);
                  setIsSelfEmployed(true);
                  setSelfEmployedNetIncome(14000);
                },
              },
              {
                label: 'MAGI Phase-Out ($185K)',
                apply: () => {
                  setFilingStatus('single');
                  setStateCode('NY');
                  setMagi(185000);
                  setReportedTips(25000);
                  setIsQualifiedOccupation(true);
                  setIsVoluntaryTips(true);
                  setIsSelfEmployed(false);
                },
              },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={preset.apply}
                className="warp-btn-press px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-white hover:border-[#0B0D0E] text-[#0B0D0E] text-[10px] font-medium cursor-pointer whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleShareTipLink}
              aria-label="Copy shareable tip scenario link"
              className="warp-btn-press inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-white hover:border-[#0B0D0E] text-[#0B0D0E] text-[10px] font-medium cursor-pointer whitespace-nowrap"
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
            {!scopeAccess.blocked && (
              <button
                type="button"
                onClick={() => void handleExportTipCsv()}
                aria-label="Export tip tax breakdown as CSV"
                className="warp-btn-press inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-white hover:border-[#0B0D0E] text-[#0B0D0E] text-[10px] font-medium cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3 h-3 text-[#54585A]" />
                <span>CSV</span>
              </button>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#D4D4CC]">
          <div className="lg:col-span-5 bg-[#FCFCFA] p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Tax Year
                </span>
                <SlidingSwitch<SupportedTaxYear>
                  ariaLabel="Tip Tax Year"
                  controlRole="group"
                  tone="obsidian"
                  className="w-full"
                  value={taxYear}
                  onChange={setTaxYear}
                  options={[
                    { value: 2026, label: '2026 archive' },
                    { value: 2027, label: '2027' },
                  ]}
                />
              </div>
              <div>
                <label htmlFor="tip-filing" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Filing Status
                </label>
                <select
                  id="tip-filing"
                  value={filingStatus}
                  onChange={(e) => setFilingStatus(e.target.value as FilingStatus)}
                  className={INPUT_CLASS}
                >
                  <option value="single">Single ($25,000 cap)</option>
                  <option value="mfj">Married Filing Jointly ($25,000 cap)</option>
                  <option value="hoh">Head of Household ($25,000 cap)</option>
                  <option value="mfs">Married Filing Separately (Ineligible)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="tip-state" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  State
                </label>
                <select
                  id="tip-state"
                  value={stateCode}
                  onChange={(e) => setStateCode(e.target.value as StateCode)}
                  className={INPUT_CLASS}
                >
                  {states.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="tip-magi" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Annual MAGI ($)
                </label>
                <input
                  id="tip-magi"
                  type="number"
                  min={0}
                  step={5000}
                  value={magi}
                  onChange={(e) => setMagi(Math.max(0, Number(e.target.value) || 0))}
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="tip-amount" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                Annual Reported Voluntary Tips ($)
              </label>
              <input
                id="tip-amount"
                type="number"
                min={0}
                step={500}
                value={reportedTips}
                onChange={(e) => setReportedTips(Math.max(0, Number(e.target.value) || 0))}
                className={`${INPUT_CLASS} font-mono text-base font-semibold tabular-nums`}
              />
            </div>

            <div className="space-y-3 pt-4 border-t border-[#E5E5DF] text-sm text-[#2B3033]">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isQualifiedOccupation}
                  onChange={(e) => setIsQualifiedOccupation(e.target.checked)}
                  className="mt-1 rounded-[2px] border-[#D4D4CC] accent-[#0B0D0E]"
                />
                <span>Qualified tipped occupation on official IRS Treasury list</span>
              </label>
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVoluntaryTips}
                  onChange={(e) => setIsVoluntaryTips(e.target.checked)}
                  className="mt-1 rounded-[2px] border-[#D4D4CC] accent-[#0B0D0E]"
                />
                <span>Voluntary customer tips only (excludes mandatory auto-gratuity service charges)</span>
              </label>
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isSelfEmployed}
                  onChange={(e) => setIsSelfEmployed(e.target.checked)}
                  className="mt-1 rounded-[2px] border-[#D4D4CC] accent-[#0B0D0E]"
                />
                <span>Self-employed / Schedule C (capped at net business income)</span>
              </label>
              {isSelfEmployed && (
                <div>
                  <label htmlFor="se-net" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1">
                    Net Business Income Cap ($)
                  </label>
                  <input
                    id="se-net"
                    type="number"
                    min={0}
                    step={1000}
                    value={selfEmployedNetIncome}
                    onChange={(e) => setSelfEmployedNetIncome(Math.max(0, Number(e.target.value) || 0))}
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white p-6 space-y-6">
            {scopeAccess.blocked ? (
              <RuleUnavailablePanel
                access={scopeAccess}
                scopeLabel={`${stateCode} · ${taxYear}`}
                onSwitchTo2026={taxYear === 2027 ? () => setTaxYear(2026) : undefined}
              />
            ) : (
              <>
            {!result.eligible && (
              <div className="p-4 rounded-[3px] bg-[#FEF9EE] border border-[#E6B85C] flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#7C4706]">Ineligible for Tip Deduction ($0)</p>
                  <p className="text-sm text-[#7C4706]/90">{result.ineligibilityReason}</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pb-5 border-b border-[#ECECE6]">
              <div className="rounded-[3px] bg-[#0B0D0E] text-white p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#9BA1A6]">
                  Allowable Deduction
                </p>
                <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#C4F82A] tabular-nums mt-1.5">
                  <AnimatedNumber
                    value={result.allowableFederalDeduction}
                    format={formatCurrency}
                    duration={190}
                  />
                </p>
              </div>
              <div className="rounded-[3px] bg-[#F7F7F3] border border-[#D4D4CC] p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#54585A]">
                  {result.stateConforms && result.estimatedStateTaxSavings > 0
                    ? `Est. Fed + ${stateCode} Savings`
                    : 'Est. Federal Savings'}
                </p>
                <p
                  data-testid="tip-total-savings"
                  className="font-mono text-2xl font-semibold text-[#0B0D0E] tabular-nums mt-1.5"
                >
                  <AnimatedNumber
                    value={
                      result.stateConforms && result.estimatedStateTaxSavings > 0
                        ? result.estimatedTotalTaxSavings
                        : result.estimatedFederalTaxSavings
                    }
                    format={formatCurrency}
                    duration={190}
                  />
                </p>
                {result.stateConforms && result.estimatedStateTaxSavings > 0 && (
                  <p className="font-mono text-[10px] text-[#3F5900] mt-1 tabular-nums">
                    Fed {formatCurrency(result.estimatedFederalTaxSavings)} + {stateCode}{' '}
                    {formatCurrency(result.estimatedStateTaxSavings)}
                  </p>
                )}
              </div>
              <div className="rounded-[3px] bg-[#F7F7F3] border border-[#D4D4CC] p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#54585A]">
                  {isSelfEmployed ? 'SE Tax Still Owed' : 'FICA Tax Still Owed'}
                </p>
                <p
                  data-testid="tip-fica-owed"
                  className="font-mono text-2xl font-semibold text-[#0B0D0E] tabular-nums mt-1.5"
                >
                  <AnimatedNumber
                    value={result.ficaTaxOnTips}
                    format={formatCurrency}
                    duration={190}
                  />
                </p>
                {isSelfEmployed && (
                  <p className="font-mono text-[10px] text-[#54585A] mt-1">
                    Schedule SE (15.3% × 92.35%)
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#54585A]">
                Schedule 1-A Qualified Tip Deduction &amp; {isSelfEmployed ? 'Schedule SE' : 'FICA'} Breakdown
              </h2>
              <table className="w-full text-sm border-collapse">
              <tbody className="divide-y divide-[#ECECE6]">
                <tr>
                  <td className="py-2.5 text-[#4D5154]">Reported Annual Voluntary Tips</td>
                  <td className="py-2.5 text-right font-mono font-medium text-[#0B0D0E] tabular-nums">
                    {formatCurrency(reportedTips)}
                  </td>
                </tr>
                {isSelfEmployed && (
                  <tr>
                    <td className="py-2.5 text-[#4D5154]">
                      Eligible Tips After Schedule C Net Business Income Cap
                    </td>
                    <td className="py-2.5 text-right font-mono text-[#0B0D0E] tabular-nums">
                      {formatCurrency(result.eligibleTipsAfterBusinessCap)}
                    </td>
                  </tr>
                )}
                <tr>
                  <td className="py-2.5 text-[#4D5154]">
                    Statutory Annual Cap ({filingStatus.toUpperCase()})
                  </td>
                  <td className="py-2.5 text-right font-mono text-[#0B0D0E] tabular-nums">
                    {formatCurrency(result.statutoryCap)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[#4D5154]">
                    MAGI Phase-Out Reduction ($100 per $1,000 over {formatCurrency(result.magiThreshold)})
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-[#B45309]">
                    -{formatCurrency(result.phaseoutReductionAmount)}
                  </td>
                </tr>
                <tr className="font-semibold text-[#0B0D0E] bg-[#F7F7F3] border-t-2 border-[#0B0D0E]">
                  <td className="py-3 pl-2.5">Final Allowable Schedule 1-A Tip Deduction</td>
                  <td
                    data-testid="tip-allowable"
                    className="py-3 pr-2.5 text-right font-mono tabular-nums text-[#0B0D0E]"
                  >
                    {formatCurrency(result.allowableFederalDeduction)}
                  </td>
                </tr>
              </tbody>
            </table>
            </div>

            <div className="flex items-start gap-2.5 text-xs text-[#4D5154] p-4 rounded-[3px] bg-[#F7F7F3] border border-[#D4D4CC]">
              <CheckCircle2 className="w-4 h-4 text-[#0B0D0E] shrink-0 mt-0.5" />
              <div className="space-y-1 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-[11px] uppercase font-semibold text-[#0B0D0E]">
                    State &amp; FICA Treatment ({stateCode})
                  </p>
                  <span
                    className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${
                      result.stateConforms
                        ? 'text-[#3F5900]'
                        : getStateRules(stateCode, taxYear).taxType === 'none'
                          ? 'text-[#54585A]'
                          : 'text-[#B45309]'
                    }`}
                  >
                    {result.stateConforms
                      ? 'CONFORMS'
                      : getStateRules(stateCode, taxYear).taxType === 'none'
                        ? 'NO STATE INCOME TAX'
                        : 'NON-CONFORMING'}
                  </span>
                </div>
                <p>{result.stateConformityNote}</p>
                <p>
                  {isSelfEmployed
                    ? 'Self-employed reported tips remain subject to Schedule SE self-employment tax (12.4% Social Security up to wage base + 2.9% Medicare on 92.35% of net earnings, plus 0.9% Additional Medicare above threshold).'
                    : 'Reported tips remain subject to Social Security (6.2% up to wage base) and Medicare (1.45% + 0.9% Additional Medicare above threshold) payroll taxes.'}
                </p>
              </div>
            </div>

            {canCarryTipsToW2Workbench(result) ? (
              <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-[11px] text-[#54585A]">
                  Carry {formatCurrency(result.allowableFederalDeduction)} Schedule 1-A tip deduction into your {stateCode} Annual Tax workbench:
                </span>
                <button
                  type="button"
                  data-testid="tip-apply-to-workbench"
                  onClick={() =>
                    onNavigate(
                      `/${scenarioFragment(`?y=${taxYear}&st=${stateCode}&fs=${filingStatus}&sal=${Math.round(magi)}&s125=0&k401=0&eng=annual&obbtip=${Math.round(Math.min(result.eligibleTipsAfterBusinessCap, result.statutoryCap))}`)}`
                    )
                  }
                  className="warp-btn-press inline-flex items-center gap-1.5 px-4 py-2 rounded-[3px] bg-[#0B0D0E] text-[#C4F82A] hover:bg-[#1C2023] font-mono text-xs font-medium cursor-pointer"
                >
                  <span>Apply to Paycheck Calculator</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              result.eligible &&
              result.allowableFederalDeduction > 0 &&
              isSelfEmployed && (
                <div
                  data-testid="tip-se-workbench-notice"
                  className="p-3 rounded-[3px] bg-[#F7F7F3] border border-[#D4D4CC] font-mono text-[11px] text-[#4D5154] leading-relaxed"
                >
                  Schedule C self-employed earnings are subject to Schedule SE tax (15.3% × 92.35%) rather than W-2 employee FICA (7.65%), so the W-2 paycheck workbench export is disabled in self-employed mode. Claim your {formatCurrency(result.allowableFederalDeduction)} deduction directly on Form 1040 Schedule 1-A alongside Schedule C &amp; Schedule SE.
                </div>
              )
            )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Independently Written OBBBA No Tax on Tips Guide */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] p-6 space-y-5">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
            [ guide — irs final tip regulations, auto-gratuities &amp; schedule c limits ]
          </p>
          <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
            Qualified Tipped Occupations, Service Charges &amp; FICA Rules (2027)
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-[#2B3033] leading-relaxed">
          <div className="space-y-3">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Voluntary Customer Tips vs. Mandatory Auto-Gratuities
            </h3>
            <p>
              IRS regulations draw a bright line between voluntary customer tips (cash, credit/debit card tips, and tip-pool distributions) and <strong>mandatory service charges</strong> (such as an automatic 18%–20% banquet or large-party fee added to the bill). Mandatory charges are classified as regular wages by the IRS and are <strong>ineligible</strong> for the $25,000 Schedule 1-A tip deduction.
            </p>
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Treasury Qualified Occupation Requirement
            </h3>
            <p>
              Only workers in occupations that customarily and regularly received tips prior to 2025—such as restaurant servers, bartenders, baristas, bellhops, valets, rideshare/delivery drivers, hair stylists, barbers, and nail technicians—qualify. Employers report qualified tips separately on Form W-2, while independent contractors track them via Form 1099-K / 1099-NEC records.
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              FICA &amp; Self-Employment Tax Still Apply to Every Tip Dollar
            </h3>
            <p>
              Just like the overtime deduction, &ldquo;No Tax on Tips&rdquo; lowers <strong>federal income tax</strong> on Form 1040 Schedule 1-A (up to $25,000 per return, Single or MFJ, phasing out above $150,000 / $300,000 MAGI), while 7.65% W-2 FICA payroll taxes—or 15.3% Schedule SE self-employment tax for independent stylists and gig workers—continue unchanged.
            </p>
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Schedule C Net Business Income Cap for Self-Employed Workers
            </h3>
            <p>
              For self-employed workers filing Schedule C, the allowable tip deduction can never exceed your <strong>net business income</strong> after business expenses (excluding the tip deduction itself). Toggle the Self-Employed option above to verify your net-income cap and Schedule SE tax impact, or compare full 1099 tax burden in our{' '}
              <a
                href="/1099-vs-w2-calculator/"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  onNavigate('/1099-vs-w2-calculator/');
                }}
                className="font-medium text-[#0B0D0E] underline underline-offset-4"
              >
                1099 vs. W-2 Tax Calculator
              </a>
              .
            </p>
          </div>
        </div>
      </section>

      <nav
        aria-label="Related paycheck and conformity tools"
        className="bg-white border border-[#D4D4CC] rounded-[4px] p-4 flex flex-wrap items-center justify-between gap-3"
      >
        <span className="font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
          [ related modules &amp; state calculators ]
        </span>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono">
          {[
            { label: 'Nevada Paycheck Calculator (0% Tax)', href: '/paycheck-calculator/nevada/' },
            { label: 'Georgia Paycheck Estimator (Non-Conforming)', href: '/paycheck-calculator/georgia/' },
            { label: 'Overtime Tax Calculator', href: '/overtime-tax-calculator/' },
            { label: 'US Paycheck Calculator', href: '/' },
            { label: '2027 IRS Tax Tables', href: '/methodology/' },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onNavigate(link.href);
              }}
              className="inline-flex items-center gap-1 text-[#0B0D0E] hover:underline underline-offset-4"
            >
              {link.label} <ArrowRight className="w-3 h-3" />
            </a>
          ))}
        </div>
      </nav>
    </div>
  );
}
