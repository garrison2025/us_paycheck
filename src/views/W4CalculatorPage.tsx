import { ArrowRight, Check, CheckCircle2, Download, Info, Link2, RotateCcw } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { SlidingSwitch } from '../components/SlidingSwitch';
import { formatCurrency, formatPercent, getPeriodsPerYear } from '../lib/calc/helpers';
import {
  calculateW4Plan,
  createDefaultW4Input,
  type W4PlannerInput,
} from '../lib/calc/w4';
import {
  RuleUnavailablePanel,
  useRuleManifestScope,
} from '../lib/maintenance/manifestGuard';
import { readScenario, shareScenario } from '../lib/privateLink';
import { getAllStates } from '../lib/tax/states';
import type { FilingStatus, PayFrequency, StateCode, SupportedTaxYear } from '../lib/tax/types';

interface W4CalculatorPageProps {
  searchQuery?: string;
  navSyncNonce?: number;
  onNavigate?: (path: string) => void;
}

const INPUT_CLASS =
  'w-full px-3 py-2 bg-white border border-[#D4D4CC] rounded-[3px] text-sm text-[#0B0D0E] focus:outline-none focus:ring-1 focus:ring-[#0B0D0E] focus:border-[#0B0D0E]';

const VALID_FILING = new Set<string>(['single', 'mfj', 'mfs', 'hoh']);
const VALID_FREQ = new Set<string>(['weekly', 'biweekly', 'semimonthly', 'monthly']);
const VALID_STATES = new Set<string>(getAllStates(2027).map((s) => s.code));

export function readInitialW4Params(search = ''): W4PlannerInput {
  const defaults = createDefaultW4Input();
  if (!search) return defaults;
  const p = new URLSearchParams(search);
  const taxYear: SupportedTaxYear = p.get('y') === '2026' ? 2026 : 2027;
  const fsRaw = p.get('fs');
  const filingStatus: FilingStatus =
    fsRaw && VALID_FILING.has(fsRaw) ? (fsRaw as FilingStatus) : defaults.filingStatus;
  const freqRaw = p.get('freq');
  const payFrequency: PayFrequency =
    freqRaw && VALID_FREQ.has(freqRaw) ? (freqRaw as PayFrequency) : defaults.payFrequency;
  const stRaw = p.get('st')?.toUpperCase();
  const stateCode: StateCode =
    stRaw && VALID_STATES.has(stRaw) ? (stRaw as StateCode) : defaults.stateCode;
  const periods = getPeriodsPerYear(payFrequency);

  const num = (key: string, fallback: number, max: number) => {
    const raw = p.get(key);
    if (raw === null || raw.trim() === '') return fallback;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.min(max, n) : fallback;
  };

  return createDefaultW4Input({
    taxYear,
    stateCode,
    filingStatus,
    payFrequency,
    annualSalary: num('sal', defaults.annualSalary, 50_000_000),
    expectedBonusAnnual: num('bon', defaults.expectedBonusAnnual, 50_000_000),
    preTaxSection125Annual: num('s125', defaults.preTaxSection125Annual, 250_000),
    hsaAnnual: num('hsa', defaults.hsaAnnual, 50_000),
    hsaCoverage: p.get('hsac') === 'family' ? 'family' : 'self',
    preTax401kAnnual: num('k401', defaults.preTax401kAnnual, 100_000),
    otherIncomeStep4a: num('s4a', defaults.otherIncomeStep4a, 50_000_000),
    extraDeductionsStep4b: num('s4b', defaults.extraDeductionsStep4b, 50_000_000),
    qualifyingChildrenUnder17: Math.floor(num('kids', defaults.qualifyingChildrenUnder17, 20)),
    otherDependents: Math.floor(num('deps', defaults.otherDependents, 20)),
    hasMultipleJobsStep2c: p.get('s2c') === '1',
    currentStep3Credits: num('cs3', defaults.currentStep3Credits, 500_000),
    currentStep4aOtherIncome: num('cs4a', defaults.currentStep4aOtherIncome, 50_000_000),
    currentStep4bDeductions: num('cs4b', defaults.currentStep4bDeductions, 50_000_000),
    currentStep4cExtraPerCheck: num('cs4c', defaults.currentStep4cExtraPerCheck, 500_000),
    ytdFedWithheld: num('ytdf', defaults.ytdFedWithheld, 50_000_000),
    remainingPayPeriods: Math.max(1, Math.min(periods, Math.round(num('rem', periods, periods)))),
    targetRefundAmount: num('tref', defaults.targetRefundAmount, 250_000),
  });
}

