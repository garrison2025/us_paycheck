import { shareScenario, readScenario } from '../lib/privateLink';
import { AlertTriangle, ArrowRight, Check, Download, Info, Link2, Plus, Trash2 } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { SlidingSwitch } from '../components/SlidingSwitch';
import {
  decodeCompareQuery,
  encodeCompareQuery,
  evaluateTotalCompOffer,
  resolveInitialCompareOffers,
  type TotalCompOfferInput,
} from '../lib/calc/compare';
import { formatCurrency, formatPercent } from '../lib/calc/helpers';
import {
  RuleUnavailablePanel,
  useRuleManifestScopes,
  type RuntimeScopeQuery,
} from '../lib/maintenance/manifestGuard';
import { getLocalOptionsForState, getWorkLocalOptionsForState } from '../lib/tax/locals';
import { getAllStates, getStateRules } from '../lib/tax/states';
import type { FilingStatus, StateCode, SupportedTaxYear } from '../lib/tax/types';

interface ComparePageProps {
  searchQuery?: string;
  navSyncNonce?: number;
  onNavigate?: (path: string) => void;
}

const INPUT_CLASS =
  'w-full px-3 py-2 bg-white border border-[#D4D4CC] rounded-[3px] text-sm text-[#0B0D0E] focus:outline-none focus:ring-1 focus:ring-[#0B0D0E] focus:border-[#0B0D0E]';

