import { ArrowRight, ExternalLink, Search, X } from 'lucide-react';
import React, { useState } from 'react';
import { SlidingSwitch } from '../components/SlidingSwitch';
import { formatCurrencyWhole } from '../lib/calc/helpers';
import { getStateConformity } from '../lib/tax/conformity';
import { FEDERAL_RULES_2026, FEDERAL_RULES_2027 } from '../lib/tax/federal';
import { getLocalOptionsForState } from '../lib/tax/locals';
import { STATE_RECIPROCITY_AGREEMENTS } from '../lib/tax/reciprocity';
import { getAllStates, getStateRules } from '../lib/tax/states';
import type { SupportedTaxYear } from '../lib/tax/types';

interface MethodologyPageProps {
  onNavigate?: (path: string) => void;
}

const OFFICIAL_SOURCES = [
  {
    label: 'IRS Rev. Proc. 2026-35 (2027 Federal Brackets & Standard Deductions)',
    url: 'https://www.irs.gov/pub/irs-drop/rp-26-35.pdf',
  },
  {
    label: 'IRS 2027 Tax Inflation Adjustments Release',
    url: 'https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2027-taxpayers-continue-to-benefit-from-the-working-families-tax-cuts',
  },
  {
    label: 'IRS Notice 2026-66 (2027 401(k) $25,500 & Catch-Up Limits)',
    url: 'https://www.irs.gov/newsroom/401k-limit-increases-to-25500-for-2027-ira-limit-remains-7500',
  },
  {
    label: 'IRS Rev. Proc. 2025-32 (2026 Federal Brackets & Standard Deductions)',
    url: 'https://www.irs.gov/pub/irs-drop/rp-25-32.pdf',
  },
  {
    label: 'IRS Publication 15 / 15-T (Payroll Withholding & Supplemental Rules)',
    url: 'https://www.irs.gov/publications/p15',
  },
  {
    label: 'SSA Contribution and Benefit Base (2026 $184,500 / 2027 $192,300)',
    url: 'https://www.ssa.gov/oact/cola/cbb.html',
  },
  {
    label: 'IRS OBBBA Qualified Overtime Q&A (Notice 2025-69)',
    url: 'https://www.irs.gov/newsroom/questions-and-answers-about-the-new-deduction-for-qualified-overtime-compensation',
  },
  {
    label: 'IRS OBBBA No Tax on Tips Deduction Guidance',
    url: 'https://www.irs.gov/newsroom/what-the-no-tax-on-tips-deduction-means-for-you',
  },
  {
    label: 'Georgia Dept. of Revenue (H.B. 463 4.99% Rate & Conformity)',
    url: 'https://dor.georgia.gov/taxes/important-tax-updates',
  },
  {
    label: 'Maryland DLS Local Tax Rates (2026–2027 up to 3.30%)',
    url: 'https://dls.maryland.gov/pubs/prod/NoPblTabPDF/Local_Tax_Rates.pdf',
  },
  {
    label: 'City of Philadelphia Wage Tax Employers Schedule (2026-07-01 Transition)',
    url: 'https://www.phila.gov/services/payments-assistance-taxes/taxes/business-taxes/business-taxes-by-type/wage-tax-employers/',
  },
  {
    label: 'Washington Paid Leave & WA Cares 2027 Premiums',
    url: 'https://paidleave.wa.gov/estimate-your-paid-leave-payments/',
  },
];

