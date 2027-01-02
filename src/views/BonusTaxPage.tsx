import { shareScenario, readScenario } from '../lib/privateLink';
import { AlertTriangle, ArrowRight, Check, CheckCircle2, Download, Link2 } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { SlidingSwitch } from '../components/SlidingSwitch';
import { formatCurrency, formatPercent, round2 } from '../lib/calc/helpers';
import { calculateBonusWithholding } from '../lib/calc/obbba';
import {
  RuleUnavailablePanel,
  useRuleManifestScope,
} from '../lib/maintenance/manifestGuard';
import { getLocalOptionsForState } from '../lib/tax/locals';
import { getAllStates, getStateRules } from '../lib/tax/states';
import type { FilingStatus, PayFrequency, StateCode, SupportedTaxYear } from '../lib/tax/types';

interface BonusTaxPageProps {
  searchQuery?: string;
  navSyncNonce?: number;
  onNavigate?: (path: string) => void;
}

const INPUT_CLASS =
  'w-full px-3 py-2 bg-white border border-[#D4D4CC] rounded-[3px] text-sm text-[#0B0D0E] focus:outline-none focus:ring-1 focus:ring-[#0B0D0E] focus:border-[#0B0D0E]';

const VALID_FILING = new Set<string>(['single', 'mfj', 'mfs', 'hoh']);
const VALID_FREQ = new Set<string>(['weekly', 'biweekly', 'semimonthly', 'monthly']);
const VALID_STATES = new Set<string>(getAllStates(2027).map((s) => s.code));

export function readInitialBonusParams(search = '') {
  const defaults = {
    taxYear: 2027 as SupportedTaxYear,
    payDate: '2027-02-15',
    payFrequency: 'biweekly' as PayFrequency,
    stateCode: 'TX' as StateCode,
    localId: 'TX_NONE',
    filingStatus: 'single' as FilingStatus,
    regularSalary: 100000,
    bonusAmount: 10000,
    bonus401kPercent: 0,
    ytdBonusWages: 0,
    ytdSsWages: 60000,
    isSeparatelyStated: true,
    hasRegularWithholding: true,
  };
  if (!search) return defaults;
  const p = new URLSearchParams(search);
  const taxYear: SupportedTaxYear = p.get('y') === '2026' ? 2026 : 2027;
  const stRaw = p.get('st')?.toUpperCase();
  const stateCode: StateCode =
    stRaw && VALID_STATES.has(stRaw) ? (stRaw as StateCode) : defaults.stateCode;
  const validLocals = getLocalOptionsForState(stateCode);
  const locRaw = p.get('loc');
  const localId =
    locRaw && validLocals.some((o) => o.id === locRaw)
      ? locRaw
      : getStateRules(stateCode, taxYear).defaultLocalId;
  const fsRaw = p.get('fs');
  const filingStatus: FilingStatus =
    fsRaw && VALID_FILING.has(fsRaw) ? (fsRaw as FilingStatus) : defaults.filingStatus;
  const freqRaw = p.get('freq');
  const payFrequency: PayFrequency =
    freqRaw && VALID_FREQ.has(freqRaw) ? (freqRaw as PayFrequency) : defaults.payFrequency;
  const num = (key: string, fallback: number, max: number) => {
    const raw = p.get(key);
    if (raw === null || raw.trim() === '') return fallback;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.min(max, n) : fallback;
  };
  const dtRaw = p.get('dt');
  const payDate =
    dtRaw && /^202[67]-\d{2}-\d{2}$/.test(dtRaw)
      ? `${taxYear}${dtRaw.slice(4)}`
      : taxYear === 2027
        ? '2027-02-15'
        : '2026-07-15';

  return {
    taxYear,
    payDate,
    payFrequency,
    stateCode,
    localId,
    filingStatus,
    regularSalary: num('sal', defaults.regularSalary, 50_000_000),
    bonusAmount: num('bon', defaults.bonusAmount, 50_000_000),
    bonus401kPercent: num('k401p', defaults.bonus401kPercent, 100),
    ytdBonusWages: num('ybon', defaults.ytdBonusWages, 50_000_000),
    ytdSsWages: num('yfica', defaults.ytdSsWages, 50_000_000),
    isSeparatelyStated: p.get('sep') !== '0',
    hasRegularWithholding: p.get('regwh') !== '0',
  };
}

