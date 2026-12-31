import { ArrowRight, ExternalLink, Search, ShieldCheck, X } from 'lucide-react';
import React, { useState } from 'react';
import { SlidingSwitch } from '../components/SlidingSwitch';
import { formatCurrencyWhole } from '../lib/calc/helpers';
import { ALL_CANONICAL_PATHS } from '../lib/router';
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
    label: 'Maryland DLS Local Tax Rates (2026 up to 3.30%)',
    url: 'https://dls.maryland.gov/pubs/prod/NoPblTabPDF/Local_Tax_Rates.pdf',
  },
  {
    label: 'City of Philadelphia Wage Tax Employers Schedule (2026-07-01 Transition)',
    url: 'https://www.phila.gov/services/payments-assistance-taxes/taxes/business-taxes/business-taxes-by-type/wage-tax-employers/',
  },
  {
    label: 'Washington Paid Leave & WA Cares 2026/2027 Premiums',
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
    y2027: '$4,550 / $9,050 (+$1,000)',
    authority: 'IRS Rev. Proc. 2025-19 / 2026-24 (CA & NJ add-back)',
  },
];

export function MethodologyPage({ onNavigate }: MethodologyPageProps) {
  const [year, setYear] = useState<SupportedTaxYear>(2026);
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
          Tax Methodology &amp; 2026–2027 IRS Tables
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
          <span>[ fig. 02 — 2026 vs. 2027 official federal statutory parameters ]</span>
          <span>STRICT YEAR ISOLATION · NO SILENT FALLBACK</span>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
              2026 vs. 2027 Official Federal Parameters Matrix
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
                  <th className="py-2.5 text-left font-medium">2026 Verified</th>
                  <th className="py-2.5 text-left font-medium">2027 Verified</th>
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

      {/* Interactive 2026 / 2027 Federal Tables */}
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
                { value: 2026, label: '2026 Official Table' },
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
          <span>[ fig. 04 — 50-state + dc verified rate, local &amp; conformity registry ({year}) ]</span>
          <span>ALL {states.length} JURISDICTIONS · STATUS: VERIFIED</span>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
                50-State + DC Verified Tax &amp; Layer 4 Conformity Registry ({year})
              </h2>
              <p className="text-sm text-[#4D5154] mt-1">
                Every US state and Washington, D.C. carries an audited effective date, local city/county schedule, mandatory payroll insurance table, and explicit OBBBA conformity flag.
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
                        {rateLabel}
                      </td>
                      <td className="py-2.5 pr-3 text-[#2B3033]">{insLabel}</td>
                      <td className="py-2.5 pr-3 font-mono text-[#4D5154] whitespace-nowrap">
                        {localCount}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[#2B3033] whitespace-nowrap">
                        {confLabel}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-[#54585A] whitespace-nowrap">
                        {st.effective_date} · {st.status}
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

function TrustRelatedModules({ onNavigate }: { onNavigate?: (path: string) => void }) {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <nav
      aria-label="Related paycheck tools and documentation"
      className="bg-white border border-[#D4D4CC] rounded-[4px] p-4 flex flex-wrap items-center justify-between gap-3"
    >
      <span className="font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
        [ related modules ]
      </span>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono">
        {[
          { label: 'US Paycheck Calculator', href: '/' },
          { label: 'Hourly Paycheck Calculator', href: '/hourly-paycheck-calculator/' },
          { label: '1099 vs. W-2 Calculator', href: '/1099-vs-w2-calculator/' },
          { label: 'Relocation Salary Comparison', href: '/compare/' },
          { label: 'Bonus Tax Calculator', href: '/bonus-tax-calculator/' },
          { label: '2026 & 2027 IRS Tax Brackets', href: '/methodology/' },
        ].map((link) => (
          <a
            key={link.href}
            href={link.href}
            onClick={(e) => handleLink(e, link.href)}
            className="inline-flex items-center gap-1 text-[#0B0D0E] hover:underline underline-offset-4"
          >
            {link.label} <ArrowRight className="w-3 h-3" />
          </a>
        ))}
      </div>
    </nav>
  );
}

export function AboutPage({ onNavigate }: MethodologyPageProps = {}) {
  return (
    <div className="space-y-8 max-w-3xl">
      <div className="pb-6 border-b border-[#D4D4CC] space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
          [ spec. 02 — Independent Financial Engineering ]
        </p>
        <h1 className="font-blueprint text-3xl sm:text-[40px] font-bold tracking-[-0.03em] text-[#0B0D0E]">
          About Paycheck Studio
        </h1>
      </div>

      <div className="bg-white border border-[#D4D4CC] rounded-[4px] p-6 space-y-5 text-sm text-[#2B3033] leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-blueprint text-xl font-bold text-[#0B0D0E]">
            Dual-Engine Payroll &amp; Annual Tax Architecture
          </h2>
          <p>
            US Paycheck Studio is a browser-local compensation analysis workbench engineered for employees, independent contractors, job seekers, and payroll reviewers across all 50 US states and Washington, D.C. Rather than collapsing payroll into a single rough average, the studio executes two independent pure-function engines: an IRS Pub 15-T Payroll Withholding Engine and an IRS Rev. Proc. Annual Tax Liability Engine, alongside a Schedule C 1099 self-employment tax engine and an interstate reciprocity &amp; resident tax credit engine.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-blueprint text-xl font-bold text-[#0B0D0E]">
            Strict Tax-Year Isolation &amp; Layer 4 Conformity
          </h2>
          <p>
            Every tax year (2026 and 2027) is stored in strictly isolated, versioned rule schemas audited against primary IRS, SSA, and state Department of Revenue publications. Unverified tax years never silently fall back to prior-year tables, and federal tax breaks—such as OBBBA qualified overtime/tip deductions or pre-tax HSA deferrals—never leak into non-conforming states like California, New Jersey, Georgia, or New York.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-blueprint text-xl font-bold text-[#0B0D0E]">
            Independent Golden Reference Verification
          </h2>
          <p>
            All calculations are verified against automated regression suites covering Social Security mid-year wage caps ($184,500 in 2026; $192,300 in 2027), Additional Medicare divergence, date-versioned Philadelphia Wage Tax transitions, California and New Jersey HSA state add-backs, independent 401(k) and 457(b) deferral pools, Section 125 FICA exemptions, Section 199A QBI deductions, and multi-state reciprocity &amp; resident tax credit rules.
          </p>
        </section>

        <section className="space-y-2 pt-2 border-t border-[#ECECE6]">
          <h2 className="font-blueprint text-xl font-bold text-[#0B0D0E]">
            Contact &amp; Rule Corrections
          </h2>
          <p>
            To report a state or local tax table update, statutory citation correction, or technical issue, email{' '}
            <a
              href="mailto:hello@uspaycheckstudio.com"
              className="font-mono text-xs font-semibold text-[#0B0D0E] underline decoration-[#C4F82A] decoration-2 underline-offset-4"
            >
              hello@uspaycheckstudio.com
            </a>
            . For educational estimation only—this tool does not provide legal, CPA, or tax filing advice.
          </p>
        </section>
      </div>

      <TrustRelatedModules onNavigate={onNavigate} />
    </div>
  );
}

export function PrivacyPage({ onNavigate }: MethodologyPageProps = {}) {
  return (
    <div className="space-y-8 max-w-3xl">
      <div className="pb-6 border-b border-[#D4D4CC] space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
          [ spec. 03 — Zero Financial Telemetry · 100% Local Computation ]
        </p>
        <h1 className="font-blueprint text-3xl sm:text-[40px] font-bold tracking-[-0.03em] text-[#0B0D0E]">
          Privacy Policy
        </h1>
      </div>

      <div className="bg-white border border-[#D4D4CC] rounded-[4px] p-6 space-y-5 text-sm text-[#2B3033] leading-relaxed">
        <div className="flex items-start gap-3 p-4 rounded-[3px] bg-[#0B0D0E] text-white">
          <ShieldCheck className="w-5 h-5 text-[#C4F82A] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-white">Your Salary &amp; Tax Figures Never Leave Your Device</p>
            <p className="text-xs text-[#C5C9CC]">
              US Paycheck Studio runs zero backend databases and makes zero API calls with your financial inputs. Every calculation executes deterministically inside your browser.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="font-blueprint text-xl font-bold text-[#0B0D0E]">Strict Privacy Redline</h2>
          <p>
            We prohibit transmitting any personal financial parameters—including annual salary, hourly rate, overtime, tips, bonuses, W-4 withholding elections, YTD Social Security or Medicare wages, retirement contributions, or real pay stub amounts—to analytics platforms, logging pipelines, or third-party servers.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-blueprint text-xl font-bold text-[#0B0D0E]">Optional Local Browser Storage (Saved Scenarios)</h2>
          <p>
            If you choose to use the <strong>Saved Scenarios</strong> feature, up to 8 scenario snapshots are stored strictly inside your own browser&apos;s <code className="font-mono text-xs px-1 py-0.5 bg-[#F2F2EC] rounded-[2px]">localStorage</code> on your device. Saved scenarios are never transmitted to any server or third party and can be deleted individually at any time or cleared via your browser&apos;s site-data settings.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-blueprint text-xl font-bold text-[#0B0D0E]">No Accounts Required</h2>
          <p>
            All {ALL_CANONICAL_PATHS.length} pages and tools—including 50-state + DC paycheck calculators, 1099 vs. W-2 modeling, pay stub diagnostics, and multi-offer comparisons—operate anonymously without login, email capture, or cloud storage.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-blueprint text-xl font-bold text-[#0B0D0E]">
            Display Advertising &amp; Cookies (Google AdSense)
          </h2>
          <p>
            To keep US Paycheck Studio free without paywalls or accounts, we may display third-party advertisements (such as Google AdSense). Third-party vendors, including Google, use cookies or similar identifiers to serve ads based on a visitor&apos;s prior visits to this or other websites. Your salary, tax, and pay stub inputs are never shared with ad networks or embedded in ad requests. You may opt out of personalized advertising at any time via{' '}
            <a
              href="https://adssettings.google.com/"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 text-[#0B0D0E] font-medium"
            >
              Google Ads Settings
            </a>{' '}
            or{' '}
            <a
              href="https://www.aboutads.info/choices/"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 text-[#0B0D0E] font-medium"
            >
              aboutads.info
            </a>
            .
          </p>
        </div>

        <div className="space-y-2 pt-2 border-t border-[#ECECE6]">
          <h2 className="font-blueprint text-xl font-bold text-[#0B0D0E]">Privacy Contact</h2>
          <p>
            Questions about this policy can be directed to{' '}
            <a
              href="mailto:hello@uspaycheckstudio.com"
              className="font-mono text-xs font-semibold text-[#0B0D0E] underline decoration-[#C4F82A] decoration-2 underline-offset-4"
            >
              hello@uspaycheckstudio.com
            </a>
            .
          </p>
        </div>
      </div>

      <TrustRelatedModules onNavigate={onNavigate} />
    </div>
  );
}

export function TermsPage({ onNavigate }: MethodologyPageProps = {}) {
  return (
    <div className="space-y-8 max-w-3xl">
      <div className="pb-6 border-b border-[#D4D4CC] space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
          [ spec. 04 — Educational Estimate Terms &amp; Disclaimer ]
        </p>
        <h1 className="font-blueprint text-3xl sm:text-[40px] font-bold tracking-[-0.03em] text-[#0B0D0E]">
          Terms of Use &amp; Tax Disclaimer
        </h1>
      </div>

      <div className="bg-white border border-[#D4D4CC] rounded-[4px] p-6 space-y-5 text-sm text-[#2B3033] leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-blueprint text-xl font-bold text-[#0B0D0E]">
            1. Educational Estimates Only — Not Tax or Legal Advice
          </h2>
          <p>
            US Paycheck Studio provides deterministic payroll withholding and annual tax estimates strictly for educational planning, offer comparison, and pay-stub reconciliation. Nothing on this site constitutes legal, CPA, accounting, fiduciary, or tax-filing advice. Verify final liabilities with your employer payroll department, a qualified CPA, and official IRS, SSA, and state revenue filings.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-blueprint text-xl font-bold text-[#0B0D0E]">
            2. Verification Holds &amp; Rule Freshness Policy
          </h2>
          <p>
            Each jurisdiction and tax year carries an explicit verification status. When an official tax notice is pending audit, a rule manifest expires past its 14-day freshness window, or a jurisdiction scope is placed on hold, the studio intentionally hides take-home pay figures and disables CSV/print exports for that scope rather than displaying unverified estimates.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-blueprint text-xl font-bold text-[#0B0D0E]">
            3. Browser-Local Execution &amp; No Warranty
          </h2>
          <p>
            All calculations run locally in your browser without accounts or server storage. While we audit formulas against primary IRS, SSA, and state publications and maintain golden regression tests, the service is provided &ldquo;as is&rdquo; without express or implied warranties of completeness or fitness for a specific tax filing position.
          </p>
        </section>

        <section className="space-y-2 pt-2 border-t border-[#ECECE6]">
          <h2 className="font-blueprint text-xl font-bold text-[#0B0D0E]">
            4. Permissible Use &amp; Source Attribution
          </h2>
          <p>
            You may export CSV summaries and print pay-stub previews generated from your own scenarios for personal or internal HR review. Automated bulk scraping or redistribution of proprietary editorial state dossiers without attribution is prohibited.
          </p>
        </section>
      </div>

      <TrustRelatedModules onNavigate={onNavigate} />
    </div>
  );
}

export function ContactPage({ onNavigate }: MethodologyPageProps = {}) {
  const configuredEmail =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_CONTACT_EMAIL
      ? String(import.meta.env.VITE_CONTACT_EMAIL).trim()
      : '';

  return (
    <div className="space-y-8 max-w-3xl">
      <div className="pb-6 border-b border-[#D4D4CC] space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
          [ spec. 05 — Rule Corrections &amp; Technical Feedback ]
        </p>
        <h1 className="font-blueprint text-3xl sm:text-[40px] font-bold tracking-[-0.03em] text-[#0B0D0E]">
          Contact &amp; Tax Rule Corrections
        </h1>
      </div>

      <div className="bg-white border border-[#D4D4CC] rounded-[4px] p-6 space-y-5 text-sm text-[#2B3033] leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-blueprint text-xl font-bold text-[#0B0D0E]">
            Report an Official Tax Table Update
          </h2>
          <p>
            To keep federal, state, and municipal calculations accurate, we accept correction reports accompanied by a primary government source (IRS Rev. Proc., Notice, Pub 15-T, SSA announcement, or state Department of Revenue withholding bulletin) and the effective pay-date range.
          </p>
          <ul className="list-disc pl-5 space-y-1 text-[#4D5154]">
            <li>Jurisdiction, locality (if applicable), and affected tax year (2026 or 2027)</li>
            <li>Direct URL to the official government PDF or statutory notice</li>
            <li>Reproducible anonymized inputs (never email real SSNs, W-2 PDFs, or personal bank statements)</li>
          </ul>
        </section>

        <section className="space-y-2 pt-2 border-t border-[#ECECE6]">
          <h2 className="font-blueprint text-xl font-bold text-[#0B0D0E]">
            Submission Channel
          </h2>
          {configuredEmail ? (
            <p>
              Email rule corrections and technical feedback to{' '}
              <a
                href={`mailto:${configuredEmail}`}
                className="font-mono text-xs font-semibold text-[#0B0D0E] underline decoration-[#C4F82A] decoration-2 underline-offset-4"
              >
                {configuredEmail}
              </a>
              .
            </p>
          ) : (
            <p>
              A live domain mailbox is published here once the production custom domain is connected. For source citations, verification dates, and current 2026–2027 rule status while reviewing locally, inspect the{' '}
              <a
                href="/methodology/"
                onClick={(e) => {
                  if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  onNavigate('/methodology/');
                }}
                className="font-medium text-[#0B0D0E] underline underline-offset-4"
              >
                IRS Tax Tables &amp; Methodology
              </a>{' '}
              page or{' '}
              <code className="font-mono text-xs px-1 py-0.5 bg-[#F2F2EC] rounded-[2px]">
                /rule-manifest.json
              </code>
              .
            </p>
          )}
        </section>
      </div>

      <TrustRelatedModules onNavigate={onNavigate} />
    </div>
  );
}

export function NotFoundPage({
  path,
  onNavigate,
}: {
  path: string;
  onNavigate: (path: string) => void;
}) {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, target: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(target);
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <div className="pb-6 border-b border-[#D4D4CC] space-y-2.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
          [ err. 404 — route not found ]
        </p>
        <h1 className="font-blueprint text-3xl sm:text-[40px] font-bold tracking-[-0.03em] text-[#0B0D0E]">
          Calculator Page Not Found
        </h1>
        <p className="text-sm text-[#4D5154] leading-relaxed">
          No calculator or tax schedule exists at{' '}
          <code className="font-mono text-xs px-1.5 py-0.5 bg-[#F2F2EC] border border-[#D4D4CC] rounded-[2px] text-[#0B0D0E]">
            {path}
          </code>
          . Use the links below to open the main workbench or a verified 2026–2027 state calculator.
        </p>
      </div>

      <div className="bg-white border border-[#D4D4CC] rounded-[4px] p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <a
            href="/"
            onClick={(e) => handleLink(e, '/')}
            className="warp-btn-press inline-flex items-center gap-2 px-4 py-2.5 rounded-[3px] bg-[#0B0D0E] text-[#C4F82A] hover:bg-[#1C2023] font-mono text-xs font-semibold"
          >
            <span>Open US Paycheck Calculator</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
          <a
            href="/compare/"
            onClick={(e) => handleLink(e, '/compare/')}
            className="warp-btn-press inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[3px] border border-[#D4D4CC] bg-[#FCFCFA] hover:border-[#0B0D0E] font-mono text-xs font-medium text-[#0B0D0E]"
          >
            <span>Compare 50 States + DC</span>
          </a>
        </div>

        <div className="pt-4 border-t border-[#ECECE6] space-y-2.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
            Popular Verified Calculators
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
            {[
              { label: 'California Paycheck Calculator (CA)', href: '/paycheck-calculator/california/' },
              { label: 'Texas Paycheck Calculator (TX)', href: '/paycheck-calculator/texas/' },
              { label: 'New York & NYC Paycheck Calculator (NY)', href: '/paycheck-calculator/new-york/' },
              { label: 'Pennsylvania & Philadelphia (PA)', href: '/paycheck-calculator/pennsylvania/' },
              { label: 'Bonus Tax Calculator (22% vs Aggregate)', href: '/bonus-tax-calculator/' },
              { label: 'Overtime Tax Calculator (OBBBA)', href: '/overtime-tax-calculator/' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleLink(e, item.href)}
                className="flex items-center justify-between px-3 py-2 rounded-[3px] border border-[#E5E5DF] bg-[#FCFCFA] hover:border-[#0B0D0E] text-[#0B0D0E] transition-colors"
              >
                <span>{item.label}</span>
                <ArrowRight className="w-3 h-3 shrink-0 text-[#54585A]" />
              </a>
            ))}
          </div>
        </div>
      </div>

      <TrustRelatedModules onNavigate={onNavigate} />
    </div>
  );
}

