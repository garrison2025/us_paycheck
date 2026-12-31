import { Calendar, Download } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { formatCurrency } from '../lib/calc/helpers';
import {
  canFilterScheduleMilestones,
  selectVisibleSchedulePeriods,
  type AnnualPaySchedule,
} from '../lib/calc/schedule';

interface AnnualScheduleTableProps {
  schedule: AnnualPaySchedule;
  stateCode: string;
  frequencyLabel: string;
  hideExportButton?: boolean;
}

export function AnnualScheduleTable({
  schedule,
  stateCode,
  frequencyLabel,
  hideExportButton = false,
}: AnnualScheduleTableProps) {
  const [onlyMilestones, setOnlyMilestones] = useState(false);

  const canFilterMilestones = canFilterScheduleMilestones(schedule);

  useEffect(() => {
    if (!canFilterMilestones && onlyMilestones) {
      setOnlyMilestones(false);
    }
  }, [canFilterMilestones, onlyMilestones]);

  const visiblePeriods = selectVisibleSchedulePeriods(schedule, onlyMilestones);

  const netChangeAcrossYear = schedule.lastCheckNet - schedule.firstCheckNet;

  const handleExportScheduleCsv = () => {
    const rows: string[][] = [
      [
        'Check #',
        'Gross ($)',
        'Pre-Tax ($)',
        'Federal ($)',
        'Social Security ($)',
        'Medicare + Addl ($)',
        'State/Local/Insurance ($)',
        'Post-Tax ($)',
        'Net Pay ($)',
        'YTD Net ($)',
        'Milestones',
      ],
    ];

    for (const p of schedule.periods) {
      rows.push([
        String(p.periodNumber),
        p.gross.toFixed(2),
        (p.preTaxBenefits + p.preTaxRetirement).toFixed(2),
        p.federalTax.toFixed(2),
        p.socialSecurity.toFixed(2),
        (p.medicare + p.additionalMedicare).toFixed(2),
        (p.stateTax + p.localTax + p.mandatoryPrograms).toFixed(2),
        p.postTax.toFixed(2),
        p.netPay.toFixed(2),
        p.ytdNet.toFixed(2),
        p.milestones.join(' | '),
      ]);
    }

    rows.push([
      'TOTAL',
      schedule.totals.gross.toFixed(2),
      (schedule.totals.preTaxBenefits + schedule.totals.preTaxRetirement).toFixed(2),
      schedule.totals.federalTax.toFixed(2),
      schedule.totals.socialSecurity.toFixed(2),
      (schedule.totals.medicare + schedule.totals.additionalMedicare).toFixed(2),
      (
        schedule.totals.stateTax +
        schedule.totals.localTax +
        schedule.totals.mandatoryPrograms
      ).toFixed(2),
      schedule.totals.postTax.toFixed(2),
      schedule.totals.netPay.toFixed(2),
      schedule.totals.netPay.toFixed(2),
      '',
    ]);

    const csv = rows
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `paycheck-schedule-${schedule.taxYear}-${stateCode.toLowerCase()}-${schedule.periodsPerYear}checks.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const totalPreTaxAnnual = schedule.totals.preTaxBenefits + schedule.totals.preTaxRetirement;
  const showPreTaxCol = totalPreTaxAnnual > 0;
  const showPostTaxCol = schedule.totals.postTax > 0;
  const fmtOutflow = (v: number) => (v > 0 ? `-${formatCurrency(v)}` : '$0.00');

  const compact = showPreTaxCol || showPostTaxCol;
  const cellPad = compact ? 'px-1' : 'px-2';

  return (
    <div className="p-4 sm:p-5 space-y-4">
      {/* Compact Schedule Telemetry Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-xs tabular-nums">
        <div className="bg-[#F7F7F3] border border-[#E5E5DF] rounded-[3px] px-3 py-2.5">
          <p className="text-[10px] uppercase tracking-wider text-[#54585A]">Check #1 Net</p>
          <p className="mt-1 text-sm font-bold text-[#0B0D0E]">
            {formatCurrency(schedule.firstCheckNet)}
          </p>
        </div>
        <div className="bg-[#F7F7F3] border border-[#E5E5DF] rounded-[3px] px-3 py-2.5">
          <p className="text-[10px] uppercase tracking-wider text-[#54585A]">
            Check #{schedule.periodsPerYear} Net
          </p>
          <p className="mt-1 text-sm font-bold text-[#0B0D0E]">
            {formatCurrency(schedule.lastCheckNet)}
          </p>
        </div>
        <div className="bg-[#F7F7F3] border border-[#E5E5DF] rounded-[3px] px-3 py-2.5">
          <p className="text-[10px] uppercase tracking-wider text-[#54585A]">Mid-Year Shift</p>
          <p
            className={`mt-1 text-sm font-bold ${
              netChangeAcrossYear > 0.5
                ? 'text-[#3F5900]'
                : netChangeAcrossYear < -0.5
                  ? 'text-[#991B1B]'
                  : 'text-[#0B0D0E]'
            }`}
          >
            {Math.abs(netChangeAcrossYear) < 0.01
              ? '$0.00 (Flat)'
              : `${formatCurrency(netChangeAcrossYear, true)}/chk`}
          </p>
        </div>
        <div className="bg-[#0B0D0E] text-white rounded-[3px] px-3 py-2.5">
          <p className="text-[10px] uppercase tracking-wider text-[#9BA1A6]">
            {schedule.periodsPerYear}-Check Total
          </p>
          <p className="mt-1 text-sm font-bold text-[#C4F82A]">
            {formatCurrency(schedule.totals.netPay)}
          </p>
        </div>
      </div>

      {/* Mid-Year Cap & Threshold Inflection Milestones */}
      {schedule.milestones.length > 0 ? (
        <div className="bg-[#FCFCFA] border border-[#0B0D0E] rounded-[3px] p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-[11px] font-semibold text-[#0B0D0E] flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>MID-YEAR PAYCHECK INFLECTION MILESTONES ({schedule.milestones.length})</span>
            </p>
          </div>
          <ul className="space-y-1.5 text-xs text-[#35393C]">
            {schedule.milestones.map((m, idx) => (
              <li key={`${m.kind}-${m.periodNumber}-${idx}`} className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#0B0D0E] shrink-0">
                  {m.label}
                </span>
                <span className="text-[#4D5154]">— {m.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-xs text-[#54585A] font-mono bg-[#F7F7F3] border border-[#E5E5DF] rounded-[3px] px-3.5 py-2.5">
          All {schedule.periodsPerYear} {frequencyLabel.toLowerCase()} paychecks remain identical across {schedule.taxYear} (no FICA or state insurance cap crossed).
        </p>
      )}

      {/* Filter & Export Strip */}
      {canFilterMilestones || !hideExportButton ? (
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="flex items-center gap-2">
            {canFilterMilestones && (
              <label className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#4D5154] cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyMilestones}
                  onChange={(e) => setOnlyMilestones(e.target.checked)}
                  className="w-3.5 h-3.5 accent-[#0B0D0E]"
                />
                <span>Show milestone checks only</span>
              </label>
            )}
          </div>
          {!hideExportButton && (
            <button
              type="button"
              onClick={handleExportScheduleCsv}
              aria-label="Export full-year paycheck schedule as CSV"
              className="warp-btn-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-white hover:border-[#0B0D0E] font-mono text-[11px] font-medium text-[#0B0D0E] cursor-pointer"
            >
              <Download className="w-3 h-3 text-[#54585A]" />
              <span>Export {schedule.periodsPerYear}-Check CSV</span>
            </button>
          )}
        </div>
      ) : null}

      {/* Scrollable Paycheck Calendar Table (expands cleanly in Print / PDF) */}
      <div
        data-testid="annual-schedule-scroll"
        className="max-h-[420px] overflow-auto print:max-h-none print:overflow-visible border border-[#E5E5DF] rounded-[3px]"
      >
        <table
          className={`w-full border-collapse font-mono tabular-nums ${
            compact ? 'text-[10.5px] tracking-tight' : 'text-xs'
          }`}
        >
          <thead className="sticky top-0 print:static bg-[#F7F7F3] z-10 border-b border-[#0B0D0E]">
            <tr className="text-left text-[10px] text-[#54585A]">
              <th className="py-2 pl-2 pr-1 font-medium">#</th>
              <th className={`py-2 ${cellPad} font-medium text-right`}>Gross</th>
              {showPreTaxCol && <th className={`py-2 ${cellPad} font-medium text-right`}>Pre-Tax</th>}
              <th className={`py-2 ${cellPad} font-medium text-right`}>Fed</th>
              <th className={`py-2 ${cellPad} font-medium text-right`}>SS</th>
              <th className={`py-2 ${cellPad} font-medium text-right`}>Med</th>
              <th className={`py-2 ${cellPad} font-medium text-right`}>State</th>
              {showPostTaxCol && <th className={`py-2 ${cellPad} font-medium text-right`}>Post-Tax</th>}
              <th className={`py-2 ${cellPad} font-medium text-right`}>Net</th>
              <th className="py-2 pl-1 pr-2 font-medium text-right">YTD</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECECE6]">
            {visiblePeriods.map((p) => {
              const hasEvent = p.milestones.length > 0;
              const periodPreTax = p.preTaxBenefits + p.preTaxRetirement;
              const periodStateTotal = p.stateTax + p.localTax + p.mandatoryPrograms;
              return (
                <tr
                  key={p.periodNumber}
                  className={hasEvent ? 'bg-[#C4F82A]/15 font-medium' : 'warp-row-hover'}
                >
                  <td className="py-2 pl-2 pr-1 text-[#0B0D0E] whitespace-nowrap">
                    <span>#{p.periodNumber}</span>
                    {hasEvent && (
                      <span
                        title={p.milestones.join(' · ')}
                        className="ml-1 inline-block px-1 py-0.5 bg-[#0B0D0E] text-[#C4F82A] text-[9px] rounded-[2px] uppercase"
                      >
                        {p.milestones.every((m) => m.toLowerCase().includes('rate')) ? 'Rate' : 'Cap'}
                      </span>
                    )}
                  </td>
                  <td className={`py-2 ${cellPad} text-right text-[#25282A] whitespace-nowrap`}>
                    {formatCurrency(p.gross)}
                  </td>
                  {showPreTaxCol && (
                    <td className={`py-2 ${cellPad} text-right text-[#4D5154] whitespace-nowrap`}>
                      {fmtOutflow(periodPreTax)}
                    </td>
                  )}
                  <td className={`py-2 ${cellPad} text-right text-[#4D5154] whitespace-nowrap`}>
                    {fmtOutflow(p.federalTax)}
                  </td>
                  <td className={`py-2 ${cellPad} text-right text-[#4D5154] whitespace-nowrap`}>
                    {fmtOutflow(p.socialSecurity)}
                  </td>
                  <td className={`py-2 ${cellPad} text-right text-[#4D5154] whitespace-nowrap`}>
                    {fmtOutflow(p.medicare + p.additionalMedicare)}
                  </td>
                  <td className={`py-2 ${cellPad} text-right text-[#4D5154] whitespace-nowrap`}>
                    {fmtOutflow(periodStateTotal)}
                  </td>
                  {showPostTaxCol && (
                    <td className={`py-2 ${cellPad} text-right text-[#4D5154] whitespace-nowrap`}>
                      {fmtOutflow(p.postTax)}
                    </td>
                  )}
                  <td className={`py-2 ${cellPad} text-right font-semibold text-[#0B0D0E] whitespace-nowrap`}>
                    {formatCurrency(p.netPay)}
                  </td>
                  <td className="py-2 pl-1 pr-2 text-right text-[#54585A] whitespace-nowrap">
                    {formatCurrency(p.ytdNet)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="sticky bottom-0 print:static bg-[#0B0D0E] text-white font-semibold">
            <tr>
              <td className="py-2.5 pl-2 pr-1">TOT</td>
              <td className={`py-2.5 ${cellPad} text-right whitespace-nowrap`}>
                {formatCurrency(schedule.totals.gross)}
              </td>
              {showPreTaxCol && (
                <td className={`py-2.5 ${cellPad} text-right whitespace-nowrap`}>
                  {fmtOutflow(totalPreTaxAnnual)}
                </td>
              )}
              <td className={`py-2.5 ${cellPad} text-right whitespace-nowrap`}>
                {fmtOutflow(schedule.totals.federalTax)}
              </td>
              <td className={`py-2.5 ${cellPad} text-right whitespace-nowrap`}>
                {fmtOutflow(schedule.totals.socialSecurity)}
              </td>
              <td className={`py-2.5 ${cellPad} text-right whitespace-nowrap`}>
                {fmtOutflow(schedule.totals.medicare + schedule.totals.additionalMedicare)}
              </td>
              <td className={`py-2.5 ${cellPad} text-right whitespace-nowrap`}>
                {fmtOutflow(
                  schedule.totals.stateTax +
                    schedule.totals.localTax +
                    schedule.totals.mandatoryPrograms
                )}
              </td>
              {showPostTaxCol && (
                <td className={`py-2.5 ${cellPad} text-right whitespace-nowrap`}>
                  {fmtOutflow(schedule.totals.postTax)}
                </td>
              )}
              <td className={`py-2.5 ${cellPad} text-right text-[#C4F82A] whitespace-nowrap`}>
                {formatCurrency(schedule.totals.netPay)}
              </td>
              <td className="py-2.5 pl-1 pr-2 text-right text-[#9BA1A6]">100%</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