export function encodeW4Query(input: W4PlannerInput): string {
  const p = new URLSearchParams();
  p.set('y', String(input.taxYear));
  p.set('fs', input.filingStatus);
  p.set('freq', input.payFrequency);
  p.set('sal', String(Math.round(input.annualSalary)));
  if (input.expectedBonusAnnual > 0) p.set('bon', String(Math.round(input.expectedBonusAnnual)));
  if (input.preTaxSection125Annual > 0) p.set('s125', String(Math.round(input.preTaxSection125Annual)));
  if (input.hsaAnnual > 0) {
    p.set('hsa', String(Math.round(input.hsaAnnual)));
    if (input.hsaCoverage === 'family') p.set('hsac', 'family');
  }
  if (input.preTax401kAnnual > 0) p.set('k401', String(Math.round(input.preTax401kAnnual)));
  if (input.otherIncomeStep4a > 0) p.set('s4a', String(Math.round(input.otherIncomeStep4a)));
  if (input.extraDeductionsStep4b > 0) p.set('s4b', String(Math.round(input.extraDeductionsStep4b)));
  if (input.qualifyingChildrenUnder17 > 0) p.set('kids', String(input.qualifyingChildrenUnder17));
  if (input.otherDependents > 0) p.set('deps', String(input.otherDependents));
  if (input.hasMultipleJobsStep2c) p.set('s2c', '1');
  if (input.currentStep3Credits > 0) p.set('cs3', String(Math.round(input.currentStep3Credits)));
  if (input.currentStep4aOtherIncome > 0) p.set('cs4a', String(Math.round(input.currentStep4aOtherIncome)));
  if (input.currentStep4bDeductions > 0) p.set('cs4b', String(Math.round(input.currentStep4bDeductions)));
  if (input.currentStep4cExtraPerCheck > 0) p.set('cs4c', String(Math.round(input.currentStep4cExtraPerCheck)));
  if (input.ytdFedWithheld > 0) p.set('ytdf', String(Math.round(input.ytdFedWithheld)));
  if (input.remainingPayPeriods !== getPeriodsPerYear(input.payFrequency)) {
    p.set('rem', String(input.remainingPayPeriods));
  }
  if (input.targetRefundAmount > 0) p.set('tref', String(Math.round(input.targetRefundAmount)));
  return `?${p.toString()}`;
}