const STATUTORY_MATRIX_ROWS = [
  {
    item: 'Standard Deduction — Single / MFS',
    y2026: '$16,100',
    y2027: '$16,600',
    authority: 'IRS Rev. Proc. 2025-32 / 2026-35',
  },
  {
    item: 'Standard Deduction — Married Filing Jointly (MFJ)',
    y2026: '$32,200',
    y2027: '$33,200',
    authority: 'IRS Rev. Proc. 2025-32 / 2026-35',
  },
  {
    item: 'Standard Deduction — Head of Household (HoH)',
    y2026: '$24,150',
    y2027: '$24,925',
    authority: 'IRS Rev. Proc. 2025-32 / 2026-35',
  },
  {
    item: 'Child Tax Credit (Max / Refundable Cap)',
    y2026: '$2,200 / $1,700',
    y2027: '$2,300 / $1,800',
    authority: 'IRS Rev. Proc. 2025-32 / 2026-35',
  },
  {
    item: 'Social Security Tax (6.2% Employee Wage Base)',
    y2026: '$184,500 ($11,439 max)',
    y2027: '$192,300 ($11,922.60 max)',
    authority: 'SSA Contribution & Benefit Base',
  },
  {
    item: 'Medicare Base Tax (Uncapped)',
    y2026: '1.45% (no wage cap)',
    y2027: '1.45% (no wage cap)',
    authority: 'IRC § 3101(b)',
  },
  {
    item: 'Additional Medicare (+0.9%) — Withholding vs. Annual',
    y2026: '$200K YTD / $200K·$250K·$125K',
    y2027: '$200K YTD / $200K·$250K·$125K',
    authority: 'IRS Pub 15 / Form 8959',
  },
  {
    item: '401(k) / 403(b) / 457(b) Independent Deferral Limit',
    y2026: '$24,500 each pool',
    y2027: '$25,500 each pool',
    authority: 'IRS Notice 2025-67 / 2026-66',
  },
  {
    item: 'Catch-Up Contributions (Age 50–59 & 64+ / Age 60–63)',
    y2026: '$8,000 / $11,250',
    y2027: '$8,500 / $11,750',
    authority: 'SECURE 2.0 · Notice 2026-66',
  },
  {
    item: 'Defined Contribution (415(c)) Combined Limit',
    y2026: '$72,000',
    y2027: '$75,000',
    authority: 'IRS Notice 2025-67 / 2026-66',
  },
  {
    item: 'Mandatory Roth Catch-Up Prior-Year FICA Wage Threshold',
    y2026: '$150,000 (prior yr)',
    y2027: '$155,000 (prior yr)',
    authority: 'SECURE 2.0 § 603 · Notice 2026-66',
  },
  {
    item: 'Traditional / Roth IRA Limit (Under 50 / 50+ Catch-Up)',
    y2026: '$7,500 (+$1,100)',
    y2027: '$7,500 (+$1,100)',
    authority: 'IRS Notice 2026-66',
  },
  {
    item: 'HSA Contribution Limit (Self-Only / Family / Age 55+)',
    y2026: '$4,400 / $8,750 (+$1,000)',
    y2027: '$4,500 / $9,000 (+$1,000)',
    authority: 'IRS Rev. Proc. 2025-19 / 2026-24 (CA & NJ add-back)',
  },
];

