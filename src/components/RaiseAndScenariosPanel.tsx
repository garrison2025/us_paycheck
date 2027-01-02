import { Bookmark, Check, Plus, Trash2, TrendingUp } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { formatCurrency, formatCurrencyWhole, round2 } from '../lib/calc/helpers';
import {
  calculateRaiseImpact,
  type RaiseMode,
  type SavedScenario,
} from '../lib/calc/scenarios';
import type { EngineMode, PaycheckInput } from '../lib/tax/types';

interface RaiseAndScenariosPanelProps {
  input: PaycheckInput;
  engineMode: EngineMode;
  k401Percent?: number;
  currentNetAnnual: number;
  frequencyShortLabel: string;
  savedScenarios: SavedScenario[];
  onApplyRaise: (raisedInput: PaycheckInput) => void;
  onSaveScenario: (customName: string) => void;
  onLoadScenario: (scenario: SavedScenario) => void;
  onDeleteScenario: (id: string) => void;
}

const RAISE_PRESETS: Array<{ label: string; mode: RaiseMode; value: number }> = [
  { label: '+5%', mode: 'percent', value: 5 },
  { label: '+10%', mode: 'percent', value: 10 },
  { label: '+15%', mode: 'percent', value: 15 },
  { label: '+$10K', mode: 'dollar', value: 10000 },
  { label: '+$25K', mode: 'dollar', value: 25000 },
];