export function BonusTaxPage({ searchQuery, navSyncNonce = 0, onNavigate }: BonusTaxPageProps) {
  const effectiveSearch =
    searchQuery !== undefined
      ? searchQuery
      : typeof window !== 'undefined'
        ? readScenario()
        : '';

  const initial = useMemo(() => readInitialBonusParams(effectiveSearch), []);
  const [taxYear, setTaxYear] = useState<SupportedTaxYear>(initial.taxYear);
  const [payDate, setPayDate] = useState<string>(initial.payDate);
  const [payFrequency, setPayFrequency] = useState<PayFrequency>(initial.payFrequency);
  const [stateCode, setStateCode] = useState<StateCode>(initial.stateCode);
  const [localId, setLocalId] = useState<string>(initial.localId);
  const [filingStatus, setFilingStatus] = useState<FilingStatus>(initial.filingStatus);
  const [regularSalary, setRegularSalary] = useState<number>(initial.regularSalary);
  const [bonusAmount, setBonusAmount] = useState<number>(initial.bonusAmount);
  const [bonus401kPercent, setBonus401kPercent] = useState<number>(initial.bonus401kPercent);
  const [ytdBonusWages, setYtdBonusWages] = useState<number>(initial.ytdBonusWages);
  const [ytdSsWages, setYtdSsWages] = useState<number>(initial.ytdSsWages);
  const [ytdMedWages, setYtdMedWages] = useState<number>(initial.ytdSsWages);
  const [isSeparatelyStated, setIsSeparatelyStated] = useState<boolean>(initial.isSeparatelyStated);
  const [hasRegularWithholding, setHasRegularWithholding] = useState<boolean>(
    initial.hasRegularWithholding
  );
  const [copiedLink, setCopiedLink] = useState(false);

  const prevNavRef = useRef({ search: effectiveSearch, nonce: navSyncNonce });
  useEffect(() => {
    const prev = prevNavRef.current;
    if (prev.search === effectiveSearch && prev.nonce === navSyncNonce) return;
    prevNavRef.current = { search: effectiveSearch, nonce: navSyncNonce };
    const next = readInitialBonusParams(effectiveSearch);
    setTaxYear(next.taxYear);
    setPayDate(next.payDate);
    setPayFrequency(next.payFrequency);
    setStateCode(next.stateCode);
    setLocalId(next.localId);
    setFilingStatus(next.filingStatus);
    setRegularSalary(next.regularSalary);
    setBonusAmount(next.bonusAmount);
    setBonus401kPercent(next.bonus401kPercent);
    setYtdBonusWages(next.ytdBonusWages);
    setYtdSsWages(next.ytdSsWages);
    setYtdMedWages(next.ytdSsWages);
    setIsSeparatelyStated(next.isSeparatelyStated);
    setHasRegularWithholding(next.hasRegularWithholding);
  }, [effectiveSearch, navSyncNonce]);

  const states = getAllStates(taxYear);
  const localOptions = getLocalOptionsForState(stateCode);

  const handleTaxYearChange = (yr: SupportedTaxYear) => {
    setTaxYear(yr);
    setPayDate(yr === 2027 ? '2027-02-15' : '2026-07-15');
    if (yr === 2027 && stateCode === 'PA' && localId === 'PA_NONE') {
      setLocalId('PA_PHILA_RES');
    }
  };

  const handlePayDateChange = (nextDate: string) => {
    if (!nextDate || !/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
      setPayDate(taxYear === 2027 ? '2027-02-15' : '2026-07-15');
      return;
    }
    const yr = Number(nextDate.slice(0, 4));
    if (yr === 2026 || yr === 2027) {
      setTaxYear(yr);
      setPayDate(nextDate);
      if (yr === 2027 && stateCode === 'PA' && localId === 'PA_NONE') {
        setLocalId('PA_PHILA_RES');
      }
      return;
    }
    const clampedYr: SupportedTaxYear = yr < 2026 ? 2026 : 2027;
    setTaxYear(clampedYr);
    setPayDate(clampedYr === 2026 ? '2026-01-01' : '2027-12-31');
    if (clampedYr === 2027 && stateCode === 'PA' && localId === 'PA_NONE') {
      setLocalId('PA_PHILA_RES');
    }
  };

  const result = useMemo(
    () =>
      calculateBonusWithholding({
        taxYear,
        payDate,
        payFrequency,
        stateCode,
        localId,
        filingStatus,
        regularAnnualSalary: regularSalary,
        bonusAmount,
        bonus401kPercent,
        ytdBonusWages,
        ytdEmployerSsTaxableWages: ytdSsWages,
        ytdEmployerMedicareTaxableWages: ytdMedWages,
        isSeparatelyStated,
        hasRegularWageWithholdingInCurrentOrPriorYear: hasRegularWithholding,
      }),
    [
      taxYear,
      payDate,
      payFrequency,
      stateCode,
      localId,
      filingStatus,
      regularSalary,
      bonusAmount,
      bonus401kPercent,
      ytdBonusWages,
      ytdSsWages,
      ytdMedWages,
      isSeparatelyStated,
      hasRegularWithholding,
    ]
  );

  const handleShareBonusLink = () => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams();
    p.set('y', String(taxYear));
    p.set('st', stateCode);
    if (localOptions.length > 1) p.set('loc', localId);
    p.set('fs', filingStatus);
    p.set('freq', payFrequency);
    p.set('sal', String(Math.round(regularSalary)));
    p.set('bon', String(Math.round(bonusAmount)));
    if (bonus401kPercent > 0) p.set('k401p', String(bonus401kPercent));
    if (ytdBonusWages > 0) p.set('ybon', String(Math.round(ytdBonusWages)));
    p.set('yfica', String(Math.round(ytdSsWages)));
    if (!isSeparatelyStated) p.set('sep', '0');
    if (!hasRegularWithholding) p.set('regwh', '0');
    p.set('dt', payDate);
    const query = `?${p.toString()}`;
    const fullUrl = shareScenario(query);
    if (!fullUrl) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(fullUrl).catch(() => {});
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const requestedBonus401k = round2(bonusAmount * (bonus401kPercent / 100));
  const isBonus401kCapped =
    result.bonus401kDeferral > 0 && requestedBonus401k - result.bonus401kDeferral > 0.01;
  const bonus401kCapBadge =
    result.bonus401kCapReason === 'net_pay_floor'
      ? 'capped to cover FICA & taxes'
      : `IRS ${taxYear} cap applied`;

  const scopeAccess = useRuleManifestScope({
    jurisdiction: stateCode,
    localId,
    taxYear,
    payDate,
  });

  const handleExportBonusCsv = async () => {
    if (scopeAccess.blocked || !(await scopeAccess.revalidate())) return;
    const rows: Array<[string, string, string]> = [
      ['Bonus Tax Component', 'Flat Method ($)', 'Aggregate Method ($)'],
      ['Gross Bonus Payment', bonusAmount.toFixed(2), bonusAmount.toFixed(2)],
    ];
    if (result.bonus401kDeferral > 0) {
      rows.push([
        `Pre-Tax 401(k) Deferral (${bonus401kPercent}%${isBonus401kCapped ? ` · ${bonus401kCapBadge}` : ''})`,
        (-result.bonus401kDeferral).toFixed(2),
        (-result.bonus401kDeferral).toFixed(2),
      ]);
    }
    rows.push(
      [
        'Federal Income Tax Withheld',
        (-result.flatFederalWithholding).toFixed(2),
        (-result.aggregateFederalWithholding).toFixed(2),
      ],
      [
        'Social Security (6.2%)',
        (-result.socialSecurityWithholding).toFixed(2),
        (-result.socialSecurityWithholding).toFixed(2),
      ],
      [
        'Medicare (1.45% + Addl 0.9%)',
        (-(result.medicareWithholding + result.additionalMedicareWithholding)).toFixed(2),
        (-(result.medicareWithholding + result.additionalMedicareWithholding)).toFixed(2),
      ],
      [
        `${stateCode} State, Local & Mandatory Insurance`,
        (-(result.flatStateAndLocalWithholding + result.mandatoryProgramWithholding)).toFixed(2),
        (-(result.stateAndLocalWithholding + result.mandatoryProgramWithholding)).toFixed(2),
      ],
      ['Net Bonus Take-Home', result.netBonusFlat.toFixed(2), result.netBonusAggregate.toFixed(2)]
    );
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bonus-tax-${taxYear}-${stateCode.toLowerCase()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-[#D4D4CC] grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
        <div className="lg:col-span-8 space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
            [ mod. 03 — IRS Publication 15 § 7 Supplemental Wages · 22% Flat vs. Aggregate ]
          </p>
          <h1 className="font-blueprint text-3xl sm:text-[40px] font-bold tracking-[-0.03em] text-[#0B0D0E] leading-tight">
            Bonus Tax Calculator ({taxYear}) — 22% Flat vs. Aggregate
          </h1>
        </div>
        <div className="lg:col-span-4">
          <p className="text-[14px] text-[#4D5154] leading-relaxed">
            Verify all three IRS Pub 15 preconditions for the 22% Flat supplemental rate and compare paycheck withholding against actual year-end tax liability.
          </p>
        </div>
      </div>

      <div className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
        <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] text-[#54585A]">
          <span>[ fig. 01 — supplemental withholding &amp; $1M 37% tier engine ]</span>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Bonus scenario presets">
            {[
              {
                label: '$10K Standard',
                apply: () => {
                  setBonusAmount(10000);
                  setRegularSalary(100000);
                  setBonus401kPercent(0);
                  setYtdBonusWages(0);
                  setYtdSsWages(60000);
                  setYtdMedWages(60000);
                  setIsSeparatelyStated(true);
                  setHasRegularWithholding(true);
                },
              },
              {
                label: '$50K RSU/Bonus',
                apply: () => {
                  setBonusAmount(50000);
                  setRegularSalary(180000);
                  setBonus401kPercent(0);
                  setYtdBonusWages(0);
                  setYtdSsWages(160000);
                  setYtdMedWages(160000);
                  setIsSeparatelyStated(true);
                  setHasRegularWithholding(true);
                },
              },
              {
                label: '$1.2M (37% Tier)',
                apply: () => {
                  setBonusAmount(300000);
                  setRegularSalary(400000);
                  setBonus401kPercent(0);
                  setYtdBonusWages(900000);
                  setYtdSsWages(900000);
                  setYtdMedWages(900000);
                  setIsSeparatelyStated(true);
                  setHasRegularWithholding(true);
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
              onClick={handleShareBonusLink}
              aria-label="Copy shareable bonus scenario link"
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
                onClick={() => void handleExportBonusCsv()}
                aria-label="Export bonus tax comparison as CSV"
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
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="bonus-amt" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Bonus / Commission ($)
                </label>
                <input
                  id="bonus-amt"
                  type="number"
                  min={0}
                  step={500}
                  value={bonusAmount}
                  onChange={(e) => setBonusAmount(Math.max(0, Number(e.target.value) || 0))}
                  className={`${INPUT_CLASS} font-mono text-base font-semibold tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="bonus-reg-sal" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Regular Annual Salary ($)
                </label>
                <input
                  id="bonus-reg-sal"
                  type="number"
                  min={0}
                  step={5000}
                  value={regularSalary}
                  onChange={(e) => setRegularSalary(Math.max(0, Number(e.target.value) || 0))}
                  className={`${INPUT_CLASS} font-mono text-base font-semibold tabular-nums`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Tax Year
                </span>
                <SlidingSwitch<SupportedTaxYear>
                  ariaLabel="Bonus Tax Year"
                  controlRole="group"
                  tone="obsidian"
                  className="w-full"
                  value={taxYear}
                  onChange={handleTaxYearChange}
                  options={[
                    { value: 2026, label: '2026 archive' },
                    { value: 2027, label: '2027' },
                  ]}
                />
              </div>
              <div>
                <label htmlFor="bonus-filing" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Filing Status
                </label>
                <select
                  id="bonus-filing"
                  value={filingStatus}
                  onChange={(e) => setFilingStatus(e.target.value as FilingStatus)}
                  className={INPUT_CLASS}
                >
                  <option value="single">Single</option>
                  <option value="mfj">Married Filing Jointly</option>
                  <option value="mfs">Married Filing Separately</option>
                  <option value="hoh">Head of Household</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="bonus-freq" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Pay Frequency
                </label>
                <select
                  id="bonus-freq"
                  value={payFrequency}
                  onChange={(e) => setPayFrequency(e.target.value as PayFrequency)}
                  className={INPUT_CLASS}
                >
                  <option value="weekly">Weekly (52/yr)</option>
                  <option value="biweekly">Biweekly (26/yr)</option>
                  <option value="semimonthly">Semi-Monthly (24/yr)</option>
                  <option value="monthly">Monthly (12/yr)</option>
                </select>
              </div>
              <div>
                <label htmlFor="bonus-pay-date" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Pay Date
                </label>
                <input
                  id="bonus-pay-date"
                  type="date"
                  min="2026-01-01"
                  max="2027-12-31"
                  value={payDate}
                  onChange={(e) => handlePayDateChange(e.target.value)}
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="bonus-state" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  State
                </label>
                <select
                  id="bonus-state"
                  value={stateCode}
                  onChange={(e) => {
                    const next = e.target.value as StateCode;
                    setStateCode(next);
                    setLocalId(getStateRules(next, taxYear).defaultLocalId);
                  }}
                  className={INPUT_CLASS}
                >
                  {states.map((st) => (
                    <option key={st.code} value={st.code}>
                      {st.name} ({st.code})
                    </option>
                  ))}
                </select>
              </div>
              {localOptions.length > 1 && (
                <div>
                  <label htmlFor="bonus-local" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                    Local Jurisdiction
                  </label>
                  <select
                    id="bonus-local"
                    value={localId}
                    onChange={(e) => setLocalId(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {localOptions.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.shortLabel}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label htmlFor="bonus-401k-pct" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1.5">
                  Bonus 401(k) Deferral (%)
                </label>
                <input
                  id="bonus-401k-pct"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={bonus401kPercent}
                  onChange={(e) =>
                    setBonus401kPercent(Math.min(100, Math.max(0, Number(e.target.value) || 0)))
                  }
                  className={`${INPUT_CLASS} font-mono tabular-nums`}
                />
                <p className="mt-1 text-[11px] text-[#6B7073] leading-snug">
                  Lowers federal &amp; conforming state tax; FICA still applies.
                </p>
              </div>
            </div>

            {/* 3 Mandatory Flat-Method Preconditions */}
            <div className="space-y-3 pt-4 border-t border-[#E5E5DF]">
              <h2 className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#0B0D0E]">
                IRS Pub 15 Flat 22% Precondition Checks
              </h2>
              <label className="flex items-start gap-2.5 text-xs text-[#2B3033] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isSeparatelyStated}
                  onChange={(e) => setIsSeparatelyStated(e.target.checked)}
                  className="mt-0.5 rounded-[2px] border-[#D4D4CC] accent-[#0B0D0E]"
                />
                <span>
                  <strong>1. Separately Stated:</strong> Bonus is paid separately or explicitly itemized apart from regular wages.
                </span>
              </label>
              <label className="flex items-start gap-2.5 text-xs text-[#2B3033] cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasRegularWithholding}
                  onChange={(e) => setHasRegularWithholding(e.target.checked)}
                  className="mt-0.5 rounded-[2px] border-[#D4D4CC] accent-[#0B0D0E]"
                />
                <span>
                  <strong>2. Prior/Current Regular Wage Withholding:</strong> Employer withheld federal income tax from regular wages in the current or prior calendar year.
                </span>
              </label>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label htmlFor="ytd-bonus" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1">
                    3. YTD Supplemental ($)
                  </label>
                  <input
                    id="ytd-bonus"
                    type="number"
                    min={0}
                    step={10000}
                    value={ytdBonusWages}
                    onChange={(e) => setYtdBonusWages(Math.max(0, Number(e.target.value) || 0))}
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="ytd-ss-bonus" className="block font-mono text-[11px] uppercase text-[#54585A] mb-1">
                    YTD Employer FICA ($)
                  </label>
                  <input
                    id="ytd-ss-bonus"
                    type="number"
                    min={0}
                    step={10000}
                    value={ytdSsWages}
                    onChange={(e) => {
                      const v = Math.max(0, Number(e.target.value) || 0);
                      setYtdSsWages(v);
                      setYtdMedWages(v);
                    }}
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white p-6 space-y-6">
            {scopeAccess.blocked ? (
              <RuleUnavailablePanel
                access={scopeAccess}
                scopeLabel={`${stateCode} · ${taxYear} · ${payDate}`}
                onSwitchTo2026={taxYear === 2027 ? () => handleTaxYearChange(2026) : undefined}
              />
            ) : (
              <>
            {result.preconditionAlerts.length > 0 ? (
              <div className="p-4 rounded-[3px] bg-[#FEF9EE] border border-[#E6B85C] space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#7C4706]">
                  <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0" />
                  <span>
                    {result.recommendedMethod === 'aggregate'
                      ? 'IRS Pub 15 Requires Aggregate Method'
                      : 'Supplemental Threshold Rule Triggered'}
                  </span>
                </div>
                <ul className="space-y-1 text-xs text-[#7C4706]/90 list-disc pl-4">
                  {result.preconditionAlerts.map((a, idx) => (
                    <li key={idx}>{a}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="p-4 rounded-[3px] bg-[#F7F7F3] border border-[#D4D4CC] flex items-center gap-2.5 text-sm text-[#0B0D0E]">
                <CheckCircle2 className="w-4 h-4 text-[#0B0D0E] shrink-0" />
                <span>
                  All 3 IRS Pub 15 Flat-Rate preconditions satisfied — employer may use the <strong>22% Flat Method</strong> ({formatCurrency(result.flatFederalWithholding)} federal withholding).
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                className={`p-4 rounded-[3px] border transition-colors duration-200 ${
                  result.recommendedMethod === 'flat'
                    ? 'bg-[#0B0D0E] text-white border-[#0B0D0E]'
                    : 'bg-[#F7F7F3] text-[#0B0D0E] border-[#D4D4CC]'
                }`}
              >
                <p
                  className={`font-mono text-[10px] uppercase tracking-wider ${
                    result.recommendedMethod === 'flat' ? 'text-[#9BA1A6]' : 'text-[#54585A]'
                  }`}
                >
                  Net Bonus — Flat ({bonusAmount > 0 ? formatPercent(result.flatEffectiveFedRate, 1) : '22.0%'} Fed)
                </p>
                <p
                  className={`font-mono text-2xl sm:text-3xl font-semibold tabular-nums mt-1.5 ${
                    result.recommendedMethod === 'flat' ? 'text-[#C4F82A]' : 'text-[#0B0D0E]'
                  }`}
                >
                  <AnimatedNumber
                    data-testid="bonus-net-flat"
                    value={result.netBonusFlat}
                    format={formatCurrency}
                    duration={190}
                  />
                </p>
              </div>
              <div
                className={`p-4 rounded-[3px] border transition-colors duration-200 ${
                  result.recommendedMethod === 'aggregate'
                    ? 'bg-[#0B0D0E] text-white border-[#0B0D0E]'
                    : 'bg-[#F7F7F3] text-[#0B0D0E] border-[#D4D4CC]'
                }`}
              >
                <p
                  className={`font-mono text-[10px] uppercase tracking-wider ${
                    result.recommendedMethod === 'aggregate' ? 'text-[#9BA1A6]' : 'text-[#54585A]'
                  }`}
                >
                  Net Bonus — Aggregate Method
                </p>
                <p
                  className={`font-mono text-2xl sm:text-3xl font-semibold tabular-nums mt-1.5 ${
                    result.recommendedMethod === 'aggregate' ? 'text-[#C4F82A]' : 'text-[#0B0D0E]'
                  }`}
                >
                  <AnimatedNumber
                    data-testid="bonus-net-aggregate"
                    value={result.netBonusAggregate}
                    format={formatCurrency}
                    duration={190}
                  />
                </p>
              </div>
            </div>

            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b-2 border-[#0B0D0E] font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
                  <th className="py-2.5 text-left font-medium">Bonus Tax Component</th>
                  <th className="py-2.5 text-right font-medium">Flat Method</th>
                  <th className="py-2.5 text-right font-medium">Aggregate Method</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE6]">
                <tr className="font-semibold text-[#0B0D0E]">
                  <td className="py-2.5">Gross Bonus Payment</td>
                  <td className="py-2.5 text-right font-mono tabular-nums">{formatCurrency(bonusAmount)}</td>
                  <td className="py-2.5 text-right font-mono tabular-nums">{formatCurrency(bonusAmount)}</td>
                </tr>
                {result.bonus401kDeferral > 0 && (
                  <tr>
                    <td className="py-2 text-[#2B3033]">
                      Pre-Tax 401(k) Deferral ({bonus401kPercent}%
                      {isBonus401kCapped ? (
                        <span
                          data-testid="bonus-401k-cap-badge"
                          className="ml-1 font-mono text-[11px] text-[#7C4706]"
                        >
                          · {bonus401kCapBadge}
                        </span>
                      ) : null}
                      )
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums">
                      -{formatCurrency(result.bonus401kDeferral)}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums">
                      -{formatCurrency(result.bonus401kDeferral)}
                    </td>
                  </tr>
                )}
                <tr>
                  <td className="py-2 text-[#2B3033]">Federal Income Tax Withheld</td>
                  <td className="py-2 text-right font-mono tabular-nums">
                    {result.flatFederalWithholding > 0 ? `-${formatCurrency(result.flatFederalWithholding)}` : '$0.00'}
                  </td>
                  <td className="py-2 text-right font-mono tabular-nums">
                    {result.aggregateFederalWithholding > 0 ? `-${formatCurrency(result.aggregateFederalWithholding)}` : '$0.00'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 text-[#2B3033]">Social Security (6.2% respecting YTD cap)</td>
                  <td className="py-2 text-right font-mono tabular-nums">
                    {result.socialSecurityWithholding > 0 ? `-${formatCurrency(result.socialSecurityWithholding)}` : '$0.00'}
                  </td>
                  <td className="py-2 text-right font-mono tabular-nums">
                    {result.socialSecurityWithholding > 0 ? `-${formatCurrency(result.socialSecurityWithholding)}` : '$0.00'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 text-[#2B3033]">Medicare (1.45% + Addl 0.9% if &gt;$200K YTD)</td>
                  <td className="py-2 text-right font-mono tabular-nums">
                    {result.medicareWithholding + result.additionalMedicareWithholding > 0
                      ? `-${formatCurrency(result.medicareWithholding + result.additionalMedicareWithholding)}`
                      : '$0.00'}
                  </td>
                  <td className="py-2 text-right font-mono tabular-nums">
                    {result.medicareWithholding + result.additionalMedicareWithholding > 0
                      ? `-${formatCurrency(result.medicareWithholding + result.additionalMedicareWithholding)}`
                      : '$0.00'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 text-[#2B3033]">{stateCode} State, Local &amp; Mandatory Insurance</td>
                  <td className="py-2 text-right font-mono tabular-nums">
                    {result.flatStateAndLocalWithholding + result.mandatoryProgramWithholding > 0
                      ? `-${formatCurrency(result.flatStateAndLocalWithholding + result.mandatoryProgramWithholding)}`
                      : '$0.00'}
                  </td>
                  <td className="py-2 text-right font-mono tabular-nums">
                    {result.stateAndLocalWithholding + result.mandatoryProgramWithholding > 0
                      ? `-${formatCurrency(result.stateAndLocalWithholding + result.mandatoryProgramWithholding)}`
                      : '$0.00'}
                  </td>
                </tr>
              </tbody>
            </table>

            {result.stateSupplementalNote && (
              <div
                data-testid="bonus-state-supp-note"
                className="p-3.5 rounded-[3px] bg-[#FCFCFA] border border-[#D4D4CC] text-xs text-[#2B3033] leading-relaxed"
              >
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0B0D0E] block mb-1">
                  {stateCode} State Supplemental Withholding Rule
                </span>
                {result.stateSupplementalNote}
              </div>
            )}

            <div className="p-4 rounded-[3px] bg-[#F7F7F3] border border-[#D4D4CC] text-xs text-[#2B3033] space-y-1.5">
              <h2 className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#0B0D0E]">
                Year-End Annual Return Reconciliation
              </h2>
              <p className="leading-relaxed">
                Withholding is not your final tax rate. Based on your {formatCurrency(regularSalary)} regular salary
                {ytdBonusWages > 0 ? ` plus ${formatCurrency(ytdBonusWages)} prior YTD supplemental wages` : ''}, this bonus adds{' '}
                <strong className="font-mono text-[#0B0D0E]">{formatCurrency(result.annualActualFederalTaxImpact)}</strong> in actual annual federal tax.{' '}
                {result.recommendedMethod === 'aggregate' ? (
                  <>
                    Under the required <strong>Aggregate method</strong> ({formatCurrency(result.aggregateFederalWithholding)} withheld), you are projected to{' '}
                    <strong className="text-[#0B0D0E]">
                      {result.aggregateFederalWithholding - result.annualActualFederalTaxImpact >= 0
                        ? `receive a ${formatCurrency(result.aggregateFederalWithholding - result.annualActualFederalTaxImpact)} federal refund`
                        : `owe ${formatCurrency(Math.abs(result.aggregateFederalWithholding - result.annualActualFederalTaxImpact))} additional federal tax`}
                    </strong>{' '}
                    when filing your return.
                  </>
                ) : (
                  <>
                    Under the <strong>{bonusAmount > 0 ? formatPercent(result.flatEffectiveFedRate, 1) : '22.0%'} Flat method</strong>, you are projected to{' '}
                    <strong className="text-[#0B0D0E]">
                      {result.expectedRefundOrDueFromFlat >= 0
                        ? `receive a ${formatCurrency(result.expectedRefundOrDueFromFlat)} federal refund`
                        : `owe ${formatCurrency(Math.abs(result.expectedRefundOrDueFromFlat))} additional federal tax`}
                    </strong>{' '}
                    when filing your return.
                  </>
                )}
              </p>
              {result.recommendedMethod === 'flat' && Math.abs(result.expectedStateRefundOrDueFromFlat) >= 1 && (
                <p className="leading-relaxed text-[#4D5154]">
                  State reconciliation ({stateCode}): Statutory flat supplemental withholding ({formatCurrency(result.flatStateAndLocalWithholding)}) vs. marginal state/local tax ({formatCurrency(result.stateAndLocalWithholding)}) implies{' '}
                  <strong className="font-mono text-[#0B0D0E]">
                    {result.expectedStateRefundOrDueFromFlat >= 0
                      ? `a ${formatCurrency(result.expectedStateRefundOrDueFromFlat)} state refund`
                      : `${formatCurrency(Math.abs(result.expectedStateRefundOrDueFromFlat))} additional state tax due`}
                  </strong>{' '}
                  at filing.
                  {result.mandatoryProgramWithholding > 0
                    ? ` (Mandatory state payroll insurance of ${formatCurrency(result.mandatoryProgramWithholding)} is separate and non-refundable.)`
                    : ''}
                </p>
              )}
            </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 2027 State Supplemental Bonus Withholding Reference Table */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
        <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 font-mono text-[11px] text-[#54585A]">
          [ fig. 02 — 2027 state supplemental bonus &amp; rsu withholding rates ]
        </div>
        <div className="p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
              2027 State Supplemental Withholding Rates: Bonuses, Commissions, RSUs &amp; Severance
            </h2>
            <p className="text-sm text-[#4D5154]">
              IRS Publication 15 applies the same 22% federal supplemental flat rate (37% above $1,000,000 YTD) across bonuses, sales commissions, vesting RSUs, severance packages, and lump-sum PTO payout checks—so this tool works directly as a commission tax calculator, RSU tax calculator, and severance tax calculator.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b-2 border-[#0B0D0E] font-mono text-[10px] uppercase tracking-wider text-[#54585A]">
                  <th className="py-2.5 pr-3 text-left font-medium">Jurisdiction</th>
                  <th className="py-2.5 pr-3 text-left font-medium">Supplemental Flat Rate</th>
                  <th className="py-2.5 text-left font-medium">Statutory Payroll Nuance (Bonuses, RSUs &amp; Commissions)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE6]">
                {[
                  {
                    state: 'California (CA)',
                    rate: '10.23% (Bonuses / Stock)',
                    note: 'EDD mandates 10.23% on bonuses & stock options (6.6% on other supplemental wages like commissions) plus uncapped CA SDI (1.30% in 2026 / 1.40% in 2027).',
                  },
                  {
                    state: 'New York (NY + NYC)',
                    rate: '11.70% NY (+4.25% NYC)',
                    note: 'Combined 15.95% state+city supplemental withholding for NYC residents—often exceeding actual marginal tax for earners under $250K, producing a state refund.',
                  },
                  {
                    state: 'New Jersey (NJ)',
                    rate: '6.37% – 10.75%',
                    note: 'Employers may use the NJ supplemental rate table or aggregate method; NJ SDI/FLI caps still apply up to the statutory wage ceiling.',
                  },
                  {
                    state: 'Illinois (IL) & Pennsylvania (PA)',
                    rate: '4.95% IL · 3.07% PA',
                    note: 'Flat-tax states withhold bonuses at their exact statutory flat rate (plus Philadelphia 3.74%/3.735% resident wage tax if working/living in Philly).',
                  },
                  {
                    state: 'Massachusetts (MA)',
                    rate: '5.00% (+4% > $1M)',
                    note: '5.00% standard supplemental withholding; high earners crossing the $1M surtax threshold face an additional 4% Fair Share surtax at filing.',
                  },
                  {
                    state: 'Georgia (GA) & North Carolina (NC)',
                    rate: taxYear === 2027 ? 'GA 4.99% · NC 3.59%' : 'GA 4.99% · NC 4.09%',
                    note: 'Georgia uses a tiered supplemental table (2.0%–4.99% per the 2027 Employer’s Tax Guide); North Carolina uses its statutory flat rate + 0.10% (3.59% in 2027 / 4.09% in 2026).',
                  },
                  {
                    state: 'Virginia (VA) & Ohio (OH)',
                    rate: '5.75% VA · 3.50% OH',
                    note: 'VA mandates 5.75% supplemental flat withholding; OH mandates 3.50% state supplemental withholding plus applicable municipal city tax (1.8%–2.5%).',
                  },
                  {
                    state: 'TX, FL, WA, NV, TN, WY, SD, AK, NH',
                    rate: '0.00% State Income Tax',
                    note: 'Zero state supplemental income tax withholding. Washington bonuses remain subject to WA Cares (0.58% uncapped) and WA PFML up to the SS cap.',
                  },
                ].map((row) => (
                  <tr key={row.state} className="warp-row-hover">
                    <td className="py-2.5 pr-3 font-semibold text-[#0B0D0E] whitespace-nowrap">{row.state}</td>
                    <td className="py-2.5 pr-3 font-mono font-semibold text-[#0B0D0E] whitespace-nowrap">{row.rate}</td>
                    <td className="py-2.5 text-[#35393C] leading-relaxed">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 border-t border-[#ECECE6] text-sm text-[#2B3033] leading-relaxed">
            <div className="space-y-2">
              <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
                Why RSUs &amp; High-Income Bonuses Often Under-Withhold at 22%
              </h3>
              <p>
                Most public-company RSU vestings default to 22% federal statutory withholding under IRS Pub 15. If your regular salary already places you in the <strong>32%, 35%, or 37%</strong> federal marginal bracket, 22% withholding leaves a 10%–15% federal tax gap due next April unless you increase W-4 Step 4(c) extra withholding or submit quarterly Form 1040-ES payments.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
                Does Contributing 401(k) From a Bonus Reduce the 22% Tax?
              </h3>
              <p>
                Yes—traditional pre-tax 401(k) deferrals withheld from a bonus check lower both federal supplemental taxable wages (saving 22% immediately) and conforming state supplemental wages, though Social Security (up to the $184,500/$192,300 cap) and Medicare still apply to the full gross bonus.
              </p>
            </div>
          </div>
        </div>
      </section>

      <nav
        aria-label="Related paycheck and supplemental tax tools"
        className="bg-white border border-[#D4D4CC] rounded-[4px] p-4 flex flex-wrap items-center justify-between gap-3"
      >
        <span className="font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
          [ related modules ]
        </span>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono">
          {[
            { label: 'US Paycheck Calculator', href: '/' },
            { label: 'W-4 Withholding Calculator', href: '/w4-calculator/' },
            { label: 'Relocation Salary Comparison', href: '/compare/' },
            { label: 'NYC & NY Pay Stub Calculator', href: '/paycheck-calculator/new-york/' },
            { label: 'California Paycheck Calculator', href: '/paycheck-calculator/california/' },
            { label: 'Overtime Tax Calculator', href: '/overtime-tax-calculator/' },
            { label: '2027 IRS Tax Tables', href: '/methodology/' },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => {
                if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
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