export function MethodologyView({ onNavigate }: MethodologyPageProps) {
  const [year, setYear] = useState<SupportedTaxYear>(2027);
  const [registryQuery, setRegistryQuery] = useState<string>('');
  const rules = year === 2027 ? FEDERAL_RULES_2027 : FEDERAL_RULES_2026;
  const states = getAllStates(year);
  const normalizedRegistryQuery = registryQuery.trim().toLowerCase();
  const filteredStates = normalizedRegistryQuery
    ? states.filter((st) => {
        const conf = getStateConformity(st.code);
        const ins = st.mandatoryPrograms.map((p) => p.shortLabel).join(' ');
        const confTerm =
          st.taxType === 'none'
            ? 'n/a 0% no state income tax'
            : conf.overtimeDeductionConforms
              ? 'conforms'
              : 'non-conforming';
        const haystack = `${st.code} ${st.name} tier ${st.tier} ${st.taxType} ${ins} ${confTerm}`.toLowerCase();
        return haystack.includes(normalizedRegistryQuery);
      })
    : states;

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="pb-6 border-b border-[#D4D4CC] space-y-2.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
          [ spec. 01 — 4-Layer Tax Rule Architecture · Dual Pure-Function Engines ]
        </p>
        <h1 className="font-blueprint text-3xl sm:text-[40px] font-bold tracking-[-0.03em] text-[#0B0D0E] leading-tight">
          Tax Methodology &amp; 2027 IRS Tables
        </h1>
        <p className="text-[15px] text-[#4D5154] leading-relaxed">
          US Paycheck Studio separates Federal, State, Date-Versioned Local, and State-vs-Federal Conformity rules into independent layers so federal law changes are never silently misapplied to state taxes.
        </p>
      </div>

      {/* Dual Engine Comparison */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
        <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 font-mono text-[11px] text-[#54585A]">
          [ fig. 01 — dual calculation engine specification ]
        </div>
        <div className="p-6 space-y-4">
          <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
            Dual Calculation Engine Specification
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b-2 border-[#0B0D0E] font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
                  <th className="py-2.5 text-left font-medium">Dimension</th>
                  <th className="py-2.5 text-left font-medium">Payroll Withholding Engine</th>
                  <th className="py-2.5 text-left font-medium">Annual Tax Liability Engine</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE6] text-[#2B3033]">
                <tr>
                  <td className="py-2.5 font-semibold text-[#0B0D0E]">Primary Use Case</td>
                  <td className="py-2.5">Single paycheck verification, YTD FICA caps, bonus withholding</td>
                  <td className="py-2.5">Full-year take-home, offer comparison, OBBBA deductions, Net-to-Gross</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-semibold text-[#0B0D0E]">Federal Tax Method</td>
                  <td className="py-2.5">IRS Pub 15-T Percentage Method + W-4 Steps 2, 3, and 4</td>
                  <td className="py-2.5">IRS Rev. Proc. 2025-32 (2026) / Rev. Proc. 2026-35 (2027) brackets</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-semibold text-[#0B0D0E]">Additional Medicare (+0.9%)</td>
                  <td className="py-2.5">Mandatory over $200,000 YTD employer wages regardless of filing status</td>
                  <td className="py-2.5">Filing-status thresholds: Single/HoH $200K · MFJ $250K · MFS $125K</td>
                </tr>
                <tr>
                  <td className="py-2.5 font-semibold text-[#0B0D0E]">401(k) vs. 457(b) Pools</td>
                  <td className="py-2.5">Independent statutory caps ($24,500 in 2026 / $25,500 in 2027 each)</td>
                  <td className="py-2.5">Tracked separately; Section 125 reduces FICA, 401(k)/457(b) do not</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Complete 2026 vs 2027 Statutory Parameters Matrix */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
        <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#54585A]">
          <span>[ fig. 02 — 2027 official federal statutory parameters ]</span>
          <span>STRICT YEAR ISOLATION · NO SILENT FALLBACK</span>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
              2027 Official Federal Parameters Matrix
            </h2>
            <p className="text-sm text-[#4D5154] mt-1">
              Side-by-side audit of every federal deduction, credit, FICA wage base, and retirement deferral limit locked in our versioned rule tables.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b-2 border-[#0B0D0E] font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
                  <th className="py-2.5 text-left font-medium">Statutory Parameter</th>
                  <th className="py-2.5 text-left font-medium">2026 archive</th>
                  <th className="py-2.5 text-left font-medium">2027</th>
                  <th className="py-2.5 text-left font-medium">Official Citation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE6] text-xs">
                {STATUTORY_MATRIX_ROWS.map((row) => (
                  <tr key={row.item} className="hover:bg-[#F7F7F3]">
                    <td className="py-2.5 pr-3 font-medium text-[#0B0D0E]">{row.item}</td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-[#2B3033]">{row.y2026}</td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums font-semibold text-[#0B0D0E]">
                      {row.y2027}
                    </td>
                    <td className="py-2.5 font-mono text-[#54585A]">{row.authority}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Interactive 2027 Federal Tables */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
        <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 flex items-center justify-between font-mono text-[11px] text-[#54585A]">
          <span>[ fig. 03 — verified federal bracket schedules ]</span>
          <span>{rules.source_label}</span>
        </div>
        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
                {year} Federal Tax Brackets &amp; Statutory Limits
              </h2>
              <p className="font-mono text-xs text-[#54585A] mt-0.5">{rules.source_label}</p>
            </div>
            <SlidingSwitch<SupportedTaxYear>
              ariaLabel="Federal Table Tax Year"
              controlRole="group"
              tone="obsidian"
              className="min-w-[270px]"
              value={year}
              onChange={setYear}
              options={[
                { value: 2026, label: '2026 archive' },
                { value: 2027, label: '2027 Official Table' },
              ]}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-[#ECECE6] text-sm">
            <div>
              <p className="font-mono text-[11px] uppercase text-[#6B7073]">Std. Deduction (S / MFJ)</p>
              <p className="font-mono font-semibold text-[#0B0D0E] tabular-nums mt-0.5">
                {formatCurrencyWhole(rules.standardDeduction.single)} /{' '}
                {formatCurrencyWhole(rules.standardDeduction.mfj)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase text-[#6B7073]">SS Wage Base (6.2%)</p>
              <p className="font-mono font-semibold text-[#0B0D0E] tabular-nums mt-0.5">
                {formatCurrencyWhole(rules.fica.socialSecurityWageCap)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase text-[#6B7073]">401(k) / 457(b) Limit</p>
              <p className="font-mono font-semibold text-[#0B0D0E] tabular-nums mt-0.5">
                {formatCurrencyWhole(rules.retirementLimits.limit401k403b)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase text-[#6B7073]">50+ / 60–63 Catch-Up</p>
              <p className="font-mono font-semibold text-[#0B0D0E] tabular-nums mt-0.5">
                {formatCurrencyWhole(rules.retirementLimits.catchup50Plus)} /{' '}
                {formatCurrencyWhole(rules.retirementLimits.superCatchup60To63)}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b-2 border-[#0B0D0E] font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
                  <th className="py-2.5 text-left font-medium">Rate</th>
                  <th className="py-2.5 text-left font-medium">Single</th>
                  <th className="py-2.5 text-left font-medium">MFJ</th>
                  <th className="py-2.5 text-left font-medium">MFS</th>
                  <th className="py-2.5 text-left font-medium">Head of Household</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE6] font-mono text-xs tabular-nums">
                {rules.brackets.single.map((b, idx) => {
                  const mfj = rules.brackets.mfj[idx];
                  const mfs = rules.brackets.mfs[idx];
                  const hoh = rules.brackets.hoh[idx];
                  const fmtRange = (min: number, max: number | null) =>
                    max === null
                      ? `> ${formatCurrencyWhole(min)}`
                      : `${formatCurrencyWhole(min === 0 ? 0 : min + 1)} – ${formatCurrencyWhole(max)}`;
                  return (
                    <tr key={b.rate} className="hover:bg-[#F7F7F3]">
                      <td className="py-2.5 font-semibold text-[#0B0D0E]">{(b.rate * 100).toFixed(0)}%</td>
                      <td className="py-2.5 text-[#2B3033]">{fmtRange(b.min, b.max)}</td>
                      <td className="py-2.5 text-[#2B3033]">{fmtRange(mfj.min, mfj.max)}</td>
                      <td className="py-2.5 text-[#2B3033]">{fmtRange(mfs.min, mfs.max)}</td>
                      <td className="py-2.5 text-[#2B3033]">{fmtRange(hoh.min, hoh.max)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 50 States + DC Verified Tax, Local & Conformity Registry */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
        <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#54585A]">
          <span>[ fig. 04 — 50-state + dc rate, local &amp; conformity registry ({year}) ]</span>
          <span>{states.filter(st => st.status === 'verified').length} OF {states.length} STATE TABLES AVAILABLE</span>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
                State Payroll Coverage and Tax Rules ({year})
              </h2>
              <p className="text-sm text-[#4D5154] mt-1">
                A listed state table does not guarantee a complete paycheck. Pay date, local coverage and the live verification deadline also apply. Pending states have gross wage examples only.
              </p>
            </div>
            <div className="relative w-full sm:w-60">
              <Search
                className="w-3.5 h-3.5 text-[#6B7073] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={registryQuery}
                onChange={(e) => setRegistryQuery(e.target.value)}
                aria-label="Filter 50-state + DC tax registry"
                placeholder="Filter state, DC, PFML, conforms..."
                className="w-full pl-8 pr-7 py-1.5 bg-[#FCFCFA] border border-[#D4D4CC] rounded-[3px] font-mono text-xs text-[#0B0D0E] placeholder:text-[#7A7F82] focus:outline-none focus:border-[#0B0D0E] focus:bg-white"
              />
              {registryQuery && (
                <button
                  type="button"
                  onClick={() => setRegistryQuery('')}
                  aria-label="Clear registry filter"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6B7073] hover:text-[#0B0D0E] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b-2 border-[#0B0D0E] font-mono text-[10px] uppercase tracking-wider text-[#54585A]">
                  <th className="py-2.5 pr-3 text-left font-medium">State</th>
                  <th className="py-2.5 pr-3 text-left font-medium">Tier</th>
                  <th className="py-2.5 pr-3 text-left font-medium">{year} Rate / Type</th>
                  <th className="py-2.5 pr-3 text-left font-medium">Mandatory Ins.</th>
                  <th className="py-2.5 pr-3 text-left font-medium">Local Rules</th>
                  <th className="py-2.5 pr-3 text-left font-medium">OBBBA OT/Tips</th>
                  <th className="py-2.5 text-right font-medium">Effective / Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE6]">
                {filteredStates.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center font-mono text-xs text-[#54585A]">
                      No states match &ldquo;{registryQuery}&rdquo;.{' '}
                      <button
                        type="button"
                        onClick={() => setRegistryQuery('')}
                        className="underline text-[#0B0D0E] cursor-pointer"
                      >
                        Reset filter
                      </button>
                    </td>
                  </tr>
                ) : filteredStates.map((st) => {
                  const conf = getStateConformity(st.code);
                  const locals = getLocalOptionsForState(st.code);
                  const rateLabel =
                    st.taxType === 'none'
                      ? '0.00% (None)'
                      : st.taxType === 'flat' && st.flatRate
                        ? `Flat ${(st.flatRate * 100).toFixed(2)}%${st.surtax ? ' + 4% Surtax' : ''}`
                        : `Progressive (${st.brackets?.single.length ?? 0} tiers)`;
                  const insLabel =
                    st.mandatoryPrograms.length > 0
                      ? st.mandatoryPrograms.map((p) => p.shortLabel).join(', ')
                      : 'None';
                  const activeLocalSchedules = locals.filter((opt) => opt.type !== 'none');
                  const localCount =
                    activeLocalSchedules.length > 0
                      ? `${activeLocalSchedules.length} ${activeLocalSchedules.length === 1 ? 'schedule' : 'schedules'}`
                      : 'None';
                  const confLabel =
                    st.taxType === 'none'
                      ? 'N/A (0%)'
                      : conf.overtimeDeductionConforms
                        ? 'Conforms'
                        : 'Non-Conforming';
                  return (
                    <tr key={st.code} className="warp-row-hover">
                      <td className="py-2.5 pr-3 font-medium text-[#0B0D0E] whitespace-nowrap">
                        <a
                          href={`/paycheck-calculator/${st.slug}/`}
                          onClick={(e) => handleLink(e, `/paycheck-calculator/${st.slug}/`)}
                          className="group inline-flex items-center gap-1 hover:underline underline-offset-4"
                        >
                          <span className="font-mono text-[#54585A]">{st.code}</span>
                          <span>{st.name}</span>
                          <ArrowRight className="w-3 h-3 text-[#6B7073] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#0B0D0E]" />
                        </a>
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[#54585A]">Tier {st.tier}</td>
                      <td className="py-2.5 pr-3 font-mono tabular-nums text-[#0B0D0E] whitespace-nowrap">
                        {st.status === 'verified' ? rateLabel : '2026 Verified'}
                      </td>
                      <td className="py-2.5 pr-3 text-[#2B3033]">{st.status === 'verified' ? insLabel : '—'}</td>
                      <td className="py-2.5 pr-3 font-mono text-[#4D5154] whitespace-nowrap">
                        {st.status === 'verified' ? localCount : '—'}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[#2B3033] whitespace-nowrap">
                        {st.status === 'verified' ? confLabel : '—'}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-[#54585A] whitespace-nowrap">
                        {st.status !== 'verified' ? '2027 Pending' : st.code === 'PA' && year === 2027 ? 'Philadelphia · Jan–Jun only' : st.code === 'IN' ? 'Selected counties' : st.effective_date}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* US Interstate Income Tax Reciprocity Matrix */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
          <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#54585A]">
            <span>[ fig. 05 — us interstate income tax reciprocity matrix ]</span>
            <span>{STATE_RECIPROCITY_AGREEMENTS.length} JURISDICTIONS · WORK-STATE EXEMPTION FORMS</span>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
                US Interstate Income Tax Reciprocity Matrix
              </h2>
              <p className="text-sm text-[#4D5154] mt-1">
                When an employee works in a jurisdiction below and lives in an exempt partner state, filing the official exemption form avoids work-state income tax withholding. For all other pairs (e.g., NY/NJ, OR/WA), our engine models dual-state filing with the Resident Credit for Taxes Paid to Another State plus work-state PFML/TDI situs.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse" data-testid="reciprocity-matrix-table">
                <thead>
                  <tr className="border-b-2 border-[#0B0D0E] font-mono text-[10px] uppercase tracking-wider text-[#54585A]">
                    <th className="py-2.5 pr-3 text-left font-medium">Work State</th>
                    <th className="py-2.5 pr-3 text-left font-medium">Exempt Residence States</th>
                    <th className="py-2.5 pr-3 text-left font-medium">Exemption Form</th>
                    <th className="py-2.5 text-left font-medium">Statutory Scope &amp; Local Tax Nuance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECE6]">
                  {STATE_RECIPROCITY_AGREEMENTS.map((ag) => {
                    const workRule = getStateRules(ag.workState, year);
                    return (
                      <tr key={ag.workState} className="warp-row-hover">
                        <td className="py-2.5 pr-3 font-medium text-[#0B0D0E] whitespace-nowrap">
                          <a
                            href={`/paycheck-calculator/${workRule.slug}/`}
                            onClick={(e) => handleLink(e, `/paycheck-calculator/${workRule.slug}/`)}
                            className="hover:underline underline-offset-4"
                          >
                            <span className="font-mono text-[#54585A] mr-1">{ag.workState}</span>
                            {workRule.name}
                          </a>
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[#0B0D0E]">
                          {ag.exemptResidenceStates === 'ALL'
                            ? 'All US States (Home Rule Act)'
                            : ag.exemptResidenceStates.join(', ')}
                        </td>
                        <td className="py-2.5 pr-3 font-mono font-semibold text-[#3F5900] whitespace-nowrap">
                          {ag.exemptionForm}
                        </td>
                        <td className="py-2.5 text-[#4D5154] leading-relaxed">{ag.note}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
      </section>

      {/* Official Primary Reference Sources */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
          <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 font-mono text-[11px] text-[#54585A]">
            [ fig. 06 — primary statutory citations ]
          </div>
          <div className="p-6 space-y-4">
            <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
              Primary Government &amp; Statutory Reference Sources
            </h2>
            <ul className="divide-y divide-[#ECECE6]">
              {OFFICIAL_SOURCES.map((src) => (
                <li key={src.url} className="py-2.5">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group inline-flex items-center gap-2 text-sm text-[#0B0D0E] hover:underline underline-offset-4"
                  >
                    <span>{src.label}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#54585A] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0B0D0E]" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
      </section>
    </div>
  );
}