export function RaiseAndScenariosPanel({
  input,
  engineMode,
  k401Percent,
  currentNetAnnual,
  frequencyShortLabel,
  savedScenarios,
  onApplyRaise,
  onSaveScenario,
  onLoadScenario,
  onDeleteScenario,
}: RaiseAndScenariosPanelProps) {
  const [activeTool, setActiveTool] = useState<'none' | 'raise' | 'saved'>('none');
  const [raiseMode, setRaiseMode] = useState<RaiseMode>('percent');
  const [raiseValue, setRaiseValue] = useState<number>(10);
  const [scenarioName, setScenarioName] = useState<string>('');
  const [justSaved, setJustSaved] = useState(false);

  const raiseImpact = useMemo(() => {
    if (activeTool !== 'raise') return null;
    return calculateRaiseImpact({
      baseInput: input,
      raiseMode,
      raiseValue,
      engineMode,
      k401Percent,
    });
  }, [activeTool, input, raiseMode, raiseValue, engineMode, k401Percent]);

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveScenario(scenarioName);
    setScenarioName('');
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1600);
  };

  return (
    <div
      data-testid="raise-scenarios-panel"
      className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden print:hidden"
    >
      {/* Compact Blueprint Action Strip */}
      <div className="px-4 sm:px-5 py-2.5 bg-[#F7F7F3] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTool((prev) => (prev === 'raise' ? 'none' : 'raise'))}
            aria-expanded={activeTool === 'raise'}
            className={`warp-btn-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] border font-mono text-xs font-medium cursor-pointer transition-colors ${
              activeTool === 'raise'
                ? 'bg-[#0B0D0E] border-[#0B0D0E] text-[#C4F82A]'
                : 'bg-white border-[#D4D4CC] text-[#0B0D0E] hover:border-[#0B0D0E]'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Raise / Promotion Impact</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTool((prev) => (prev === 'saved' ? 'none' : 'saved'))}
            aria-expanded={activeTool === 'saved'}
            className={`warp-btn-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] border font-mono text-xs font-medium cursor-pointer transition-colors ${
              activeTool === 'saved'
                ? 'bg-[#0B0D0E] border-[#0B0D0E] text-[#C4F82A]'
                : 'bg-white border-[#D4D4CC] text-[#0B0D0E] hover:border-[#0B0D0E]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Saved Scenarios ({savedScenarios.length})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onSaveScenario('');
            setJustSaved(true);
            setActiveTool('saved');
            window.setTimeout(() => setJustSaved(false), 1600);
          }}
          aria-label="Quick save current paycheck scenario locally"
          className="warp-btn-press inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[2px] border border-[#0B0D0E] bg-[#C4F82A]/60 hover:bg-[#C4F82A] font-mono text-[11px] font-semibold text-[#0B0D0E] cursor-pointer"
        >
          {justSaved ? (
            <>
              <Check className="w-3 h-3" />
              <span>Saved Locally</span>
            </>
          ) : (
            <>
              <Plus className="w-3 h-3" />
              <span>Save Current</span>
            </>
          )}
        </button>
      </div>

      {/* Expandable Tool 1: Raise / Promotion Marginal Impact */}
      {activeTool === 'raise' && raiseImpact && (
        <div
          data-testid="raise-impact-drawer"
          className="p-4 sm:p-5 border-t border-[#E5E5DF] bg-white space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[11px] text-[#54585A] mr-1">Simulate Raise:</span>
              {RAISE_PRESETS.map((p) => {
                const isActive = raiseMode === p.mode && raiseValue === p.value;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setRaiseMode(p.mode);
                      setRaiseValue(p.value);
                    }}
                    className={`px-2.5 py-1 font-mono text-xs border rounded-[2px] cursor-pointer tabular-nums ${
                      isActive
                        ? 'bg-[#C4F82A] border-[#0B0D0E] text-[#0B0D0E] font-semibold'
                        : 'bg-[#FCFCFA] border-[#D4D4CC] text-[#4D5154] hover:border-[#0B0D0E] hover:text-[#0B0D0E]'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex border border-[#D4D4CC] rounded-[2px] overflow-hidden font-mono text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setRaiseMode('percent');
                    setRaiseValue(10);
                  }}
                  aria-pressed={raiseMode === 'percent'}
                  className={`px-2 py-1 cursor-pointer ${
                    raiseMode === 'percent'
                      ? 'bg-[#0B0D0E] text-[#C4F82A] font-semibold'
                      : 'bg-[#F7F7F3] text-[#54585A]'
                  }`}
                >
                  %
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRaiseMode('dollar');
                    setRaiseValue(10000);
                  }}
                  aria-pressed={raiseMode === 'dollar'}
                  className={`px-2 py-1 border-l border-[#D4D4CC] cursor-pointer ${
                    raiseMode === 'dollar'
                      ? 'bg-[#0B0D0E] text-[#C4F82A] font-semibold'
                      : 'bg-[#F7F7F3] text-[#54585A]'
                  }`}
                >
                  $
                </button>
              </div>
              <input
                type="number"
                aria-label="Custom raise amount"
                min={0}
                step={raiseMode === 'percent' ? 1 : 1000}
                value={raiseValue}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setRaiseValue(Number.isFinite(n) && n >= 0 ? n : 0);
                }}
                className="w-24 px-2.5 py-1 bg-[#FCFCFA] border border-[#D4D4CC] rounded-[2px] font-mono text-xs font-semibold text-right text-[#0B0D0E] tabular-nums focus:outline-none focus:border-[#0B0D0E]"
              />
              <button
                type="button"
                onClick={() => onApplyRaise(raiseImpact.raisedInput)}
                disabled={raiseImpact.grossDeltaAnnual <= 0}
                className="warp-btn-press px-3 py-1 bg-[#0B0D0E] text-[#C4F82A] hover:bg-[#1E2224] disabled:opacity-40 font-mono text-xs font-medium rounded-[2px] cursor-pointer whitespace-nowrap"
              >
                Apply Raise
              </button>
            </div>
          </div>

          {/* Marginal Breakdown KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F7F7F3] border border-[#E5E5DF] rounded-[3px] p-3.5 font-mono tabular-nums">
            <div>
              <p className="text-[10px] uppercase text-[#54585A]">Gross Increase</p>
              <p className="text-sm font-semibold text-[#0B0D0E] mt-0.5">
                {formatCurrencyWhole(raiseImpact.grossDeltaAnnual)}/yr
              </p>
              <p className="text-[10px] text-[#6B7073]">
                → {formatCurrencyWhole(raiseImpact.newGrossAnnual)}/yr
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-[#54585A]">Net Take-Home Gain</p>
              <p
                data-testid="raise-net-delta"
                className="text-sm font-semibold text-[#3F5900] mt-0.5"
              >
                {formatCurrency(raiseImpact.netDeltaAnnual, true)}/yr
              </p>
              <p className="text-[10px] text-[#54585A]">
                {formatCurrency(raiseImpact.netDeltaPeriod, true)} / {frequencyShortLabel}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-[#54585A]">Retained Per $1</p>
              <p className="text-sm font-semibold text-[#0B0D0E] mt-0.5">
                {(raiseImpact.takeHomeRetentionRate * 100).toFixed(1)}%
              </p>
              <p className="text-[10px] text-[#6B7073]">
                Marginal tax {(raiseImpact.effectiveMarginalTaxRate * 100).toFixed(1)}%
                {(() => {
                  const deferralDelta = round2(
                    raiseImpact.preTaxDeltaAnnual + raiseImpact.postTaxDeltaAnnual
                  );
                  return raiseImpact.grossDeltaAnnual > 0 && deferralDelta > 0.01
                    ? ` · Deferrals ${((deferralDelta / raiseImpact.grossDeltaAnnual) * 100).toFixed(1)}%`
                    : '';
                })()}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-[#54585A]">Tax Split on Raise</p>
              <p className="text-[11px] text-[#0B0D0E] mt-0.5">
                Fed {formatCurrencyWhole(raiseImpact.federalDeltaAnnual)} · FICA{' '}
                {formatCurrencyWhole(raiseImpact.ficaDeltaAnnual)}
              </p>
              <p className="text-[10px] text-[#6B7073]">
                State/Loc {formatCurrencyWhole(raiseImpact.stateLocalDeltaAnnual)}
                {raiseImpact.bracketJumped
                  ? ` · Fed ${Math.round(raiseImpact.oldMarginalFedRate * 100)}%→${Math.round(raiseImpact.newMarginalFedRate * 100)}%`
                  : ''}
              </p>
              {(() => {
                const otherPostTaxDelta = round2(
                  raiseImpact.postTaxDeltaAnnual - raiseImpact.mandatoryRothCatchupDeltaAnnual
                );
                const parts: string[] = [];
                if (Math.abs(raiseImpact.preTaxDeltaAnnual) > 0.01) {
                  parts.push(`Pre-Tax ${formatCurrencyWhole(raiseImpact.preTaxDeltaAnnual)}`);
                }
                if (Math.abs(raiseImpact.mandatoryRothCatchupDeltaAnnual) > 0.01) {
                  parts.push(
                    `Roth Catch-Up ${formatCurrencyWhole(raiseImpact.mandatoryRothCatchupDeltaAnnual)}`
                  );
                }
                if (Math.abs(otherPostTaxDelta) > 0.01) {
                  parts.push(`Post-Tax ${formatCurrencyWhole(otherPostTaxDelta)}`);
                }
                if (parts.length === 0) return null;
                return (
                  <p
                    data-testid="raise-deduction-delta"
                    className="text-[10px] text-[#3F5900] font-medium mt-0.5"
                  >
                    {parts.join(' · ')}
                  </p>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Expandable Tool 2: Browser-Local Saved Scenarios */}
      {activeTool === 'saved' && (
        <div
          data-testid="saved-scenarios-drawer"
          className="p-4 sm:p-5 border-t border-[#E5E5DF] bg-white space-y-4"
        >
          <form onSubmit={handleSaveSubmit} className="flex flex-wrap items-center gap-2">
            <label htmlFor="scenario-name-input" className="sr-only">
              Scenario name
            </label>
            <input
              id="scenario-name-input"
              type="text"
              maxLength={60}
              placeholder="Optional label (e.g., Offer A — NYC vs Austin)..."
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
              className="flex-1 min-w-[200px] px-3 py-1.5 bg-[#FCFCFA] border border-[#D4D4CC] rounded-[2px] text-xs text-[#0B0D0E] focus:outline-none focus:border-[#0B0D0E]"
            />
            <button
              type="submit"
              className="warp-btn-press px-3 py-1.5 bg-[#0B0D0E] text-[#C4F82A] hover:bg-[#1E2224] font-mono text-xs font-medium rounded-[2px] cursor-pointer whitespace-nowrap"
            >
              Save to Browser
            </button>
          </form>

          {savedScenarios.length === 0 ? (
            <p className="font-mono text-xs text-[#6B7073] py-2">
              No saved scenarios yet. Save up to 8 scenarios locally in this browser (zero cloud storage or tracking) to compare job offers and tax years side-by-side.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {savedScenarios.map((sc) => {
                const netDiff = sc.netPayAnnual - currentNetAnnual;
                return (
                  <div
                    key={sc.id}
                    className="border border-[#D4D4CC] rounded-[3px] p-3 bg-[#FCFCFA] flex flex-col justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-mono text-xs font-semibold text-[#0B0D0E] truncate" title={sc.name}>
                          {sc.name}
                        </p>
                        <button
                          type="button"
                          onClick={() => onDeleteScenario(sc.id)}
                          aria-label={`Delete saved scenario ${sc.name}`}
                          className="text-[#6B7073] hover:text-[#991B1B] cursor-pointer p-0.5 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="font-mono text-[11px] text-[#4D5154] tabular-nums">
                        Net <span className="font-semibold text-[#0B0D0E]">{formatCurrencyWhole(sc.netPayAnnual)}/yr</span>
                      </p>
                      <p
                        className={`font-mono text-[10px] tabular-nums ${
                          Math.abs(netDiff) < 1
                            ? 'text-[#6B7073]'
                            : netDiff > 0
                              ? 'text-[#3F5900] font-medium'
                              : 'text-[#991B1B]'
                        }`}
                      >
                        {Math.abs(netDiff) < 1
                          ? 'Matches active scenario'
                          : `${netDiff > 0 ? '+' : ''}${formatCurrencyWhole(netDiff)}/yr vs. active`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onLoadScenario(sc)}
                      aria-label={`Load saved scenario ${sc.name}`}
                      className="w-full py-1 px-2 border border-[#0B0D0E] bg-white hover:bg-[#0B0D0E] hover:text-[#C4F82A] font-mono text-[11px] font-medium text-[#0B0D0E] rounded-[2px] transition-colors cursor-pointer"
                    >
                      Load Scenario
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
