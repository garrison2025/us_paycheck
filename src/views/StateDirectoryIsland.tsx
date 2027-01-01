import { ArrowRight, Search, X } from 'lucide-react';
import React, { useState } from 'react';
import { SlidingSwitch } from '../components/SlidingSwitch';
import { matchesStateDirectoryQuery } from '../lib/searchIndex';
import { getAllStates } from '../lib/tax/states';

type StateTierFilter = 'all' | 'A' | 'B' | 'C';

export function StateDirectoryIsland() {
  const [tierFilter, setTierFilter] = useState<StateTierFilter>('all');
  const [stateQuery, setStateQuery] = useState<string>('');
  const states = getAllStates(2027);
  const tierA = states.filter((s) => s.tier === 'A');
  const tierB = states.filter((s) => s.tier === 'B');
  const tierC = states.filter((s) => s.tier === 'C');
  const normalizedQuery = stateQuery.trim().toLowerCase();
  const matchesStateQuery = (st: (typeof states)[number]) =>
    matchesStateDirectoryQuery(st, stateQuery, 2027);
  const totalQueryMatches =
    normalizedQuery.length === 0 ? states.length : states.filter(matchesStateQuery).length;

  return (
    <section aria-labelledby="states-directory-heading" className="space-y-6 pt-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end pb-4 border-b border-[#D4D4CC]">
        <div className="lg:col-span-5 space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
            [ fig. 05 — 2027 state coverage directory ]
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
            No matching state in the 50-state + DC directory for &ldquo;{stateQuery.trim()}&rdquo;. All {states.length} state guides remain listed below.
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
                            title={`${st.primaryKeyword} (2027)`}
                            className={`group flex items-center justify-between py-2.5 px-2 -mx-2 rounded-[2px] text-sm transition-all ${
                              isDirectSearchHit
                                ? 'bg-[#C4F82A]/25 text-[#0B0D0E] hover:bg-[#C4F82A]/40'
                                : 'hover:bg-[#F7F7F3]'
                            }`}
                          >
                            <span className="font-medium text-[#0B0D0E] group-hover:translate-x-0.5 transition-transform duration-150">
                              {st.name}{' '}
                              <span className="font-mono text-xs text-[#6B7073]">({st.code})</span>{' '}
                              {st.code === 'PA' && (
                                <small className="font-mono text-[10px] text-[#54585A]">Philly thru Jun 30</small>
                              )}
                              {st.status !== 'verified' && (
                                <small className="font-mono text-[10px] text-[#6B7073]">2026 Verified</small>
                              )}
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#4D5154] group-hover:text-[#0B0D0E] tabular-nums transition-colors">
                              <span>
                                {st.status !== 'verified' ? 'Guide' : st.taxType === 'none'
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
  );
}