export function ComparePage({ searchQuery, navSyncNonce = 0, onNavigate }: ComparePageProps) {
  const effectiveSearch =
    searchQuery !== undefined
      ? searchQuery
      : typeof window !== 'undefined'
        ? readScenario()
        : '';

  const initialDecoded = useMemo(() => decodeCompareQuery(effectiveSearch), []);

  const [taxYear, setTaxYear] = useState<SupportedTaxYear>(initialDecoded.taxYear ?? 2027);
  const [filingStatus, setFilingStatus] = useState<FilingStatus>(
    initialDecoded.filingStatus ?? 'single'
  );
  const [rankMetric, setRankMetric] = useState<'netCash' | 'totalWealth'>(
    initialDecoded.rankMetric ?? 'netCash'
  );
  const [offers, setOffers] = useState<TotalCompOfferInput[]>(() =>
    initialDecoded.hasParams && initialDecoded.offers
      ? initialDecoded.offers
      : resolveInitialCompareOffers(effectiveSearch, initialDecoded.taxYear ?? 2027)
  );
  const [copiedCompareLink, setCopiedCompareLink] = useState(false);

  const prevNavRef = useRef({ search: effectiveSearch, nonce: navSyncNonce });
  useEffect(() => {
    const prev = prevNavRef.current;
    if (prev.search === effectiveSearch && prev.nonce === navSyncNonce) return;
    prevNavRef.current = { search: effectiveSearch, nonce: navSyncNonce };
    const decoded = decodeCompareQuery(effectiveSearch);
    if (decoded.hasParams && decoded.offers) {
      setTaxYear(decoded.taxYear ?? 2027);
      setFilingStatus(decoded.filingStatus ?? 'single');
      setRankMetric(decoded.rankMetric ?? 'netCash');
      setOffers(decoded.offers);
    } else {
      setTaxYear(2027);
      setFilingStatus('single');
      setRankMetric('netCash');
      setOffers(resolveInitialCompareOffers(effectiveSearch, 2027));
    }
  }, [effectiveSearch, navSyncNonce]);

  const states = getAllStates(taxYear);

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  const updateOffer = (id: string, patch: Partial<TotalCompOfferInput>) => {
    setOffers((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        const prevEffective = o.isRelocating ? o.workState : o.residenceState;
        const next = { ...o, ...patch };
        if (next.isRelocating) {
          next.residenceState = next.workState;
          next.workLocalId = undefined;
        } else if (next.workState === next.residenceState) {
          next.workLocalId = undefined;
        } else if (next.workState === 'PA' && taxYear === 2027 && (!next.workLocalId || next.workState !== o.workState)) {
          next.workLocalId = 'PA_PHILA_NONRES';
        } else if (next.workState !== o.workState) {
          next.workLocalId = undefined;
        }
        const nextEffective = next.isRelocating ? next.workState : next.residenceState;
        if (nextEffective !== prevEffective) {
          next.localId = getStateRules(nextEffective, taxYear).defaultLocalId;
        }
        return next;
      })
    );
  };

  const addThirdOffer = () => {
    if (offers.length >= 3) return;
    setOffers((prev) => [
      ...prev,
      {
        id: `offer-${Date.now()}`,
        label: 'Offer C — Seattle, WA',
        annualSalary: 140000,
        annualBonus: 12000,
        employerMatchPct: 4,
        workState: 'WA',
        residenceState: 'WA',
        isRelocating: true,
        localId: 'WA_NONE',
        section125Annual: 2400,
        contrib401k: 10000,
        contrib457b: 0,
      },
    ]);
  };

  const removeOffer = (id: string) => {
    if (offers.length <= 2) return;
    setOffers((prev) => prev.filter((o) => o.id !== id));
  };

  const evaluated = useMemo(() => {
    return offers.map((offer) => evaluateTotalCompOffer(offer, taxYear, filingStatus));
  }, [offers, taxYear, filingStatus]);

  const metricOf = (e: (typeof evaluated)[number]) =>
    rankMetric === 'totalWealth' ? e.totalWealthAnnual : e.totalNetCashAnnual;

  const baselineNetCash = evaluated[0]?.totalNetCashAnnual ?? 0;
  const baselineTotalWealth = evaluated[0]?.totalWealthAnnual ?? 0;
  const highestMetric = Math.max(...evaluated.map(metricOf));

  const handleShareCompareLink = () => {
    if (typeof window === 'undefined') return;
    const query = encodeCompareQuery(offers, taxYear, filingStatus, rankMetric);
    const fullUrl = shareScenario(query);
    if (!fullUrl) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(fullUrl).catch(() => {});
    }
    setCopiedCompareLink(true);
    window.setTimeout(() => setCopiedCompareLink(false), 1800);
  };

  const comparePayDate = taxYear === 2027 ? '2027-02-15' : '2026-07-15';
  const offerScopes = useMemo<RuntimeScopeQuery[]>(() => {
    const list: RuntimeScopeQuery[] = [];
    for (const offer of offers) {
      const effectiveResidence = offer.isRelocating ? offer.workState : offer.residenceState;
      list.push({
        jurisdiction: effectiveResidence,
        localId: offer.localId,
        taxYear,
        payDate: comparePayDate,
      });
      if (!offer.isRelocating && offer.workState !== offer.residenceState) {
        list.push({
          jurisdiction: offer.workState,
          localId: offer.workLocalId,
          taxYear,
          payDate: comparePayDate,
        });
      }
    }
    return list;
  }, [offers, taxYear, comparePayDate]);
  const scopeAccess = useRuleManifestScopes(offerScopes);

  const handleExportCompareCsv = async () => {
    if (scopeAccess.blocked || !(await scopeAccess.revalidate())) return;
    const rows: string[][] = [
      [
        'Offer',
        'Effective State',
        'Work State',
        'Residence State',
        'Relocating',
        'Base Salary ($)',
        'Annual Bonus ($)',
        'Sec. 125 ($)',
        '401(k) Applied ($)',
        '457(b) Applied ($)',
        'Employer Match ($)',
        'Federal Tax ($)',
        'FICA Tax ($)',
        'State/Local/Insurance ($)',
        'Annual Net Cash ($)',
        'Total Comp Wealth ($)',
        'Biweekly Base Net ($)',
        'Effective Tax Rate (%)',
      ],
    ];

    for (const ev of evaluated) {
      const fica =
        ev.combinedResult.socialSecurityAnnual +
        ev.combinedResult.medicareAnnual +
        ev.combinedResult.additionalMedicareAnnual;
      const stateTotal =
        ev.combinedResult.stateIncomeTaxAnnual +
        ev.combinedResult.localTaxAnnual +
        ev.combinedResult.mandatoryProgramsAnnual;
      rows.push([
        ev.offer.label,
        ev.effectiveState,
        ev.offer.workState,
        ev.offer.residenceState,
        ev.offer.isRelocating ? 'Yes' : 'No',
        ev.offer.annualSalary.toFixed(2),
        ev.offer.annualBonus.toFixed(2),
        ev.combinedResult.preTaxSection125Annual.toFixed(2),
        ev.combinedResult.preTax401kAnnual.toFixed(2),
        ev.combinedResult.preTax457bAnnual.toFixed(2),
        ev.employerMatchAnnual.toFixed(2),
        ev.combinedResult.federalIncomeTaxAnnual.toFixed(2),
        fica.toFixed(2),
        stateTotal.toFixed(2),
        ev.totalNetCashAnnual.toFixed(2),
        ev.totalWealthAnnual.toFixed(2),
        ev.baseResult.netPayPeriod.toFixed(2),
        (ev.combinedResult.effectiveTaxRate * 100).toFixed(2),
      ]);
    }

    const csv = rows
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `offer-comparison-${taxYear}-${filingStatus}.csv`;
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
            [ mod. 04 — 50 States + DC · Reciprocity &amp; Dual-State Tax Credit Engine ]
          </p>
          <h1 className="font-blueprint text-3xl sm:text-[40px] font-bold tracking-[-0.03em] text-[#0B0D0E] leading-tight">
            Job Offer &amp; Cross-State Relocation Salary Calculator
          </h1>
          <p className="text-sm text-[#4D5154]">
            Run a cross-state salary comparison for net cash take-home and total compensation wealth (base salary, marginally taxed bonus, 401(k)/457(b), match, interstate reciprocity, and dual-state credits) across supported states.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <SlidingSwitch<SupportedTaxYear>
            ariaLabel="Comparison Tax Year"
            controlRole="group"
            tone="obsidian"
            className="min-w-[164px]"
            value={taxYear}
            onChange={(nextYear) => {
              setTaxYear(nextYear);
              if (nextYear === 2027) {
                setOffers((prev) =>
                  prev.map((o) => {
                    const effRes = o.isRelocating ? o.workState : o.residenceState;
                    const upgradeLocal = effRes === 'PA' && o.localId === 'PA_NONE';
                    const upgradeWorkLocal =
                      !o.isRelocating &&
                      o.workState !== o.residenceState &&
                      o.workState === 'PA' &&
                      !o.workLocalId;
                    if (!upgradeLocal && !upgradeWorkLocal) return o;
                    return {
                      ...o,
                      ...(upgradeLocal ? { localId: 'PA_PHILA_RES' } : {}),
                      ...(upgradeWorkLocal ? { workLocalId: 'PA_PHILA_NONRES' } : {}),
                    };
                  })
                );
              }
            }}
            options={[
              { value: 2026, label: '2026 archive' },
              { value: 2027, label: '2027 Rules' },
            ]}
          />
          <select
            aria-label="Comparison Filing Status"
            value={filingStatus}
            onChange={(e) => setFilingStatus(e.target.value as FilingStatus)}
            className="px-3 py-2 bg-white border border-[#D4D4CC] rounded-[3px] font-mono text-xs text-[#0B0D0E]"
          >
            <option value="single">Single</option>
            <option value="mfj">Married Filing Jointly</option>
            <option value="mfs">Married Filing Separately</option>
            <option value="hoh">Head of Household</option>
          </select>
          {offers.length < 3 && (
            <button
              type="button"
              onClick={addThirdOffer}
              className="warp-btn-press inline-flex items-center gap-1.5 px-4 py-2 font-mono text-xs font-medium text-[#C4F82A] bg-[#0B0D0E] hover:bg-[#1C2023] rounded-[3px] whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add 3rd Offer
            </button>
          )}
        </div>
      </div>

      {/* Quick Cross-State Scenarios & Ranking Basis */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#D4D4CC] rounded-[4px] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] text-[#54585A]">[ quick presets ]</span>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Comparison presets">
            {[
              {
                label: 'TX $125K vs. NYC $155K',
                apply: () =>
                  setOffers([
                    {
                      id: 'offer-a',
                      label: 'Offer A — Austin, TX',
                      annualSalary: 125000,
                      annualBonus: 10000,
                      employerMatchPct: 4,
                      workState: 'TX',
                      residenceState: 'TX',
                      isRelocating: true,
                      localId: 'TX_NONE',
                      section125Annual: 2800,
                      contrib401k: 10000,
                      contrib457b: 0,
                    },
                    {
                      id: 'offer-b',
                      label: 'Offer B — New York City',
                      annualSalary: 155000,
                      annualBonus: 15000,
                      employerMatchPct: 5,
                      workState: 'NY',
                      residenceState: 'NY',
                      isRelocating: true,
                      localId: 'NY_NYC',
                      section125Annual: 2800,
                      contrib401k: 10000,
                      contrib457b: 0,
                    },
                  ]),
              },
              {
                label: 'SF $200K vs. Seattle $185K',
                apply: () =>
                  setOffers([
                    {
                      id: 'offer-a',
                      label: 'Offer A — San Francisco, CA',
                      annualSalary: 200000,
                      annualBonus: 25000,
                      employerMatchPct: 4,
                      workState: 'CA',
                      residenceState: 'CA',
                      isRelocating: true,
                      localId: 'CA_NONE',
                      section125Annual: 3000,
                      contrib401k: taxYear === 2027 ? 25500 : 24500,
                      contrib457b: 0,
                    },
                    {
                      id: 'offer-b',
                      label: 'Offer B — Seattle, WA',
                      annualSalary: 185000,
                      annualBonus: 20000,
                      employerMatchPct: 6,
                      workState: 'WA',
                      residenceState: 'WA',
                      isRelocating: true,
                      localId: 'WA_NONE',
                      section125Annual: 3000,
                      contrib401k: taxYear === 2027 ? 25500 : 24500,
                      contrib457b: 0,
                    },
                  ]),
              },
              {
                label: 'MD–VA Reciprocity Commuter',
                apply: () =>
                  setOffers([
                    {
                      id: 'offer-a',
                      label: 'Offer A — Virginia (Local)',
                      annualSalary: 135000,
                      annualBonus: 10000,
                      employerMatchPct: 5,
                      workState: 'VA',
                      residenceState: 'VA',
                      isRelocating: true,
                      localId: 'VA_NONE',
                      section125Annual: 2400,
                      contrib401k: 12000,
                      contrib457b: 0,
                    },
                    {
                      id: 'offer-b',
                      label: 'Offer B — MD Work / VA Home',
                      annualSalary: 145000,
                      annualBonus: 12000,
                      employerMatchPct: 4,
                      workState: 'MD',
                      residenceState: 'VA',
                      isRelocating: false,
                      localId: 'VA_NONE',
                      section125Annual: 2400,
                      contrib401k: 12000,
                      contrib457b: 0,
                    },
                  ]),
              },
              {
                label: 'NY Work / NJ Home (Dual-State)',
                apply: () =>
                  setOffers([
                    {
                      id: 'offer-a',
                      label: 'Offer A — New Jersey (Local)',
                      annualSalary: 145000,
                      annualBonus: 10000,
                      employerMatchPct: 4,
                      workState: 'NJ',
                      residenceState: 'NJ',
                      isRelocating: true,
                      localId: 'NJ_NONE',
                      section125Annual: 2800,
                      contrib401k: 12000,
                      contrib457b: 0,
                    },
                    {
                      id: 'offer-b',
                      label: 'Offer B — NY Work / NJ Home',
                      annualSalary: 165000,
                      annualBonus: 15000,
                      employerMatchPct: 5,
                      workState: 'NY',
                      residenceState: 'NJ',
                      isRelocating: false,
                      localId: 'NJ_NONE',
                      section125Annual: 2800,
                      contrib401k: 12000,
                      contrib457b: 0,
                    },
                  ]),
              },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={preset.apply}
                className="warp-btn-press px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-[#FCFCFA] hover:border-[#0B0D0E] hover:bg-white font-mono text-[11px] font-medium text-[#0B0D0E] cursor-pointer whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase text-[#6B7073]">Rank By:</span>
          <SlidingSwitch<'netCash' | 'totalWealth'>
            ariaLabel="Rank offers by Net Cash or Total Comp Wealth"
            controlRole="group"
            tone="obsidian"
            size="xs"
            className="min-w-[196px]"
            value={rankMetric}
            onChange={setRankMetric}
            options={[
              { value: 'netCash', label: 'Net Cash' },
              { value: 'totalWealth', label: 'Total Comp' },
            ]}
          />
          <button
            type="button"
            data-testid="compare-share-btn"
            onClick={handleShareCompareLink}
            aria-label="Copy shareable offer comparison link"
            className="warp-btn-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-white hover:border-[#0B0D0E] font-mono text-[11px] font-medium text-[#0B0D0E] cursor-pointer whitespace-nowrap"
          >
            {copiedCompareLink ? (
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
              data-testid="compare-csv-btn"
              onClick={handleExportCompareCsv}
              aria-label="Export offer comparison as CSV"
              className="warp-btn-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-white hover:border-[#0B0D0E] font-mono text-[11px] font-medium text-[#0B0D0E] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3 h-3 text-[#54585A]" />
              <span>CSV</span>
            </button>
          )}
        </div>
      </div>

      {scopeAccess.blocked && (
        <RuleUnavailablePanel
          access={scopeAccess}
          scopeLabel={`Offer Compare · ${taxYear}`}
          onSwitchTo2026={taxYear === 2027 ? () => setTaxYear(2026) : undefined}
        />
      )}

      {/* Offer Configuration Cards (always interactive so users can switch pending states or years) */}
      <section aria-labelledby="compare-offers-heading" className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2">
          <h2 id="compare-offers-heading" className="font-blueprint text-xl font-bold text-[#0B0D0E]">
            Side-by-Side Offer &amp; Relocation Net Pay Comparison ({taxYear})
          </h2>
          <span className="font-mono text-[11px] text-[#54585A] whitespace-nowrap shrink-0">
            {offers.length} OFFERS ACTIVE · RANKED BY {rankMetric === 'totalWealth' ? 'TOTAL COMP' : 'NET CASH'}
          </span>
        </div>
      <div
        className={`grid grid-cols-1 gap-5 ${
          offers.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'
        }`}
      >
        {evaluated.map((ev, idx) => {
          const {
            offer,
            effectiveState,
            scope,
            baseResult,
            combinedResult,
            bonusNetAfterTax,
            bonusEffectiveTaxRate,
            employerMatchAnnual,
            totalNetCashAnnual,
            totalWealthAnnual,
          } = ev;
          const localOpts = getLocalOptionsForState(effectiveState);
          const isCrossStateCommute = !offer.isRelocating && offer.workState !== offer.residenceState;
          const workLocalOpts = isCrossStateCommute
            ? getWorkLocalOptionsForState(offer.workState)
            : [];
          const diffNetCash = totalNetCashAnnual - baselineNetCash;
          const diffTotalWealth = totalWealthAnnual - baselineTotalWealth;
          const activeMetric = metricOf(ev);
          const topCount = evaluated.filter(
            (item) => Math.abs(metricOf(item) - highestMetric) < 0.01
          ).length;
          const isTopOffer =
            !scopeAccess.blocked &&
            highestMetric > 0 &&
            Math.abs(activeMetric - highestMetric) < 0.01 &&
            evaluated.length > 1;
          const isTiedTop = isTopOffer && topCount > 1;

          return (
            <div
              key={offer.id}
              data-testid={`compare-offer-card-${idx}`}
              className={`warp-panel-enter bg-white border rounded-[4px] overflow-hidden flex flex-col justify-between transition-colors duration-200 ${
                isTopOffer ? 'border-[#0B0D0E]' : 'border-[#D4D4CC]'
              }`}
            >
              <div
                className={`px-5 py-2 border-b font-mono text-[11px] flex items-center justify-between transition-colors duration-200 ${
                  isTopOffer
                    ? 'bg-[#0B0D0E] text-[#C4F82A] border-[#0B0D0E]'
                    : 'bg-[#F7F7F3] text-[#54585A] border-[#E5E5DF]'
                }`}
              >
                <span>
                  [ offer 0{idx + 1} · {effectiveState}
                  {!offer.isRelocating && offer.workState !== offer.residenceState
                    ? ` (Work: ${offer.workState})`
                    : ''}{' '}
                  ]
                </span>
                {isTopOffer && (
                  <span>
                    {isTiedTop
                      ? 'TIED LEADER'
                      : rankMetric === 'totalWealth'
                        ? 'HIGHEST TOTAL COMP'
                        : 'HIGHEST NET CASH'}
                  </span>
                )}
              </div>

              <div className="p-5 sm:p-6 space-y-4 flex-1">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#ECECE6]">
                  <input
                    aria-label={`Offer ${idx + 1} Name`}
                    type="text"
                    value={offer.label}
                    onChange={(e) => updateOffer(offer.id, { label: e.target.value })}
                    className="font-blueprint text-xl font-bold text-[#0B0D0E] bg-transparent border-b border-transparent focus:border-[#0B0D0E] focus:outline-none w-full"
                  />
                  {offers.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeOffer(offer.id)}
                      aria-label={`Remove ${offer.label}`}
                      className="text-[#6B7073] hover:text-red-700 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Base Salary + Annual Bonus */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor={`sal-${offer.id}`} className="block font-mono text-[11px] uppercase text-[#54585A] mb-1">
                      Base Salary ($)
                    </label>
                    <input
                      id={`sal-${offer.id}`}
                      type="number"
                      min={0}
                      step={5000}
                      value={offer.annualSalary}
                      onChange={(e) =>
                        updateOffer(offer.id, { annualSalary: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className={`${INPUT_CLASS} font-mono text-base font-semibold tabular-nums`}
                    />
                  </div>
                  <div>
                    <label htmlFor={`bonus-${offer.id}`} className="block font-mono text-[11px] uppercase text-[#54585A] mb-1">
                      Annual Bonus ($)
                    </label>
                    <input
                      id={`bonus-${offer.id}`}
                      type="number"
                      min={0}
                      step={1000}
                      value={offer.annualBonus}
                      onChange={(e) =>
                        updateOffer(offer.id, { annualBonus: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className={`${INPUT_CLASS} font-mono text-base font-semibold tabular-nums`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor={`work-${offer.id}`} className="block font-mono text-[11px] uppercase text-[#54585A] mb-1">
                      Work State
                    </label>
                    <select
                      id={`work-${offer.id}`}
                      value={offer.workState}
                      onChange={(e) => updateOffer(offer.id, { workState: e.target.value as StateCode })}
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
                    <label htmlFor={`res-${offer.id}`} className="block font-mono text-[11px] uppercase text-[#54585A] mb-1">
                      Residence State{offer.isRelocating ? ' (Relocating)' : ''}
                    </label>
                    <select
                      id={`res-${offer.id}`}
                      value={offer.isRelocating ? offer.workState : offer.residenceState}
                      disabled={offer.isRelocating}
                      onChange={(e) =>
                        updateOffer(offer.id, { residenceState: e.target.value as StateCode })
                      }
                      className={`${INPUT_CLASS} disabled:bg-[#F2F2EC] disabled:text-[#6B7073] disabled:cursor-not-allowed`}
                    >
                      {states.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.name} ({s.code})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <label
                  htmlFor={`reloc-${offer.id}`}
                  className="flex items-center gap-2 text-xs text-[#2B3033] cursor-pointer"
                >
                  <input
                    id={`reloc-${offer.id}`}
                    type="checkbox"
                    checked={offer.isRelocating}
                    onChange={(e) => updateOffer(offer.id, { isRelocating: e.target.checked })}
                    className="rounded-[2px] border-[#D4D4CC] accent-[#0B0D0E]"
                  />
                  <span>Relocating residence to work state ({offer.workState})</span>
                </label>

                {localOpts.length > 1 && (
                  <div>
                    <label htmlFor={`loc-${offer.id}`} className="block font-mono text-[11px] uppercase text-[#54585A] mb-1">
                      {effectiveState} {isCrossStateCommute ? 'Residence ' : ''}City / County Local Tax
                    </label>
                    <select
                      id={`loc-${offer.id}`}
                      value={offer.localId}
                      onChange={(e) => updateOffer(offer.id, { localId: e.target.value })}
                      className={INPUT_CLASS}
                    >
                      {localOpts.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.shortLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {isCrossStateCommute && workLocalOpts.length > 1 && (
                  <div>
                    <label htmlFor={`wloc-${offer.id}`} className="block font-mono text-[11px] uppercase text-[#54585A] mb-1">
                      {offer.workState} Work-City Local Tax (Non-Resident)
                    </label>
                    <select
                      id={`wloc-${offer.id}`}
                      data-testid={`compare-work-local-${idx}`}
                      value={offer.workLocalId ?? workLocalOpts[0].id}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        const isNone = nextId === workLocalOpts[0].id || nextId.endsWith('_NONE');
                        updateOffer(offer.id, { workLocalId: isNone ? undefined : nextId });
                      }}
                      className={INPUT_CLASS}
                    >
                      {workLocalOpts.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.shortLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Benefits, Retirement & Employer Match */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor={`s125-${offer.id}`} className="block font-mono text-[11px] uppercase text-[#54585A] mb-1">
                      Sec. 125 ($)
                    </label>
                    <input
                      id={`s125-${offer.id}`}
                      type="number"
                      min={0}
                      step={500}
                      value={offer.section125Annual}
                      onChange={(e) =>
                        updateOffer(offer.id, {
                          section125Annual: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className={`${INPUT_CLASS} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label htmlFor={`k401-${offer.id}`} className="block font-mono text-[11px] uppercase text-[#54585A] mb-1">
                      401(k) Deferral ($)
                    </label>
                    <input
                      id={`k401-${offer.id}`}
                      type="number"
                      min={0}
                      step={1000}
                      value={offer.contrib401k}
                      onChange={(e) =>
                        updateOffer(offer.id, { contrib401k: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className={`${INPUT_CLASS} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label htmlFor={`b457-${offer.id}`} className="block font-mono text-[11px] uppercase text-[#54585A] mb-1">
                      457(b) Pool ($)
                    </label>
                    <input
                      id={`b457-${offer.id}`}
                      type="number"
                      min={0}
                      step={1000}
                      value={offer.contrib457b}
                      onChange={(e) =>
                        updateOffer(offer.id, { contrib457b: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className={`${INPUT_CLASS} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label htmlFor={`match-${offer.id}`} className="block font-mono text-[11px] uppercase text-[#54585A] mb-1">
                      401(k) Match (%)
                    </label>
                    <input
                      id={`match-${offer.id}`}
                      type="number"
                      min={0}
                      max={25}
                      step={0.5}
                      value={offer.employerMatchPct}
                      onChange={(e) =>
                        updateOffer(offer.id, {
                          employerMatchPct: Math.min(25, Math.max(0, Number(e.target.value) || 0)),
                        })
                      }
                      className={`${INPUT_CLASS} font-mono tabular-nums`}
                    />
                  </div>
                </div>

                {combinedResult.crossStateSummary && (
                  <div
                    role="status"
                    data-testid={`compare-cross-state-${idx}`}
                    className={`p-3.5 rounded-[3px] border space-y-2 ${
                      combinedResult.crossStateSummary.mode === 'reciprocity' ||
                      combinedResult.crossStateSummary.mode === 'no_state_income_tax'
                        ? 'bg-[#F4FCE3] border-[#65A30D]/50'
                        : combinedResult.crossStateSummary.convenienceRuleApplies
                          ? 'bg-[#FEF9EE] border-[#E6B85C]'
                          : 'bg-[#F7F7F3] border-[#0B0D0E]/30'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-semibold text-[#0B0D0E]">
                      <span className="inline-flex items-center gap-1.5">
                        {combinedResult.crossStateSummary.mode === 'reciprocity' ||
                        combinedResult.crossStateSummary.mode === 'no_state_income_tax' ? (
                          <Check className="w-3.5 h-3.5 text-[#3F5900] shrink-0" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
                        )}
                        <span>{scope.warningTitle}</span>
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-[2px] bg-[#0B0D0E] text-[#C4F82A]">
                        {combinedResult.crossStateSummary.mode === 'reciprocity'
                          ? combinedResult.crossStateSummary.reciprocityForm ?? 'RECIPROCITY'
                          : combinedResult.crossStateSummary.mode === 'no_state_income_tax'
                            ? 'NO STATE INCOME TAX'
                            : combinedResult.crossStateSummary.mode === 'single_taxing_state'
                              ? combinedResult.crossStateSummary.workStateHasNoIncomeTax
                                ? `${combinedResult.crossStateSummary.residenceStateCode} TAX ONLY`
                                : `${combinedResult.crossStateSummary.workStateCode} NON-RES ONLY`
                              : 'DUAL-STATE CREDIT'}
                      </span>
                    </div>
                    <p className="text-xs text-[#2B3033] leading-relaxed">
                      {combinedResult.crossStateSummary.summaryNote}
                    </p>
                    {combinedResult.crossStateSummary.mode === 'dual_state_credit' ? (
                      <div className="pt-2 border-t border-[#0B0D0E]/10 grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[11px] tabular-nums text-[#2B3033]">
                        <span>
                          {combinedResult.crossStateSummary.workStateCode} Work Tax:
                        </span>
                        <span className="text-right font-semibold text-[#0B0D0E]">
                          {formatCurrency(combinedResult.crossStateSummary.workStateIncomeTaxAnnual)}
                        </span>
                        <span>
                          {combinedResult.crossStateSummary.residenceStateCode} Credit Applied:
                        </span>
                        <span className="text-right text-[#3F5900]">
                          -{formatCurrency(combinedResult.crossStateSummary.residentTaxCreditAnnual)}
                        </span>
                        <span>
                          {combinedResult.crossStateSummary.residenceStateCode} Net Balance:
                        </span>
                        <span className="text-right font-semibold text-[#0B0D0E]">
                          {formatCurrency(combinedResult.crossStateSummary.residenceStateNetTaxAnnual)}
                        </span>
                        {(combinedResult.crossStateSummary.workLocalTaxAnnual ?? 0) > 0 && (
                          <>
                            <span>
                              Work-City Tax
                              {combinedResult.crossStateSummary.workLocalLabelApplied
                                ? ` (${combinedResult.crossStateSummary.workLocalLabelApplied})`
                                : ''}
                              :
                            </span>
                            <span className="text-right font-semibold text-[#0B0D0E]">
                              {formatCurrency(combinedResult.crossStateSummary.workLocalTaxAnnual ?? 0)}
                            </span>
                          </>
                        )}
                        <span>Payroll Ins. Situs:</span>
                        <span className="text-right font-semibold text-[#0B0D0E]">
                          {combinedResult.crossStateSummary.mandatoryProgramsSitus}
                        </span>
                      </div>
                    ) : combinedResult.crossStateSummary.mode === 'no_state_income_tax' ? (
                      <div className="pt-2 border-t border-[#0B0D0E]/10 grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[11px] tabular-nums text-[#2B3033]">
                        <span>
                          {combinedResult.crossStateSummary.workStateCode} &amp; {combinedResult.crossStateSummary.residenceStateCode} State Tax:
                        </span>
                        <span className="text-right font-semibold text-[#0B0D0E]">$0.00 (No Tax)</span>
                        <span>Payroll Ins. Situs:</span>
                        <span className="text-right font-semibold text-[#0B0D0E]">
                          {combinedResult.crossStateSummary.mandatoryProgramsSitus}
                        </span>
                      </div>
                    ) : combinedResult.crossStateSummary.mode === 'single_taxing_state' ? (
                      <div className="pt-2 border-t border-[#0B0D0E]/10 grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[11px] tabular-nums text-[#2B3033]">
                        {combinedResult.crossStateSummary.workStateHasNoIncomeTax ? (
                          <>
                            <span>
                              {combinedResult.crossStateSummary.workStateCode} Work State Tax:
                            </span>
                            <span className="text-right font-semibold text-[#0B0D0E]">$0.00 (No Tax)</span>
                            <span>
                              {combinedResult.crossStateSummary.residenceStateCode} Residence Tax:
                            </span>
                            <span className="text-right font-semibold text-[#0B0D0E]">
                              {formatCurrency(combinedResult.crossStateSummary.residenceStateNetTaxAnnual)}
                            </span>
                          </>
                        ) : (
                          <>
                            <span>
                              {combinedResult.crossStateSummary.workStateCode} Non-Res Tax:
                            </span>
                            <span className="text-right font-semibold text-[#0B0D0E]">
                              {formatCurrency(combinedResult.crossStateSummary.workStateIncomeTaxAnnual)}
                            </span>
                            <span>
                              {combinedResult.crossStateSummary.residenceStateCode} Residence Tax:
                            </span>
                            <span className="text-right font-semibold text-[#0B0D0E]">$0.00 (No Tax)</span>
                          </>
                        )}
                        {(combinedResult.crossStateSummary.workLocalTaxAnnual ?? 0) > 0 && (
                          <>
                            <span>
                              Work-City Tax
                              {combinedResult.crossStateSummary.workLocalLabelApplied
                                ? ` (${combinedResult.crossStateSummary.workLocalLabelApplied})`
                                : ''}
                              :
                            </span>
                            <span className="text-right font-semibold text-[#0B0D0E]">
                              {formatCurrency(combinedResult.crossStateSummary.workLocalTaxAnnual ?? 0)}
                            </span>
                          </>
                        )}
                        <span>Payroll Ins. Situs:</span>
                        <span className="text-right font-semibold text-[#0B0D0E]">
                          {combinedResult.crossStateSummary.mandatoryProgramsSitus}
                        </span>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-[#0B0D0E]/10 grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[11px] tabular-nums text-[#2B3033]">
                        <span>
                          {combinedResult.crossStateSummary.residenceStateCode} Resident State Tax:
                        </span>
                        <span className="text-right font-semibold text-[#0B0D0E]">
                          {combinedResult.crossStateSummary.residenceStateHasNoIncomeTax
                            ? '$0.00 (No Tax)'
                            : formatCurrency(combinedResult.crossStateSummary.residenceStateNetTaxAnnual)}
                        </span>
                        {(combinedResult.crossStateSummary.workLocalTaxAnnual ?? 0) > 0 && (
                          <>
                            <span>
                              Work-City Tax
                              {combinedResult.crossStateSummary.workLocalLabelApplied
                                ? ` (${combinedResult.crossStateSummary.workLocalLabelApplied})`
                                : ''}
                              :
                            </span>
                            <span className="text-right font-semibold text-[#0B0D0E]">
                              {formatCurrency(combinedResult.crossStateSummary.workLocalTaxAnnual ?? 0)}
                            </span>
                          </>
                        )}
                        <span>Payroll Ins. Situs:</span>
                        <span className="text-right font-semibold text-[#0B0D0E]">
                          {combinedResult.crossStateSummary.mandatoryProgramsSitus}
                        </span>
                      </div>
                    )}
                    {combinedResult.crossStateSummary.convenienceRuleApplies && (
                      <p className="text-[11px] font-medium text-[#7C4706] leading-relaxed">
                        Convenience of the Employer Rule applies in {combinedResult.crossStateSummary.workStateCode}: remote workers assigned to a {combinedResult.crossStateSummary.workStateCode} office remain subject to {combinedResult.crossStateSummary.workStateCode} non-resident tax.
                      </p>
                    )}
                    {scope.reciprocityNote &&
                      combinedResult.crossStateSummary.mode === 'reciprocity' && (
                        <p className="text-[11px] text-[#3F5900] leading-relaxed">
                          {scope.reciprocityNote}
                        </p>
                      )}
                  </div>
                )}

                {combinedResult.retirementLimitWarnings.length > 0 && (
                  <div
                    role="alert"
                    data-testid={`compare-limit-warning-${idx}`}
                    className="p-3 rounded-[3px] bg-[#FEF9EE] border border-[#E6B85C] space-y-1"
                  >
                    <div className="flex items-start gap-2 text-xs font-semibold text-[#7C4706]">
                      <AlertTriangle className="w-3.5 h-3.5 text-[#B45309] shrink-0 mt-0.5" />
                      <span>IRS Deferral Cap Applied</span>
                    </div>
                    {combinedResult.retirementLimitWarnings.map((w, wIdx) => (
                      <p key={wIdx} className="text-xs text-[#7C4706]/90 leading-relaxed">
                        {w}
                      </p>
                    ))}
                  </div>
                )}

                {combinedResult.conformityNotes.length > 0 && (
                  <div
                    data-testid={`compare-conformity-note-${idx}`}
                    className="p-3 rounded-[3px] bg-[#F7F7F3] border border-[#D4D4CC] space-y-1"
                  >
                    <div className="flex items-start gap-2 text-xs font-semibold text-[#0B0D0E]">
                      <Info className="w-3.5 h-3.5 text-[#54585A] shrink-0 mt-0.5" />
                      <span>
                        {combinedResult.crossStateSummary
                          ? `${combinedResult.crossStateSummary.workStateCode} → ${combinedResult.crossStateSummary.residenceStateCode} Conformity Note`
                          : `${effectiveState} State Conformity Note`}
                      </span>
                    </div>
                    {combinedResult.conformityNotes.map((note, nIdx) => (
                      <p key={nIdx} className="text-xs text-[#4D5154] leading-relaxed">
                        {note}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              {/* Result Summary Footer */}
              {scopeAccess.blocked ? (
                <div className="p-4 border-t border-[#D4D4CC] bg-[#F7F7F3] text-xs font-mono text-[#54585A]">
                  {scopeAccess.loading
                    ? 'Verifying 2027 tax rules…'
                    : 'Net pay hidden until verified rules apply. Adjust state or year above.'}
                </div>
              ) : (
              <div
                className={`p-5 border-t space-y-2 transition-colors duration-200 ${
                  isTopOffer
                    ? 'bg-[#0B0D0E] text-white border-[#0B0D0E]'
                    : 'bg-[#F7F7F3] text-[#0B0D0E] border-[#D4D4CC]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className={`font-mono text-[10px] uppercase tracking-wider ${
                      isTopOffer ? 'text-[#9BA1A6]' : 'text-[#54585A]'
                    }`}
                  >
                    {rankMetric === 'totalWealth' ? 'Total Comp Wealth' : 'Annual Net Cash'}
                  </span>
                  <span
                    className={`font-mono text-2xl sm:text-3xl font-semibold tabular-nums ${
                      isTopOffer ? 'text-[#C4F82A]' : 'text-[#0B0D0E]'
                    }`}
                  >
                    <AnimatedNumber
                      value={rankMetric === 'totalWealth' ? totalWealthAnnual : totalNetCashAnnual}
                      format={formatCurrency}
                      duration={190}
                    />
                  </span>
                </div>

                <div
                  className={`flex items-baseline justify-between text-xs ${
                    isTopOffer ? 'text-[#C5C9CC]' : 'text-[#4D5154]'
                  }`}
                >
                  <span>
                    {rankMetric === 'totalWealth'
                      ? 'Annual Net Cash (Base + Bonus)'
                      : 'Total Comp Wealth (+Ret. & Match)'}
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatCurrency(
                      rankMetric === 'totalWealth' ? totalNetCashAnnual : totalWealthAnnual
                    )}
                  </span>
                </div>

                <div
                  className={`flex items-baseline justify-between text-xs ${
                    isTopOffer ? 'text-[#C5C9CC]' : 'text-[#4D5154]'
                  }`}
                >
                  <span>Biweekly Base Take-Home</span>
                  <span className="font-mono font-semibold tabular-nums">
                    <AnimatedNumber
                      value={baseResult.netPayPeriod}
                      format={formatCurrency}
                      duration={190}
                    />
                  </span>
                </div>

                {offer.annualBonus > 0 && (
                  <div
                    className={`flex items-baseline justify-between text-xs ${
                      isTopOffer ? 'text-[#C5C9CC]' : 'text-[#4D5154]'
                    }`}
                  >
                    <span>
                      Bonus Net ({(bonusEffectiveTaxRate * 100).toFixed(1)}% marginal tax)
                    </span>
                    <span className="font-mono tabular-nums">
                      +{formatCurrency(bonusNetAfterTax)}
                    </span>
                  </div>
                )}

                {(employerMatchAnnual > 0 || offer.employerMatchPct > 0) && (
                  <div
                    className={`flex items-baseline justify-between text-xs ${
                      isTopOffer ? 'text-[#C5C9CC]' : 'text-[#4D5154]'
                    }`}
                  >
                    <span>
                      {employerMatchAnnual > 0
                        ? `Employer 401(k) Match (${offer.employerMatchPct}%)`
                        : `Employer 401(k) Match (needs 401k contrib)`}
                    </span>
                    <span className="font-mono tabular-nums">
                      {employerMatchAnnual > 0 ? `+${formatCurrency(employerMatchAnnual)}/yr` : '$0.00/yr'}
                    </span>
                  </div>
                )}

                <div
                  className={`flex items-baseline justify-between text-xs ${
                    isTopOffer ? 'text-[#C5C9CC]' : 'text-[#4D5154]'
                  }`}
                >
                  <span>State + Local + Mandatory Ins.</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(
                      combinedResult.stateIncomeTaxAnnual +
                        combinedResult.localTaxAnnual +
                        combinedResult.mandatoryProgramsAnnual
                    )}
                  </span>
                </div>

                <div
                  className={`flex items-baseline justify-between text-xs ${
                    isTopOffer ? 'text-[#C5C9CC]' : 'text-[#4D5154]'
                  }`}
                >
                  <span>Effective Tax Rate (All Cash)</span>
                  <span className="font-mono tabular-nums">
                    {formatPercent(combinedResult.effectiveTaxRate)}
                  </span>
                </div>

                {idx > 0 && (
                  <div
                    className={`pt-2.5 border-t space-y-1 text-xs font-semibold ${
                      isTopOffer ? 'border-white/15' : 'border-[#D4D4CC]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between">
                      <span>Net Cash vs. Offer 1</span>
                      <span
                        className={`font-mono tabular-nums ${
                          isTopOffer
                            ? diffNetCash >= 0
                              ? 'text-[#C4F82A]'
                              : 'text-amber-300'
                            : diffNetCash >= 0
                              ? 'text-[#0B0D0E]'
                              : 'text-red-700'
                        }`}
                      >
                        {formatCurrency(diffNetCash, true)} / yr
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between font-normal opacity-90">
                      <span>Total Comp vs. Offer 1</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(diffTotalWealth, true)} / yr
                      </span>
                    </div>
                  </div>
                )}
              </div>
              )}
            </div>
          );
        })}
      </div>
      </section>

      {/* Independently Written Cross-State Relocation & Total Comp Guide */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] p-6 space-y-5">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
            [ guide — cross-state relocation, reciprocity &amp; total comp math ]
          </p>
          <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
            Evaluating Cross-State Job Offers Beyond Headline Base Salary
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-[#2B3033] leading-relaxed">
          <div className="space-y-3">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Interstate Reciprocity vs. Dual-State Resident Tax Credits
            </h3>
            <p>
              When you live in one state and commute across a border (unchecked &ldquo;Relocating&rdquo; box above), two very different regimes apply. Pairs with a formal <strong>reciprocity treaty</strong> (such as PA–NJ, MD–VA, or Washington, D.C. under the Home Rule Act) let you file an exemption form so you only pay income tax to your home state. Pairs without reciprocity—like working in New York while living in New Jersey or working in Oregon while living in Washington—require paying work-state non-resident tax first, with your home state issuing a resident credit so your combined state income tax equals roughly the <em>higher</em> of the two states.
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Why Total Comp Wealth Often Flips the Winner Over Net Cash
            </h3>
            <p>
              A job offering a 6% 401(k) match and lower Section 125 health premiums can build $8,000–$15,000 more annual net worth than a competing offer with a slightly higher cash paycheck. Switch the ranking toggle above between <strong>Net Cash</strong> (checking-account deposit) and <strong>Total Comp</strong> (cash + 401(k)/457(b) deferrals + employer match), or test an independent contractor alternative in our{' '}
              <a
                href="/1099-vs-w2-calculator/"
                onClick={(e) => handleLink(e, '/1099-vs-w2-calculator/')}
                className="font-medium text-[#0B0D0E] underline underline-offset-4"
              >
                1099 vs. W-2 Tax Calculator
              </a>
              .
            </p>
          </div>
        </div>
      </section>

      {/* Internal Linking Loop */}
      <nav
        aria-label="Related paycheck tools"
        className="bg-white border border-[#D4D4CC] rounded-[4px] p-4 flex flex-wrap items-center justify-between gap-3"
      >
        <span className="font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
          [ related modules ]
        </span>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono">
          {[
            { label: 'US Paycheck Calculator', href: '/' },
            { label: 'W-4 Withholding Calculator', href: '/w4-calculator/' },
            { label: 'Texas Paycheck Calculator', href: '/paycheck-calculator/texas/' },
            { label: 'California Paycheck Calculator', href: '/paycheck-calculator/california/' },
            { label: 'NYC Paycheck Calculator', href: '/paycheck-calculator/new-york/' },
            { label: 'Bonus Tax Calculator', href: '/bonus-tax-calculator/' },
            { label: 'Overtime Tax Calculator', href: '/overtime-tax-calculator/' },
            { label: '2027 IRS Tax Tables', href: '/methodology/' },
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
    </div>
  );
}
