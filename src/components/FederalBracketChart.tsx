import React, { useState } from 'react';
import type { FederalBracketSummary } from '../lib/calc/brackets';
import { formatCurrencyWhole } from '../lib/calc/helpers';
import { AnimatedNumber } from './AnimatedNumber';

interface FederalBracketChartProps {
  summary: FederalBracketSummary;
}

export function FederalBracketChart({ summary }: FederalBracketChartProps) {
  const [hoveredRate, setHoveredRate] = useState<string | null>(null);
  const [selectedRate, setSelectedRate] = useState<string | null>(null);
  const activeRate = hoveredRate ?? selectedRate;

  const inspectedSlice =
    (activeRate ? summary.slices.find((s) => s.rateLabel === activeRate) : null) ??
    summary.slices.find((s) => s.isMarginal) ??
    summary.slices[0];

  const inspectedRange = inspectedSlice
    ? inspectedSlice.max
      ? `${formatCurrencyWhole(inspectedSlice.min)} – ${formatCurrencyWhole(inspectedSlice.max)}`
      : `${formatCurrencyWhole(inspectedSlice.min)}+`
    : '';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-xs font-mono text-[#54585A]">
            Taxable income after {formatCurrencyWhole(summary.standardDeduction)} standard deduction
            {summary.isStep2HalfWidth ? ' · W-4 Step 2 half-width table' : ''}
          </p>
          <p className="text-lg font-mono font-semibold tabular-nums text-[#0B0D0E]">
            <AnimatedNumber value={summary.taxableIncome} format={formatCurrencyWhole} duration={180} />{' '}
            <span className="text-xs font-normal text-[#3F5900]">
              {summary.taxableIncome > 0
                ? `· Marginal ${Math.round(summary.marginalRate * 100)}%`
                : '· 0% (within standard deduction)'}
            </span>
          </p>
        </div>
        <p className="text-xs font-mono tabular-nums text-[#54585A]">
          Progressive Federal Tax:{' '}
          <strong className="font-semibold text-[#0B0D0E]">
            <AnimatedNumber
              value={summary.totalFederalTaxFromBrackets}
              format={formatCurrencyWhole}
              duration={180}
            />
          </strong>
        </p>
      </div>

      {/* 7-column Interactive Warp step-bar bracket visualization */}
      <div
        className="grid grid-cols-7 gap-2 items-end pt-2"
        role="group"
        aria-label={`Federal marginal tax brackets for ${summary.taxYear}, marginal rate ${Math.round(summary.marginalRate * 100)} percent`}
        onMouseLeave={() => setHoveredRate(null)}
      >
        {summary.slices.map((slice) => {
          const barHeightPct = Math.round((slice.rate / 0.37) * 100);
          const fillRatio = Math.max(0, Math.min(1, slice.fillRatio));
          const hasIncome = slice.taxableInBracket > 0;
          const isInspected = activeRate === slice.rateLabel;
          const isDimmed = activeRate !== null && !isInspected;

          return (
            <button
              key={slice.rateLabel}
              type="button"
              aria-pressed={selectedRate === slice.rateLabel}
              onClick={() =>
                setSelectedRate((prev) => (prev === slice.rateLabel ? null : slice.rateLabel))
              }
              onMouseEnter={() => setHoveredRate(slice.rateLabel)}
              onFocus={() => setHoveredRate(slice.rateLabel)}
              onBlur={() => setHoveredRate(null)}
              aria-label={`${slice.rateLabel} federal bracket: ${formatCurrencyWhole(slice.taxableInBracket)} taxed, ${formatCurrencyWhole(slice.taxInBracket)} federal tax`}
              className={`group flex flex-col items-center gap-1.5 min-w-0 text-left cursor-pointer rounded-[3px] p-1 -m-1 transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D0E] ${
                isDimmed ? 'opacity-55' : 'opacity-100'
              }`}
            >
              <span
                className={`text-[11px] font-mono tabular-nums truncate max-w-full transition-colors duration-150 ${
                  isInspected || slice.isMarginal
                    ? 'text-[#0B0D0E] font-semibold'
                    : 'text-[#6B7073]'
                }`}
              >
                {hasIncome ? (
                  <>
                    <span className="hidden sm:inline">{formatCurrencyWhole(slice.taxInBracket)}</span>
                    <span className="sm:hidden">
                      {slice.taxInBracket >= 10000
                        ? `$${Math.round(slice.taxInBracket / 1000)}k`
                        : slice.taxInBracket >= 1000
                          ? `$${(slice.taxInBracket / 1000).toFixed(1)}k`
                          : formatCurrencyWhole(slice.taxInBracket)}
                    </span>
                  </>
                ) : (
                  '—'
                )}
              </span>

              <div className="w-full h-28 flex items-end">
                <div
                  style={{ height: `${Math.max(24, barHeightPct)}%` }}
                  className={`relative w-full border rounded-[2px] overflow-hidden flex items-end transition-all duration-150 ${
                    isInspected
                      ? 'border-[#0B0D0E] bg-[#ECECE6] -translate-y-0.5 shadow-[0_6px_14px_-8px_rgba(11,13,14,0.35)]'
                      : slice.isMarginal
                        ? 'border-[#0B0D0E]/70 bg-[#F3F3EE]'
                        : 'border-[#D7D7D0] bg-[#F3F3EE]'
                  }`}
                >
                  <div
                    style={{
                      transform: `scaleY(${fillRatio})`,
                      transformOrigin: 'bottom',
                    }}
                    className={`w-full h-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
                      slice.isMarginal
                        ? 'bg-[#C4F82A]'
                        : isInspected
                          ? 'bg-[#1D2124]'
                          : 'bg-[#0B0D0E]'
                    }`}
                  />
                </div>
              </div>

              <div className="text-center leading-tight">
                <p
                  className={`text-xs font-mono font-semibold tabular-nums transition-colors duration-150 ${
                    slice.isMarginal
                      ? 'text-[#0B0D0E] underline decoration-[#C4F82A] decoration-2 underline-offset-4'
                      : isInspected
                        ? 'text-[#0B0D0E]'
                        : 'text-[#54585A]'
                  }`}
                >
                  {slice.rateLabel}
                </p>
                <p className="text-[10px] font-mono tabular-nums mt-0.5 text-[#7A7F82]">
                  {slice.max ? `≤${Math.round(slice.max / 1000)}k` : `${Math.round(slice.min / 1000)}k+`}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Inline Precision Bracket Readout Bar (updates live on hover/focus) */}
      {inspectedSlice && (() => {
        const inspectedIdx = summary.slices.findIndex((s) => s.rateLabel === inspectedSlice.rateLabel);
        const nextSlice = inspectedIdx >= 0 ? summary.slices[inspectedIdx + 1] : undefined;
        const hasTaxableIncome = summary.taxableIncome > 0;
        const headroomToNext =
          hasTaxableIncome && inspectedSlice.isMarginal && inspectedSlice.max !== null
            ? Math.max(0, Math.round(inspectedSlice.max - summary.taxableIncome))
            : null;
        return (
          <div className="border-t border-[#ECECE6] pt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#4D5154]">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-block w-2 h-2 rounded-[1px] ${
                  hasTaxableIncome && inspectedSlice.isMarginal
                    ? 'bg-[#C4F82A] border border-[#0B0D0E]'
                    : 'bg-[#0B0D0E]'
                }`}
                aria-hidden="true"
              />
              <span className="font-semibold text-[#0B0D0E]">
                {inspectedSlice.rateLabel} Tier ({inspectedRange})
              </span>
              {hasTaxableIncome && inspectedSlice.isMarginal && (
                <span className="text-[#3F5900] font-semibold">· Active Marginal</span>
              )}
              {!hasTaxableIncome && (
                <span className="text-[#54585A]">· $0 taxable income</span>
              )}
              {headroomToNext !== null && nextSlice && (
                <span className="text-[#54585A]">
                  · {formatCurrencyWhole(headroomToNext)} to {nextSlice.rateLabel}
                </span>
              )}
            </div>
            <div className="flex items-center gap-4 tabular-nums">
              <span>
                In bracket:{' '}
                <strong className="text-[#0B0D0E]">
                  {formatCurrencyWhole(inspectedSlice.taxableInBracket)}
                </strong>
              </span>
              <span>
                Tax:{' '}
                <strong className="text-[#0B0D0E]">
                  {formatCurrencyWhole(inspectedSlice.taxInBracket)}
                </strong>
              </span>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