export function W4CalculatorPage({
  searchQuery,
  navSyncNonce = 0,
  onNavigate,
}: W4CalculatorPageProps) {
  const effectiveSearch =
    searchQuery !== undefined
      ? searchQuery
      : typeof window !== 'undefined'
        ? readScenario()
        : '';

  const [input, setInput] = useState<W4PlannerInput>(() => readInitialW4Params(effectiveSearch));
  const [copiedLink, setCopiedLink] = useState(false);

  const prevNavRef = useRef({ search: effectiveSearch, nonce: navSyncNonce });
  useEffect(() => {
    const prev = prevNavRef.current;
    if (prev.search === effectiveSearch && prev.nonce === navSyncNonce) return;
    prevNavRef.current = { search: effectiveSearch, nonce: navSyncNonce };
    setInput(readInitialW4Params(effectiveSearch));
  }, [effectiveSearch, navSyncNonce]);

  const result = useMemo(() => calculateW4Plan(input), [input]);
  const periodsPerYear = getPeriodsPerYear(input.payFrequency);

  const scopeAccess = useRuleManifestScope({
    jurisdiction: 'US',
    taxYear: input.taxYear,
    payDate: input.taxYear === 2027 ? '2027-02-15' : '2026-07-15',
  });

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  const handleFrequencyChange = (freq: PayFrequency) => {
    const nextPeriods = getPeriodsPerYear(freq);
    setInput((prev) => ({
      ...prev,
      payFrequency: freq,
      remainingPayPeriods:
        prev.remainingPayPeriods === getPeriodsPerYear(prev.payFrequency)
          ? nextPeriods
          : Math.min(nextPeriods, prev.remainingPayPeriods),
    }));
  };

  const handleShareLink = () => {
    if (typeof window === 'undefined') return;
    const fullUrl = shareScenario(encodeW4Query(input));
    if (!fullUrl) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(fullUrl).catch(() => {});
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleExportCsv = async () => {
    if (scopeAccess.blocked || !(await scopeAccess.revalidate())) return;
    const rows: Array<[string, string, string]> = [
      ['Form W-4 Line / Metric', 'Current W-4', 'Recommended W-4'],
      ['Tax Year', String(input.taxYear), String(input.taxYear)],
      ['Filing Status', input.filingStatus.toUpperCase(), input.filingStatus.toUpperCase()],
      ['Step 2(c) Two Jobs Checkbox', input.hasMultipleJobsStep2c ? 'Checked' : 'Unchecked', result.recommendedStep2c ? 'Checked' : 'Unchecked'],
      ['Step 3 Dependents / Tax Credits ($)', input.currentStep3Credits.toFixed(2), result.recommendedStep3Credits.toFixed(2)],
      ['Step 4(a) Other Income ($)', input.currentStep4aOtherIncome.toFixed(2), result.recommendedStep4aOtherIncome.toFixed(2)],
      ['Step 4(b) Deductions Above Standard ($)', input.currentStep4bDeductions.toFixed(2), result.recommendedStep4bDeductions.toFixed(2)],
      ['Step 4(c) Extra Withholding / Check ($)', input.currentStep4cExtraPerCheck.toFixed(2), result.recommendedStep4cExtraPerCheck.toFixed(2)],
      ['Federal Withholding Per Paycheck ($)', result.currentPeriodFedWithholding.toFixed(2), result.recommendedPeriodFedWithholding.toFixed(2)],
      ['Projected Full-Year Federal Withholding ($)', result.currentFullYearFedWithholding.toFixed(2), result.recommendedFullYearFedWithholding.toFixed(2)],
      ['Projected Annual Federal Tax Liability ($)', result.projectedAnnualFederalTax.toFixed(2), result.projectedAnnualFederalTax.toFixed(2)],
      ['Projected April Refund (+) / Tax Due (-) ($)', result.currentProjectedRefundOrDue.toFixed(2), result.recommendedProjectedRefundOrDue.toFixed(2)],
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `w4-withholding-plan-${input.taxYear}-${input.filingStatus}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const parseNum = (raw: string) => {
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-[#D4D4CC] grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
        <div className="lg:col-span-8 space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
            [ mod. 05 — IRS Form W-4 &amp; Pub 15-T Withholding Planner · {input.taxYear} ]
          </p>
          <h1 className="font-blueprint text-3xl sm:text-[40px] font-bold tracking-[-0.03em] text-[#0B0D0E] leading-tight">
            W-4 Withholding Calculator ({input.taxYear}) — Step 3 &amp; Step 4(c) Planner
          </h1>
        </div>
        <div className="lg:col-span-4">
          <p className="text-[14px] text-[#4D5154] leading-relaxed">
            Compare IRS Pub 15-T payroll withholding against your {input.taxYear} Form 1040 federal tax liability and compute the exact W-4 Step 3, 4(a), 4(b), and 4(c) numbers to hit a $0 April tax bill.
          </p>
        </div>
      </div>

      <div className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
        <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 font-mono text-[11px] text-[#54585A]">
          <span>[ fig. 01 — federal form w-4 refund &amp; tax-due calibrator ]</span>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="W-4 presets and actions">
            {[
              {
                label: 'Bonus + Side Income',
                apply: () =>
                  setInput(
                    createDefaultW4Input({
                      taxYear: input.taxYear,
                      filingStatus: 'single',
                      annualSalary: 145000,
                      expectedBonusAnnual: 25000,
                      preTaxSection125Annual: 2600,
                      preTax401kAnnual: 15000,
                      otherIncomeStep4a: 6000,
                      qualifyingChildrenUnder17: 0,
                      hasMultipleJobsStep2c: false,
                    })
                  ),
              },
              {
                label: 'Family w/ 2 Kids',
                apply: () =>
                  setInput(
                    createDefaultW4Input({
                      taxYear: input.taxYear,
                      filingStatus: 'mfj',
                      annualSalary: 160000,
                      expectedBonusAnnual: 10000,
                      preTaxSection125Annual: 5200,
                      hsaAnnual: 4000,
                      hsaCoverage: 'family',
                      preTax401kAnnual: 16000,
                      otherIncomeStep4a: 0,
                      qualifyingChildrenUnder17: 2,
                      hasMultipleJobsStep2c: false,
                    })
                  ),
              },
              {
                label: 'Two-Job Step 2(c)',
                apply: () =>
                  setInput(
                    createDefaultW4Input({
                      taxYear: input.taxYear,
                      filingStatus: 'mfj',
                      annualSalary: 110000,
                      expectedBonusAnnual: 0,
                      preTaxSection125Annual: 3000,
                      preTax401kAnnual: 10000,
                      otherIncomeStep4a: 0,
                      qualifyingChildrenUnder17: 1,
                      hasMultipleJobsStep2c: true,
                    })
                  ),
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
              onClick={() => setInput(createDefaultW4Input({ taxYear: input.taxYear }))}
              aria-label="Reset W-4 calculator to default values"
              className="warp-btn-press inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-white hover:border-[#0B0D0E] text-[#0B0D0E] text-[10px] font-medium cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3 text-[#54585A]" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={handleShareLink}
              aria-label="Copy shareable W-4 plan link"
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
                onClick={() => void handleExportCsv()}
                aria-label="Export Form W-4 plan as CSV"
                className="warp-btn-press inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-white hover:border-[#0B0D0E] text-[#0B0D0E] text-[10px] font-medium cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3 h-3 text-[#54585A]" />
                <span>CSV</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#D4D4CC]">
          {/* Inputs Column */}
          <div className="lg:col-span-5 bg-[#FCFCFA] p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Tax Year
                </span>
                <SlidingSwitch<SupportedTaxYear>
                  ariaLabel="W-4 Tax Year"
                  controlRole="group"
                  tone="obsidian"
                  className="w-full"
                  value={input.taxYear}
                  onChange={(yr) => setInput((prev) => ({ ...prev, taxYear: yr }))}
                  options={[
                    { value: 2026, label: '2026 archive' },
                    { value: 2027, label: '2027' },
                  ]}
                />
              </div>
              <div>
                <label htmlFor="w4-filing" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Filing Status (Step 1c)
                </label>
                <select
                  id="w4-filing"
                  value={input.filingStatus}
                  onChange={(e) =>
                    setInput((prev) => ({ ...prev, filingStatus: e.target.value as FilingStatus }))
                  }
                  className={INPUT_CLASS}
                >
                  <option value="single">Single or MFS</option>
                  <option value="mfj">Married Filing Jointly</option>
                  <option value="hoh">Head of Household</option>
                  <option value="mfs">Married Filing Separately</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="w4-salary" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Regular W-2 Salary ($)
                </label>
                <input
                  id="w4-salary"
                  type="number"
                  min={0}
                  step={1000}
                  value={input.annualSalary}
                  onChange={(e) =>
                    setInput((prev) => ({ ...prev, annualSalary: parseNum(e.target.value) }))
                  }
                  className={`${INPUT_CLASS} font-mono font-semibold tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="w4-freq" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Pay Frequency
                </label>
                <select
                  id="w4-freq"
                  value={input.payFrequency}
                  onChange={(e) => handleFrequencyChange(e.target.value as PayFrequency)}
                  className={INPUT_CLASS}
                >
                  <option value="weekly">Weekly (52/yr)</option>
                  <option value="biweekly">Biweekly (26/yr)</option>
                  <option value="semimonthly">Semi-Monthly (24/yr)</option>
                  <option value="monthly">Monthly (12/yr)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="w4-bonus" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Expected Bonus / RSUs ($)
                </label>
                <input
                  id="w4-bonus"
                  type="number"
                  min={0}
                  step={1000}
                  value={input.expectedBonusAnnual}
                  onChange={(e) =>
                    setInput((prev) => ({ ...prev, expectedBonusAnnual: parseNum(e.target.value) }))
                  }
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="w4-401k" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Pre-Tax 401(k) / Year ($)
                </label>
                <input
                  id="w4-401k"
                  type="number"
                  min={0}
                  step={500}
                  value={input.preTax401kAnnual}
                  onChange={(e) =>
                    setInput((prev) => ({ ...prev, preTax401kAnnual: parseNum(e.target.value) }))
                  }
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="w4-sec125" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Sec. 125 Health / FSA ($)
                </label>
                <input
                  id="w4-sec125"
                  type="number"
                  min={0}
                  step={200}
                  value={input.preTaxSection125Annual}
                  onChange={(e) =>
                    setInput((prev) => ({ ...prev, preTaxSection125Annual: parseNum(e.target.value) }))
                  }
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="w4-hsa" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Payroll HSA / Year ($)
                </label>
                <input
                  id="w4-hsa"
                  type="number"
                  min={0}
                  step={250}
                  value={input.hsaAnnual}
                  onChange={(e) =>
                    setInput((prev) => ({ ...prev, hsaAnnual: parseNum(e.target.value) }))
                  }
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5E5DF] space-y-4">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#0B0D0E] font-semibold">
                Household Credits, Other Income &amp; Deductions
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="w4-kids" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                    Children Under 17 (${result.childTaxCreditPerChild.toLocaleString()})
                  </label>
                  <input
                    id="w4-kids"
                    type="number"
                    min={0}
                    max={20}
                    value={input.qualifyingChildrenUnder17}
                    onChange={(e) =>
                      setInput((prev) => ({
                        ...prev,
                        qualifyingChildrenUnder17: Math.floor(parseNum(e.target.value)),
                      }))
                    }
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="w4-deps" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                    Other Dependents ($500)
                  </label>
                  <input
                    id="w4-deps"
                    type="number"
                    min={0}
                    max={20}
                    value={input.otherDependents}
                    onChange={(e) =>
                      setInput((prev) => ({
                        ...prev,
                        otherDependents: Math.floor(parseNum(e.target.value)),
                      }))
                    }
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="w4-s4a" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                    Other Income — 4(a) ($)
                  </label>
                  <input
                    id="w4-s4a"
                    type="number"
                    min={0}
                    step={500}
                    value={input.otherIncomeStep4a}
                    onChange={(e) =>
                      setInput((prev) => ({ ...prev, otherIncomeStep4a: parseNum(e.target.value) }))
                    }
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="w4-s4b" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                    Extra Deductions — 4(b) ($)
                  </label>
                  <input
                    id="w4-s4b"
                    type="number"
                    min={0}
                    step={500}
                    value={input.extraDeductionsStep4b}
                    onChange={(e) =>
                      setInput((prev) => ({ ...prev, extraDeductionsStep4b: parseNum(e.target.value) }))
                    }
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-sm text-[#2B3033] cursor-pointer">
                <input
                  id="w4-step2c"
                  type="checkbox"
                  checked={input.hasMultipleJobsStep2c}
                  onChange={(e) =>
                    setInput((prev) => ({ ...prev, hasMultipleJobsStep2c: e.target.checked }))
                  }
                  className="mt-1 rounded-[2px] border-[#D4D4CC] accent-[#0B0D0E]"
                />
                <span>
                  <strong>Step 2(c) Two Jobs / Working Spouse:</strong> Check if you hold two similar-paying jobs or file jointly with a spouse earning comparable wages.
                </span>
              </label>
            </div>

            <div className="pt-4 border-t border-[#E5E5DF] space-y-4">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#54585A] font-semibold">
                Mid-Year Checkup &amp; Target Refund (Optional)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="w4-ytdf" className="block font-mono text-[10px] uppercase text-[#54585A] mb-1">
                    YTD Fed Withheld ($)
                  </label>
                  <input
                    id="w4-ytdf"
                    type="number"
                    min={0}
                    step={250}
                    value={input.ytdFedWithheld}
                    onChange={(e) =>
                      setInput((prev) => ({ ...prev, ytdFedWithheld: parseNum(e.target.value) }))
                    }
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="w4-rem" className="block font-mono text-[10px] uppercase text-[#54585A] mb-1">
                    Remaining Checks (1–{periodsPerYear})
                  </label>
                  <input
                    id="w4-rem"
                    type="number"
                    min={1}
                    max={periodsPerYear}
                    value={input.remainingPayPeriods}
                    onChange={(e) =>
                      setInput((prev) => ({
                        ...prev,
                        remainingPayPeriods: Math.max(
                          1,
                          Math.min(periodsPerYear, Math.round(parseNum(e.target.value)) || 1)
                        ),
                      }))
                    }
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="w4-tref" className="block font-mono text-[10px] uppercase text-[#54585A] mb-1">
                    Target Refund ($)
                  </label>
                  <input
                    id="w4-tref"
                    type="number"
                    min={0}
                    step={250}
                    value={input.targetRefundAmount}
                    onChange={(e) =>
                      setInput((prev) => ({ ...prev, targetRefundAmount: parseNum(e.target.value) }))
                    }
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Results Column */}
          <div className="lg:col-span-7 bg-white p-6 space-y-6">
            {scopeAccess.blocked ? (
              <RuleUnavailablePanel
                access={scopeAccess}
                scopeLabel={`US Federal · ${input.taxYear}`}
                onSwitchTo2026={
                  input.taxYear === 2027
                    ? () => setInput((prev) => ({ ...prev, taxYear: 2026 }))
                    : undefined
                }
              />
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pb-5 border-b border-[#ECECE6]">
                  <div className="rounded-[3px] bg-[#0B0D0E] text-white p-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#9BA1A6]">
                      Recommended Line 4(c) / Check
                    </p>
                    <p
                      data-testid="w4-rec-4c"
                      className="font-mono text-2xl sm:text-3xl font-semibold text-[#C4F82A] tabular-nums mt-1.5"
                    >
                      <AnimatedNumber
                        value={result.recommendedStep4cExtraPerCheck}
                        format={formatCurrency}
                        duration={190}
                      />
                    </p>
                    <p className="font-mono text-[10px] text-[#C5C9CC] mt-1">
                      Step 3 Credit: {formatCurrency(result.recommendedStep3Credits)}
                    </p>
                  </div>
                  <div className="rounded-[3px] bg-[#F7F7F3] border border-[#D4D4CC] p-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#54585A]">
                      Current W-4 Projection
                    </p>
                    <p
                      data-testid="w4-current-proj"
                      className={`font-mono text-2xl font-semibold tabular-nums mt-1.5 ${
                        result.currentProjectedRefundOrDue >= 0 ? 'text-[#3F5900]' : 'text-[#B45309]'
                      }`}
                    >
                      <AnimatedNumber
                        value={Math.abs(result.currentProjectedRefundOrDue)}
                        format={(v) =>
                          result.currentProjectedRefundOrDue >= 0
                            ? `+${formatCurrency(v)}`
                            : `-${formatCurrency(v)}`
                        }
                        duration={190}
                      />
                    </p>
                    <p className="font-mono text-[10px] text-[#54585A] mt-1">
                      {result.currentProjectedRefundOrDue >= 0 ? 'Projected April Refund' : 'Projected Tax Bill Due'}
                    </p>
                  </div>
                  <div className="rounded-[3px] bg-[#F7F7F3] border border-[#D4D4CC] p-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#54585A]">
                      After Applying W-4 Plan
                    </p>
                    <p
                      data-testid="w4-after-proj"
                      className="font-mono text-2xl font-semibold text-[#0B0D0E] tabular-nums mt-1.5"
                    >
                      {result.recommendedProjectedRefundOrDue >= 0
                        ? `+${formatCurrency(result.recommendedProjectedRefundOrDue)}`
                        : `-${formatCurrency(Math.abs(result.recommendedProjectedRefundOrDue))}`}
                    </p>
                    <p className="font-mono text-[10px] text-[#54585A] mt-1">
                      Marginal Bracket: {formatPercent(result.marginalFederalRate, 0)}
                    </p>
                  </div>
                </div>

                {/* Action Banner */}
                <div className="p-4 rounded-[3px] bg-[#F7F7F3] border border-[#0B0D0E] flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#0B0D0E] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-mono text-[11px] uppercase tracking-wider font-semibold text-[#0B0D0E]">
                      Exact {input.taxYear} Form W-4 Recommendation
                    </p>
                    <p className="text-sm text-[#2B3033] leading-relaxed">{result.actionSummary}</p>
                  </div>
                </div>

                {/* Line-by-Line W-4 Worksheet Table */}
                <div className="space-y-2.5">
                  <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#54585A]">
                    Line-by-Line Form W-4 Comparison &amp; Paycheck Impact
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[480px] text-sm border-collapse">
                      <thead>
                        <tr className="border-b-2 border-[#0B0D0E] font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
                          <th className="py-2 text-left font-medium">Form W-4 Line / Reconciliation</th>
                          <th className="py-2 text-right font-medium">Current</th>
                          <th className="py-2 text-right font-medium">Recommended</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECECE6] font-mono text-xs tabular-nums">
                        <tr>
                          <td className="py-2.5 font-sans text-[#2B3033]">Step 2(c) — Two Jobs Checkbox</td>
                          <td className="py-2.5 text-right">{input.hasMultipleJobsStep2c ? 'Checked' : 'Unchecked'}</td>
                          <td className="py-2.5 text-right font-semibold text-[#0B0D0E]">
                            {result.recommendedStep2c ? 'Checked' : 'Unchecked'}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 font-sans text-[#2B3033]">Step 3 — Claim Dependents &amp; Credits</td>
                          <td className="py-2.5 text-right">{formatCurrency(input.currentStep3Credits)}</td>
                          <td className="py-2.5 text-right font-semibold text-[#0B0D0E]">
                            {formatCurrency(result.recommendedStep3Credits)}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 font-sans text-[#2B3033]">Step 4(a) — Other Non-Job Income</td>
                          <td className="py-2.5 text-right">{formatCurrency(input.currentStep4aOtherIncome)}</td>
                          <td className="py-2.5 text-right font-semibold text-[#0B0D0E]">
                            {formatCurrency(result.recommendedStep4aOtherIncome)}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 font-sans text-[#2B3033]">Step 4(b) — Deductions Over Standard</td>
                          <td className="py-2.5 text-right">{formatCurrency(input.currentStep4bDeductions)}</td>
                          <td className="py-2.5 text-right font-semibold text-[#0B0D0E]">
                            {formatCurrency(result.recommendedStep4bDeductions)}
                          </td>
                        </tr>
                        <tr className="bg-[#F7F7F3] font-semibold text-[#0B0D0E]">
                          <td className="py-2.5 pl-2 font-sans">Step 4(c) — Extra Withholding Per Check</td>
                          <td className="py-2.5 text-right">{formatCurrency(input.currentStep4cExtraPerCheck)}</td>
                          <td className="py-2.5 pr-2 text-right">{formatCurrency(result.recommendedStep4cExtraPerCheck)}</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 font-sans text-[#2B3033]">Federal Withholding Per Paycheck</td>
                          <td className="py-2.5 text-right">{formatCurrency(result.currentPeriodFedWithholding)}</td>
                          <td className="py-2.5 text-right font-semibold text-[#0B0D0E]">
                            {formatCurrency(result.recommendedPeriodFedWithholding)}
                          </td>
                        </tr>
                        {input.expectedBonusAnnual > 0 && (
                          <tr>
                            <td className="py-2.5 font-sans text-[#2B3033]">Bonus 22% / 37% Flat Federal Withholding</td>
                            <td className="py-2.5 text-right">{formatCurrency(result.bonusFederalWithholding)}</td>
                            <td className="py-2.5 text-right">{formatCurrency(result.bonusFederalWithholding)}</td>
                          </tr>
                        )}
                        <tr>
                          <td className="py-2.5 font-sans text-[#2B3033]">Projected Full-Year Federal Withholding</td>
                          <td className="py-2.5 text-right">{formatCurrency(result.currentFullYearFedWithholding)}</td>
                          <td className="py-2.5 text-right font-semibold text-[#0B0D0E]">
                            {formatCurrency(result.recommendedFullYearFedWithholding)}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 font-sans text-[#2B3033]">Estimated {input.taxYear} Form 1040 Federal Tax</td>
                          <td className="py-2.5 text-right">{formatCurrency(result.projectedAnnualFederalTax)}</td>
                          <td className="py-2.5 text-right">{formatCurrency(result.projectedAnnualFederalTax)}</td>
                        </tr>
                        <tr className="border-t-2 border-[#0B0D0E] font-semibold text-[#0B0D0E]">
                          <td className="py-3 font-sans">Projected April Refund (+) / Balance Due (−)</td>
                          <td
                            className={`py-3 text-right ${
                              result.currentProjectedRefundOrDue >= 0 ? 'text-[#3F5900]' : 'text-[#B45309]'
                            }`}
                          >
                            {result.currentProjectedRefundOrDue >= 0
                              ? `+${formatCurrency(result.currentProjectedRefundOrDue)}`
                              : `-${formatCurrency(Math.abs(result.currentProjectedRefundOrDue))}`}
                          </td>
                          <td className="py-3 text-right">
                            {result.recommendedProjectedRefundOrDue >= 0
                              ? `+${formatCurrency(result.recommendedProjectedRefundOrDue)}`
                              : `-${formatCurrency(Math.abs(result.recommendedProjectedRefundOrDue))}`}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {result.guidanceNotes.length > 0 && (
                  <div className="p-4 rounded-[3px] bg-[#FCFCFA] border border-[#D4D4CC] space-y-2 text-xs text-[#35393C]">
                    {result.guidanceNotes.map((note) => (
                      <p key={note} className="flex items-start gap-2 leading-relaxed">
                        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#0B0D0E]" />
                        <span>{note}</span>
                      </p>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Independent W-4 Withholding Guide */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] p-6 space-y-5">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
            [ guide — 2027 form w-4 withholding rules &amp; safe harbor ]
          </p>
          <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
            How to Dial In Your {input.taxYear} Form W-4 Withholding Calculator Entries
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-[#2B3033] leading-relaxed">
          <div className="space-y-3">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Why Standard Form W-4 Settings Miss Bonuses and Side Income
            </h3>
            <p>
              Employers calculate regular paycheck withholding under IRS Publication 15-T as if your base salary is your only income all year. Two common events break that assumption: separate bonuses or vesting RSUs default to 22% federal withholding (which under-withholds once your marginal bracket hits 24%, 32%, 35%, or 37%), and interest, dividends, or 1099 freelance profit carry zero automatic withholding. Using this W-4 calculator to populate Line 4(a) or Line 4(c) closes that April gap automatically.
            </p>
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              2027 Standard Deduction &amp; Child Tax Credit Updates
            </h3>
            <p>
              For tax year 2027 under IRS Rev. Proc. 2026-35, the standard deduction rises to $16,600 for Single/MFS, $33,200 for Married Filing Jointly, and $24,925 for Head of Household, while the Child Tax Credit rises to $2,300 per qualifying child under age 17 (up from $2,200 in 2026). Updating Step 3 on Form W-4 puts those credits into each paycheck immediately rather than waiting until next spring.
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Step 2(c) Two-Job Checkbox vs. Exact Step 4(c) Extra Withholding
            </h3>
            <p>
              Checking Box 2(c) divides the standard deduction and every federal tax bracket in half for both jobs. That works cleanly when two jobs or two spouses earn within roughly 20% of each other, but can over-withhold if one income is much smaller. Whenever one spouse earns far more than the other, leaving Step 2(c) unchecked and entering a calculated Line 4(c) dollar amount produces tighter paycheck accuracy.
            </p>
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              IRS Safe Harbor Rules to Avoid Underpayment Penalties
            </h3>
            <p>
              You generally avoid federal estimated tax penalties if you owe less than $1,000 at filing, or if your payroll withholding covers at least 90% of current-year tax or 100% of prior-year tax (110% if prior-year AGI exceeded $150,000). Unlike quarterly Form 1040-ES payments, W-4 payroll withholding is treated by the IRS as paid evenly throughout the year—even if adjusted in November or December.
            </p>
          </div>
        </div>

        <nav
          aria-label="Related paycheck and withholding calculators"
          className="pt-4 border-t border-[#ECECE6] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono"
        >
          {[
            { label: 'US Paycheck Calculator', href: '/' },
            { label: 'Pay Stub Verifier', href: '/pay-stub-calculator/' },
            { label: 'Bonus & RSU Tax Calculator', href: '/bonus-tax-calculator/' },
            { label: '1099 vs. W-2 Tax Calculator', href: '/1099-vs-w2-calculator/' },
            { label: '2027 IRS Tax Tables', href: '/methodology/' },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleLink(e, item.href)}
              className="inline-flex items-center gap-1 text-[#0B0D0E] hover:underline underline-offset-4"
            >
              <span>{item.label}</span>
              <ArrowRight className="w-3 h-3" />
            </a>
          ))}
        </nav>
      </section>
    </div>
  );
}
