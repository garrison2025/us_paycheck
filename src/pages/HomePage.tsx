import { ArrowRight, Calculator, Layers, Lock, Search, ShieldCheck, X } from 'lucide-react';
import React, { useState } from 'react';
import { AdSlot } from '../components/AdSlot';
import { PaycheckWorkbench, type WorkbenchMode } from '../components/PaycheckWorkbench';
import { SlidingSwitch } from '../components/SlidingSwitch';
import { matchesStateDirectoryQuery } from '../lib/searchIndex';
import { getAllStates } from '../lib/tax/states';

interface HomePageProps {
  initialMode?: WorkbenchMode;
  urlSearch?: string;
  modeSyncNonce?: number;
  onModeSync?: (mode: WorkbenchMode, nextSearch?: string) => void;
  onNavigate: (path: string) => void;
}

type StateTierFilter = 'all' | 'A' | 'B' | 'C';

export function HomePage({
  initialMode = 'stub',
  urlSearch = '',
  modeSyncNonce,
  onModeSync,
  onNavigate,
}: HomePageProps) {
  const [tierFilter, setTierFilter] = useState<StateTierFilter>('all');
  const [stateQuery, setStateQuery] = useState<string>('');
  const states = getAllStates(2026);
  const tierA = states.filter((s) => s.tier === 'A');
  const tierB = states.filter((s) => s.tier === 'B');
  const tierC = states.filter((s) => s.tier === 'C');
  const normalizedQuery = stateQuery.trim().toLowerCase();
  const matchesStateQuery = (st: (typeof states)[number]) =>
    matchesStateDirectoryQuery(st, stateQuery, 2026);
  const totalQueryMatches =
    normalizedQuery.length === 0 ? states.length : states.filter(matchesStateQuery).length;

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="space-y-12">
      {/* V2 Warp Precision Blueprint Hero + Dominant Interactive Workbench */}
      <div className="space-y-6">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-end pb-6 border-b border-[#D4D4CC]">
          <div className="lg:col-span-8 space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
              [ fig. 00 — US Payroll Engine · 2026 Verified &amp; 2027 Projected ]
            </p>
            <h1 className="font-blueprint text-[34px] sm:text-[46px] font-bold tracking-[-0.03em] leading-[1.03] text-[#0B0D0E]">
              US Paycheck Calculator, down to every tax bracket.
            </h1>
          </div>
          <div className="lg:col-span-4 space-y-3">
            <p className="text-[14px] text-[#4D5154] leading-relaxed">
              Estimate salary, hourly, and net-to-gross take-home pay with dual IRS Pub 15-T withholding, annual tax, and interstate reciprocity engines across all 50 US states &amp; DC—100% local in your browser.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-[#54585A]">
              <span>01 · DUAL ENGINE</span>
              <span>02 · 50 STATES + DC</span>
              <span>03 · RECIPROCITY</span>
            </div>
          </div>
        </section>

        {/* Dominant Focal Anchor: Flagship Interactive Workbench */}
        <PaycheckWorkbench
          initialStateCode="CA"
          initialMode={initialMode}
          urlSearch={urlSearch}
          modeSyncNonce={modeSyncNonce}
          onModeChange={onModeSync}
        />
      </div>

      {/* Specialized Policy Modules */}
      <section aria-labelledby="policy-tools-heading" className="space-y-6 pt-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end pb-4 border-b border-[#D4D4CC]">
            <div className="lg:col-span-7 space-y-1.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
                [ fig. 04 — specialized tax &amp; offer modules ]
              </p>
              <h2
                id="policy-tools-heading"
                className="font-blueprint text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0B0D0E]"
              >
                Overtime, tip, bonus tax &amp; job offer calculators.
              </h2>
            </div>
            <div className="lg:col-span-5 lg:text-right">
              <a
                href="/methodology/"
                onClick={(e) => handleLink(e, '/methodology/')}
                className="group inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#0B0D0E] hover:underline underline-offset-4"
              >
                Inspect 2026 / 2027 IRS Tax Brackets{' '}
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5" />
              </a>
            </div>
          </div>

          {/* 4 Tool Cards: 1 Featured Obsidian Blueprint Card + 3 Sharp Architectural White Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                featured: true,
                code: 'MOD-01',
                title: 'Overtime Tax Calculator',
                meta: 'No Tax on Overtime · Schedule 1-A',
                desc: 'Verify FLSA Section 7 eligibility, W-2 Box 12 Code TT qualified premium, MAGI phase-out, and Georgia non-conformity.',
                path: '/overtime-tax-calculator/',
              },
              {
                featured: false,
                code: 'MOD-02',
                title: 'No Tax on Tips Calculator',
                meta: 'IRS Final Regs · $25K Cap',
                desc: 'Estimate federal deduction savings on voluntary tips with qualified occupation checks and FICA payroll breakdown.',
                path: '/tip-tax-calculator/',
              },
              {
                featured: false,
                code: 'MOD-03',
                title: 'Bonus Tax Calculator',
                meta: 'IRS Pub 15 · 22% vs. Aggregate',
                desc: 'Test all 3 mandatory Flat-rate preconditions, the $1M 37% tier, YTD FICA caps, and year-end refund impact.',
                path: '/bonus-tax-calculator/',
              },
              {
                featured: false,
                code: 'MOD-04',
                title: 'Relocation & Offer Compare',
                meta: 'Up to 3 Offers · Cross-State',
                desc: 'Compare net pay side-by-side with relocation checks, independent 401(k)/457(b) pools, and Section 125 savings.',
                path: '/compare/',
              },
            ].map((tool) => (
              <a
                key={tool.path}
                href={tool.path}
                onClick={(e) => handleLink(e, tool.path)}
                className={`group warp-card-lift rounded-[4px] p-5 flex flex-col justify-between gap-5 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D0E] ${
                  tool.featured
                    ? 'bg-[#0B0D0E] border-[#0B0D0E] text-white hover:bg-[#141719]'
                    : 'bg-white border-[#D4D4CC] text-[#0B0D0E] hover:border-[#0B0D0E]'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
                    <span className={tool.featured ? 'text-[#C4F82A]' : 'text-[#54585A]'}>
                      {tool.code}
                    </span>
                    <span className={tool.featured ? 'text-[#9BA1A6]' : 'text-[#6B7073]'}>
                      {tool.meta}
                    </span>
                  </div>
                  <h3
                    className={`font-blueprint text-lg font-bold tracking-[-0.015em] leading-snug ${
                      tool.featured ? 'text-white' : 'text-[#0B0D0E]'
                    }`}
                  >
                    {tool.title}
                  </h3>
                  <p
                    className={`text-xs leading-relaxed ${
                      tool.featured ? 'text-[#C5C9CC]' : 'text-[#4D5154]'
                    }`}
                  >
                    {tool.desc}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-current/10">
                  <span
                    className={`font-mono text-[11px] font-medium uppercase tracking-wider ${
                      tool.featured ? 'text-[#C4F82A]' : 'text-[#0B0D0E]'
                    }`}
                  >
                    Open Module
                  </span>
                  <span
                    className={`w-7 h-7 rounded-[3px] inline-flex items-center justify-center transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 ${
                      tool.featured
                        ? 'bg-[#C4F82A] text-[#0B0D0E]'
                        : 'border border-[#D4D4CC] text-[#0B0D0E] group-hover:bg-[#0B0D0E] group-hover:text-[#C4F82A] group-hover:border-[#0B0D0E]'
                    }`}
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </a>
            ))}
          </div>

          {/* Dedicated High-Intent Workflow Calculators Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                tag: 'HOURLY',
                title: 'Hourly Paycheck Calculator',
                sub: '2,080h salary conversion + 1.5×/2.0× OT',
                href: '/hourly-paycheck-calculator/',
              },
              {
                tag: 'REVERSE',
                title: 'Net-to-Gross Calculator',
                sub: 'Target take-home → required gross salary',
                href: '/net-to-gross-calculator/',
              },
              {
                tag: 'VERIFY',
                title: 'Pay Stub Verifier & Decoder',
                sub: 'Audit ADP/Gusto/Workday variances & print',
                href: '/pay-stub-calculator/',
              },
              {
                tag: '1099 vs W-2',
                title: '1099 vs. W-2 Tax Calculator',
                sub: '15.3% SE tax, § 199A QBI & parity rate',
                href: '/1099-vs-w2-calculator/',
              },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleLink(e, item.href)}
                className="group bg-white border border-[#D4D4CC] hover:border-[#0B0D0E] rounded-[4px] px-4 py-3.5 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#54585A]">
                    {item.tag}
                  </p>
                  <p className="text-sm font-semibold text-[#0B0D0E] truncate">{item.title}</p>
                  <p className="text-xs text-[#54585A] truncate">{item.sub}</p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[#54585A] group-hover:text-[#0B0D0E] group-hover:translate-x-0.5 transition-all" />
              </a>
            ))}
          </div>

          {/* 4-Pillar Hairline Trust Strip */}
          <div className="bg-white border border-[#D4D4CC] rounded-[4px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E5DF]">
            {[
              {
                icon: ShieldCheck,
                title: 'Verified 2026 & 2027',
                sub: 'Rev. Proc. 2025-32 & 2026-35',
              },
              {
                icon: Calculator,
                title: 'Dual-Engine Math',
                sub: 'Pub 15-T vs. Annual Return',
              },
              {
                icon: Layers,
                title: '4-Layer Rule Isolation',
                sub: 'Fed · State · Local · Conformity',
              },
              {
                icon: Lock,
                title: 'Browser-Only Privacy',
                sub: 'Zero accounts, zero data upload',
              },
            ].map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="px-4 py-3.5 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-[3px] bg-[#0B0D0E] text-[#C4F82A] inline-flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0B0D0E] truncate">{pillar.title}</p>
                    <p className="font-mono text-[11px] text-[#54585A] truncate">{pillar.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
      </section>

      {/* 50 States + DC Verified Directory */}
      <section aria-labelledby="states-directory-heading" className="space-y-6 pt-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end pb-4 border-b border-[#D4D4CC]">
            <div className="lg:col-span-5 space-y-1.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
                [ fig. 05 — all 50 states + dc verified tax engines ]
              </p>
              <h2
                id="states-directory-heading"
                className="font-blueprint text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0B0D0E] leading-tight"
              >
                50 States + DC Paycheck Calculators (Salary, Hourly &amp; Local Tax)
              </h2>
            </div>
            <div className="lg:col-span-7 flex flex-col lg:items-end gap-3">
              <p className="text-sm text-[#4D5154] leading-relaxed lg:text-right max-w-2xl">
                State-calibrated salary &amp; hourly schedules, official withholding forms, mandatory leave/disability insurance (CA, NY, NJ, WA, CO, MA, CT, DE, HI, ME, MN, OR, RI), city taxes, and interstate reciprocity.
              </p>
              <div className="w-full flex flex-col sm:flex-row lg:justify-end items-stretch sm:items-center gap-2.5">
                <div className="relative sm:w-52">
                  <Search
                    className="w-3.5 h-3.5 text-[#6B7073] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={stateQuery}
                    onChange={(e) => setStateQuery(e.target.value)}
                    aria-label="Find a state calculator"
                    placeholder="State, city, or form..."
                    className="w-full pl-8 pr-7 py-1.5 bg-white border border-[#D4D4CC] rounded-[3px] font-mono text-xs text-[#0B0D0E] placeholder:text-[#7A7F82] focus:outline-none focus:border-[#0B0D0E]"
                  />
                  {stateQuery && (
                    <button
                      type="button"
                      onClick={() => setStateQuery('')}
                      aria-label="Clear state search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6B7073] hover:text-[#0B0D0E] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <SlidingSwitch<StateTierFilter>
                  ariaLabel="Highlight State Tax Tier"
                  controlRole="group"
                  tone="obsidian"
                  size="xs"
                  className="w-full sm:w-auto sm:min-w-[468px]"
                  value={tierFilter}
                  onChange={setTierFilter}
                  options={[
                    { value: 'all', label: `All ${states.length}`, shortLabel: `All (${states.length})` },
                    { value: 'A', label: `0% Tax (${tierA.length})`, shortLabel: `0% (${tierA.length})` },
                    { value: 'B', label: `Flat (${tierB.length})`, shortLabel: `Flat (${tierB.length})` },
                    {
                      value: 'C',
                      label: `Progressive (${tierC.length})`,
                      shortLabel: `Prog. (${tierC.length})`,
                    },
                  ]}
                />
              </div>
            </div>
          </div>

          {normalizedQuery.length > 0 && totalQueryMatches === 0 && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 bg-[#F7F7F3] border border-[#D4D4CC] rounded-[4px] px-4 py-2.5 font-mono text-xs text-[#4D5154]"
            >
              <span>
                No matching state in the 50-state + DC verified matrix for &ldquo;{stateQuery.trim()}&rdquo;. All {states.length} verified calculators remain listed below.
              </span>
              <button
                type="button"
                onClick={() => setStateQuery('')}
                className="font-semibold text-[#0B0D0E] underline underline-offset-4 hover:text-[#3F5900] cursor-pointer"
              >
                Reset search
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {[
              {
                tier: 'A' as const,
                heading: 'No State Income Tax',
                tag: `TIER A · ${tierA.length} JURISDICTIONS (0%)`,
                sub: 'AK, FL, NH, NV, SD, TN, TX, WA (PFML/Cares) & WY',
                items: tierA,
              },
              {
                tier: 'B' as const,
                heading: 'Flat Income Tax States',
                tag: `TIER B · ${tierB.length} SINGLE-RATE STATES`,
                sub: 'Includes PA/Philadelphia, MI/Detroit, KY/Louisville & IN counties',
                items: tierB,
              },
              {
                tier: 'C' as const,
                heading: 'Progressive & DC Jurisdictions',
                tag: `TIER C · ${tierC.length} MULTI-BRACKET + DC`,
                sub: 'NYC, OH cities, OR Portland Metro, MD counties, CA SDI & DC',
                items: tierC,
              },
            ].map((group) => {
              const hasQueryMatchInGroup =
                normalizedQuery.length > 0 && group.items.some(matchesStateQuery);
              const isHighlighted =
                normalizedQuery.length > 0 ? hasQueryMatchInGroup : tierFilter === group.tier;
              const isDimmed =
                normalizedQuery.length > 0
                  ? !hasQueryMatchInGroup
                  : tierFilter !== 'all' && tierFilter !== group.tier;
              return (
                <div
                  key={group.heading}
                  className={`bg-white border rounded-[4px] overflow-hidden transition-[opacity,border-color,transform,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    isHighlighted
                      ? 'border-[#0B0D0E] -translate-y-0.5 shadow-[0_14px_28px_-16px_rgba(11,13,14,0.28)]'
                      : isDimmed
                        ? 'border-[#E2E2DA] opacity-45'
                        : 'border-[#D4D4CC]'
                  }`}
                >
                  <div
                    className={`border-b px-5 py-3.5 space-y-1 transition-colors duration-200 ${
                      isHighlighted
                        ? 'bg-[#0B0D0E] border-[#0B0D0E] text-white'
                        : 'bg-[#F7F7F3] border-[#E5E5DF] text-[#0B0D0E]'
                    }`}
                  >
                    <p
                      className={`font-mono text-[10px] font-medium uppercase tracking-wider ${
                        isHighlighted ? 'text-[#C4F82A]' : 'text-[#54585A]'
                      }`}
                    >
                      {group.tag}
                    </p>
                    <h3 className="font-blueprint text-lg font-bold">{group.heading}</h3>
                    <p className={`text-xs ${isHighlighted ? 'text-[#C5C9CC]' : 'text-[#54585A]'}`}>
                      {group.sub}
                    </p>
                  </div>
                  {(() => {
                    const visibleItems =
                      normalizedQuery.length === 0
                        ? group.items
                        : group.items.filter(matchesStateQuery);
                    if (visibleItems.length === 0) {
                      return (
                        <p className="px-5 py-6 font-mono text-xs text-[#6B7073]">
                          No matching states in this tier.
                        </p>
                      );
                    }
                    return (
                      <ul className="divide-y divide-[#ECECE6] px-5 py-1 max-h-[460px] overflow-y-auto">
                        {visibleItems.map((st) => {
                          const isDirectSearchHit = normalizedQuery.length > 0;
                          return (
                            <li key={st.code}>
                              <a
                                href={`/paycheck-calculator/${st.slug}/`}
                                title={`${st.primaryKeyword} (2026 & 2027)`}
                                onClick={(e) => handleLink(e, `/paycheck-calculator/${st.slug}/`)}
                                className={`group flex items-center justify-between py-2.5 px-2 -mx-2 rounded-[2px] text-sm transition-all ${
                                  isDirectSearchHit
                                    ? 'bg-[#C4F82A]/25 text-[#0B0D0E] hover:bg-[#C4F82A]/40'
                                    : 'hover:bg-[#F7F7F3]'
                                }`}
                              >
                                <span className="font-medium text-[#0B0D0E] group-hover:translate-x-0.5 transition-transform duration-150">
                                  {st.name}{' '}
                                  <span className="font-mono text-xs text-[#6B7073]">({st.code})</span>
                                </span>
                                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#4D5154] group-hover:text-[#0B0D0E] tabular-nums transition-colors">
                                  <span>
                                    {st.taxType === 'none'
                                      ? st.code === 'WA'
                                        ? '0% + PFML'
                                        : '0.00%'
                                      : st.taxType === 'flat' && st.flatRate
                                        ? `${(st.flatRate * 100).toFixed(2)}%`
                                        : 'Progressive'}
                                  </span>
                                  <ArrowRight className="w-3 h-3 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150" />
                                </span>
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    );
                  })()}
                </div>
              );
            })}
          </div>
      </section>

      {/* Independently Written US Paycheck & Take-Home Guide (2026–2027) */}
      <section aria-labelledby="how-paycheck-works-heading" className="bg-white border border-[#D4D4CC] rounded-[4px] p-6 sm:p-7 space-y-5">
        <div className="space-y-1 pb-4 border-b border-[#ECECE6]">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
            [ fig. 06 — gross-to-net payroll specification · 2026 &amp; 2027 ]
          </p>
          <h2
            id="how-paycheck-works-heading"
            className="font-blueprint text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0B0D0E]"
          >
            How US Take-Home Pay &amp; Paycheck Withholding Work (2026–2027)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-[#2B3033] leading-relaxed">
          <div className="space-y-3">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Pre-Tax Order: Section 125 &amp; HSA vs. 401(k) FICA Treatment
            </h3>
            <p>
              Not all pre-tax deductions save the same taxes. Employer-sponsored <strong>Section 125</strong> health, dental, vision, and FSA premiums—plus payroll-deducted <strong>HSA contributions</strong> ($4,400 Self / $8,750 Family in 2026; $4,550 / $9,050 in 2027)—reduce Federal income tax <em>and</em> 7.65% FICA payroll tax (note that California and New Jersey add HSA contributions back to state taxable income). By contrast, traditional <strong>401(k), 403(b), and 457(b)</strong> deferrals ($24,500 each independent pool in 2026; $25,500 in 2027) reduce Federal and most state income taxes, but Social Security and Medicare still apply in full.
            </p>
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Biweekly (26 Checks) vs. Semi-Monthly (24 Checks)
            </h3>
            <p>
              A $100,000 salary pays $3,846.15 gross every two weeks (26 pay periods, producing two &ldquo;3-paycheck months&rdquo; each year) versus $4,166.67 gross twice a month (24 pay periods). Annual tax liability is identical under both frequencies, though single-check take-home appears ~8.3% higher on a semi-monthly schedule simply because the year is divided into 24 slices instead of 26.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Social Security Wage Cap &amp; Additional Medicare Mid-Year Shift
            </h3>
            <p>
              Employees pay 6.2% Social Security (OASDI) only up to the SSA annual wage base—<strong>$184,500 in 2026</strong> ($11,439 max) and <strong>$192,300 in 2027</strong> ($11,922.60 max)—after which net pay jumps by 6.2% for the rest of the calendar year. Medicare (1.45%) has no wage cap, and employers must automatically begin withholding the extra <strong>+0.9% Additional Medicare Tax</strong> once single-employer YTD FICA wages pass $200,000 (even for Married Filing Jointly households whose Form 8959 annual threshold is $250,000).
            </p>
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Why Paycheck Withholding Differs from Your April Tax Return
            </h3>
            <p>
              Payroll software computes each check using IRS Publication 15-T formulas based on your Form W-4, assuming you earn that exact check all year. Mid-year raises, bonuses, multiple jobs without W-4 Step 2(c), or OBBBA overtime/tip deductions create a spread between payroll withholding and annual Form 1040 liability. Toggle between <strong>Payroll Withholding</strong> and <strong>Annual Tax Liability</strong> in the workbench above to forecast your exact year-end refund or balance due.
            </p>
          </div>
        </div>
      </section>

      <AdSlot slotId={import.meta.env?.VITE_ADSENSE_SLOT_HOME} label="Advertisement" />
    </div>
  );
}
