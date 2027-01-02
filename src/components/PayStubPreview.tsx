import React from 'react';
import {
  formatCrossStateJurisdictionBadge,
  formatCurrency,
  formatPercent,
  round2,
} from '../lib/calc/helpers';
import type { PaycheckEngineResult, PaycheckInput } from '../lib/tax/types';

interface PayStubPreviewProps {
  input: PaycheckInput;
  result: PaycheckEngineResult;
  stateName: string;
  stateCode: string;
  frequencyLabel: string;
  filingLabel: string;
}

export function PayStubPreview({
  input,
  result,
  stateName,
  stateCode,
  frequencyLabel,
  filingLabel,
}: PayStubPreviewProps) {
  const periods = Math.max(1, result.periodsPerYear);
  const gross = Math.max(result.grossAnnual, 1);
  const hasGross = result.grossAnnual > 0;
  const takeHomePct = hasGross
    ? Math.max(0, Math.min(100, (result.netPayAnnual / gross) * 100))
    : 0;

  // Split regular vs overtime earnings when in hourly mode with OT
  const isHourly = input.payMode === 'hourly';
  const otHours = isHourly ? Math.max(0, input.overtimeHoursPerWeek ?? 0) : 0;
  const otMult = input.overtimeMultiplier ?? 1.5;
  const regAnnual = isHourly
    ? round2(Math.max(0, input.hourlyRate) * Math.max(0, input.hoursPerWeek) * 52)
    : result.grossAnnual;
  const otAnnual = isHourly && otHours > 0 ? round2(Math.max(0, result.grossAnnual - regAnnual)) : 0;
  const regPeriod = isHourly && otHours > 0 ? round2(regAnnual / periods) : result.grossPeriod;
  const otPeriod = isHourly && otHours > 0 ? round2(result.grossPeriod - regPeriod) : 0;

  const totalPreTaxPeriod = round2(
    result.preTaxSection125Period +
      result.preTaxHsaPeriod +
      result.preTax401kPeriod +
      result.preTax457bPeriod
  );
  const totalPreTaxAnnual = round2(
    result.preTaxSection125Annual +
      result.preTaxHsaAnnual +
      result.preTax401kAnnual +
      result.preTax457bAnnual
  );

  const mandatoryPeriodTotal = round2(
    result.mandatoryPrograms.reduce((acc, p) => acc + p.periodAmount, 0)
  );
  const mandatoryAnnualTotal = round2(
    result.mandatoryPrograms.reduce((acc, p) => acc + p.annualAmount, 0)
  );

  const totalTaxesPeriod = round2(
    result.federalIncomeTaxPeriod +
      result.socialSecurityPeriod +
      result.medicarePeriod +
      result.additionalMedicarePeriod +
      result.stateIncomeTaxPeriod +
      result.localTaxPeriod +
      mandatoryPeriodTotal
  );
  const totalTaxesAnnual = round2(
    result.federalIncomeTaxAnnual +
      result.socialSecurityAnnual +
      result.medicareAnnual +
      result.additionalMedicareAnnual +
      result.stateIncomeTaxAnnual +
      result.localTaxAnnual +
      mandatoryAnnualTotal
  );

  const fmtOutflow = (v: number) => (v > 0 ? `-${formatCurrency(v)}` : '$0.00');

  return (
    <div
      data-testid="pay-stub-preview"
      className="p-5 sm:p-6 bg-white space-y-5 print:break-inside-avoid"
    >
      {/* Earnings Statement Masthead */}
      <div className="border border-[#0B0D0E] rounded-[3px] overflow-hidden">
        <div className="bg-[#0B0D0E] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#C4F82A]">
              US PAYCHECK STUDIO · SPECIMEN EARNINGS STATEMENT
            </p>
            <h3 className="font-blueprint text-lg font-bold tracking-tight text-white mt-0.5">
              {result.crossStateSummary
                ? `Employee Pay Stub — Work ${result.crossStateSummary.workStateCode} / Home ${result.crossStateSummary.residenceStateCode}`
                : `Employee Pay Stub — ${stateName} (${stateCode})`}
            </h3>
          </div>
          <div className="text-right font-mono text-[11px] text-[#C5C9CC] tabular-nums">
            <p>PAY DATE: <span className="text-white font-semibold">{input.payDate}</span></p>
            <p>TAX YEAR: <span className="text-white font-semibold">{input.taxYear}</span></p>
          </div>
        </div>

        {/* Statement Metadata Strip */}
        <dl className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E5DF] bg-[#F7F7F3] text-xs font-mono">
          <div className="px-3.5 py-2.5">
            <dt className="text-[10px] uppercase text-[#6B7073]">Pay Frequency</dt>
            <dd className="font-semibold text-[#0B0D0E] mt-0.5">{frequencyLabel}</dd>
          </div>
          <div className="px-3.5 py-2.5">
            <dt className="text-[10px] uppercase text-[#6B7073]">Filing Status</dt>
            <dd className="font-semibold text-[#0B0D0E] mt-0.5 truncate">{filingLabel}</dd>
          </div>
          <div className="px-3.5 py-2.5">
            <dt className="text-[10px] uppercase text-[#6B7073]">Tax Jurisdiction</dt>
            <dd className="font-semibold text-[#0B0D0E] mt-0.5 truncate" data-testid="pay-stub-jurisdiction">
              {result.crossStateSummary
                ? formatCrossStateJurisdictionBadge(result.crossStateSummary)
                : result.localTaxAnnual > 0
                  ? `${stateCode} · ${result.localLabelApplied}`
                  : `${stateName} (${stateCode})`}
            </dd>
          </div>
          <div className="px-3.5 py-2.5">
            <dt className="text-[10px] uppercase text-[#6B7073]">Calculation Engine</dt>
            <dd className="font-semibold text-[#0B0D0E] mt-0.5">
              {result.engine === 'withholding' ? 'IRS Pub 15-T' : 'Annual Liability'}
            </dd>
          </div>
        </dl>
      </div>

      {/* Two-Column Statement Body: Earnings & Deductions | Taxes & Mandatory Insurance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* LEFT COLUMN: Earnings + Pre-Tax / Post-Tax Deductions */}
        <div className="space-y-4">
          <div className="border border-[#D4D4CC] rounded-[3px] overflow-x-auto">
            <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-3 sm:px-3.5 py-2 font-mono text-[10px] uppercase tracking-wider font-semibold text-[#0B0D0E]">
              Earnings
            </div>
            <table className="w-full text-[11px] sm:text-xs border-collapse font-mono tabular-nums">
              <thead>
                <tr className="border-b border-[#E5E5DF] text-[10px] uppercase text-[#6B7073]">
                  <th className="py-2 px-2.5 sm:px-3.5 text-left font-medium">Description</th>
                  <th className="py-2 px-2 sm:px-2.5 text-right font-medium whitespace-nowrap">Current</th>
                  <th className="py-2 px-2.5 sm:px-3.5 text-right font-medium whitespace-nowrap">Annual</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE6]">
                <tr>
                  <td className="py-2 px-2.5 sm:px-3.5 font-sans text-[#0B0D0E]">
                    {isHourly
                      ? `Regular (${input.hoursPerWeek}h/wk @ $${input.hourlyRate.toFixed(2)})`
                      : 'Regular Salary'}
                  </td>
                  <td className="py-2 px-2 sm:px-2.5 text-right text-[#0B0D0E] whitespace-nowrap">{formatCurrency(regPeriod)}</td>
                  <td className="py-2 px-2.5 sm:px-3.5 text-right text-[#4D5154] whitespace-nowrap">{formatCurrency(regAnnual)}</td>
                </tr>
                {otAnnual > 0 && (
                  <tr>
                    <td className="py-2 px-2.5 sm:px-3.5 font-sans text-[#0B0D0E]">
                      Overtime ({otHours}h/wk @ {otMult}×)
                    </td>
                    <td className="py-2 px-2 sm:px-2.5 text-right text-[#0B0D0E] whitespace-nowrap">{formatCurrency(otPeriod)}</td>
                    <td className="py-2 px-2.5 sm:px-3.5 text-right text-[#4D5154] whitespace-nowrap">{formatCurrency(otAnnual)}</td>
                  </tr>
                )}
                <tr className="bg-[#F7F7F3] font-semibold text-[#0B0D0E]">
                  <td className="py-2 px-2.5 sm:px-3.5 font-sans">Gross Pay</td>
                  <td className="py-2 px-2 sm:px-2.5 text-right whitespace-nowrap">{formatCurrency(result.grossPeriod)}</td>
                  <td className="py-2 px-2.5 sm:px-3.5 text-right whitespace-nowrap">{formatCurrency(result.grossAnnual)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="border border-[#D4D4CC] rounded-[3px] overflow-x-auto">
            <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-3 sm:px-3.5 py-2 font-mono text-[10px] uppercase tracking-wider font-semibold text-[#0B0D0E]">
              Pre-Tax &amp; Post-Tax Deductions
            </div>
            <table className="w-full text-[11px] sm:text-xs border-collapse font-mono tabular-nums">
              <thead>
                <tr className="border-b border-[#E5E5DF] text-[10px] uppercase text-[#6B7073]">
                  <th className="py-2 px-2.5 sm:px-3.5 text-left font-medium">Benefit / Plan</th>
                  <th className="py-2 px-2 sm:px-2.5 text-right font-medium whitespace-nowrap">Current</th>
                  <th className="py-2 px-2.5 sm:px-3.5 text-right font-medium whitespace-nowrap">Annual</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE6]">
                {result.preTaxSection125Annual > 0 && (
                  <tr>
                    <td className="py-2 px-2.5 sm:px-3.5 font-sans text-[#35393C]">Section 125 (Health/FSA)</td>
                    <td className="py-2 px-2 sm:px-2.5 text-right whitespace-nowrap">-{formatCurrency(result.preTaxSection125Period)}</td>
                    <td className="py-2 px-2.5 sm:px-3.5 text-right text-[#4D5154] whitespace-nowrap">-{formatCurrency(result.preTaxSection125Annual)}</td>
                  </tr>
                )}
                {result.preTaxHsaAnnual > 0 && (
                  <tr>
                    <td className="py-2 px-2.5 sm:px-3.5 font-sans text-[#35393C]">
                      HSA (Pre-Tax Payroll)
                    </td>
                    <td className="py-2 px-2 sm:px-2.5 text-right whitespace-nowrap">-{formatCurrency(result.preTaxHsaPeriod)}</td>
                    <td className="py-2 px-2.5 sm:px-3.5 text-right text-[#4D5154] whitespace-nowrap">-{formatCurrency(result.preTaxHsaAnnual)}</td>
                  </tr>
                )}
                {result.preTax401kAnnual > 0 && (
                  <tr>
                    <td className="py-2 px-2.5 sm:px-3.5 font-sans text-[#35393C]">401(k) / 403(b) Pre-Tax</td>
                    <td className="py-2 px-2 sm:px-2.5 text-right whitespace-nowrap">-{formatCurrency(result.preTax401kPeriod)}</td>
                    <td className="py-2 px-2.5 sm:px-3.5 text-right text-[#4D5154] whitespace-nowrap">-{formatCurrency(result.preTax401kAnnual)}</td>
                  </tr>
                )}
                {result.preTax457bAnnual > 0 && (
                  <tr>
                    <td className="py-2 px-2.5 sm:px-3.5 font-sans text-[#35393C]">457(b) Deferred Comp</td>
                    <td className="py-2 px-2 sm:px-2.5 text-right whitespace-nowrap">-{formatCurrency(result.preTax457bPeriod)}</td>
                    <td className="py-2 px-2.5 sm:px-3.5 text-right text-[#4D5154] whitespace-nowrap">-{formatCurrency(result.preTax457bAnnual)}</td>
                  </tr>
                )}
                {(result.mandatoryRothCatchupAnnual ?? 0) > 0 && (
                  <tr>
                    <td className="py-2 px-2.5 sm:px-3.5 font-sans text-[#35393C]">
                      Mandatory Roth Catch-Up (SECURE 2.0)
                    </td>
                    <td className="py-2 px-2 sm:px-2.5 text-right whitespace-nowrap">
                      -{formatCurrency(result.mandatoryRothCatchupPeriod ?? 0)}
                    </td>
                    <td className="py-2 px-2.5 sm:px-3.5 text-right text-[#4D5154] whitespace-nowrap">
                      -{formatCurrency(result.mandatoryRothCatchupAnnual ?? 0)}
                    </td>
                  </tr>
                )}
                {round2(Math.max(0, result.postTaxAnnual - (result.mandatoryRothCatchupAnnual ?? 0))) > 0 && (
                  <tr>
                    <td className="py-2 px-2.5 sm:px-3.5 font-sans text-[#35393C]">Post-Tax Deductions</td>
                    <td className="py-2 px-2 sm:px-2.5 text-right whitespace-nowrap">
                      -{formatCurrency(round2(Math.max(0, result.postTaxPeriod - (result.mandatoryRothCatchupPeriod ?? 0))))}
                    </td>
                    <td className="py-2 px-2.5 sm:px-3.5 text-right text-[#4D5154] whitespace-nowrap">
                      -{formatCurrency(round2(Math.max(0, result.postTaxAnnual - (result.mandatoryRothCatchupAnnual ?? 0))))}
                    </td>
                  </tr>
                )}
                {totalPreTaxAnnual === 0 && result.postTaxAnnual === 0 && (
                  <tr>
                    <td colSpan={3} className="py-3 px-2.5 sm:px-3.5 font-sans text-[#6B7073] text-center">
                      No voluntary benefit or retirement deferrals entered.
                    </td>
                  </tr>
                )}
                <tr className="bg-[#F7F7F3] font-semibold text-[#0B0D0E]">
                  <td className="py-2 px-2.5 sm:px-3.5 font-sans">Total Deductions</td>
                  <td className="py-2 px-2 sm:px-2.5 text-right whitespace-nowrap">
                    {fmtOutflow(round2(totalPreTaxPeriod + result.postTaxPeriod))}
                  </td>
                  <td className="py-2 px-2.5 sm:px-3.5 text-right whitespace-nowrap">
                    {fmtOutflow(round2(totalPreTaxAnnual + result.postTaxAnnual))}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* RIGHT COLUMN: Statutory Taxes & Mandatory State Programs */}
        <div className="border border-[#D4D4CC] rounded-[3px] overflow-x-auto flex flex-col">
          <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-3 sm:px-3.5 py-2 font-mono text-[10px] uppercase tracking-wider font-semibold text-[#0B0D0E]">
            Statutory Taxes &amp; Mandatory Insurance
          </div>
          <table className="w-full flex-1 text-[11px] sm:text-xs border-collapse font-mono tabular-nums">
            <thead>
              <tr className="border-b border-[#E5E5DF] text-[10px] uppercase text-[#6B7073]">
                <th className="py-2 px-2.5 sm:px-3.5 text-left font-medium">Tax / Program</th>
                <th className="py-2 px-2 sm:px-2.5 text-right font-medium whitespace-nowrap">Current</th>
                <th className="py-2 px-2.5 sm:px-3.5 text-right font-medium whitespace-nowrap">Annual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECECE6]">
              <tr>
                <td className="py-2 px-2.5 sm:px-3.5 font-sans text-[#35393C]">Federal Income Tax</td>
                <td className="py-2 px-2 sm:px-2.5 text-right whitespace-nowrap">{fmtOutflow(result.federalIncomeTaxPeriod)}</td>
                <td className="py-2 px-2.5 sm:px-3.5 text-right text-[#4D5154] whitespace-nowrap">{fmtOutflow(result.federalIncomeTaxAnnual)}</td>
              </tr>
              <tr>
                <td className="py-2 px-2.5 sm:px-3.5 font-sans text-[#35393C]">Social Security (6.2%)</td>
                <td className="py-2 px-2 sm:px-2.5 text-right whitespace-nowrap">{fmtOutflow(result.socialSecurityPeriod)}</td>
                <td className="py-2 px-2.5 sm:px-3.5 text-right text-[#4D5154] whitespace-nowrap">{fmtOutflow(result.socialSecurityAnnual)}</td>
              </tr>
              <tr>
                <td className="py-2 px-2.5 sm:px-3.5 font-sans text-[#35393C]">Medicare (1.45%)</td>
                <td className="py-2 px-2 sm:px-2.5 text-right whitespace-nowrap">{fmtOutflow(result.medicarePeriod)}</td>
                <td className="py-2 px-2.5 sm:px-3.5 text-right text-[#4D5154] whitespace-nowrap">{fmtOutflow(result.medicareAnnual)}</td>
              </tr>
              {(result.additionalMedicareAnnual > 0 || result.additionalMedicarePeriod > 0) && (
                <tr>
                  <td className="py-2 px-2.5 sm:px-3.5 font-sans text-[#35393C]">Additional Medicare (+0.9%)</td>
                  <td className="py-2 px-2 sm:px-2.5 text-right whitespace-nowrap">{fmtOutflow(result.additionalMedicarePeriod)}</td>
                  <td className="py-2 px-2.5 sm:px-3.5 text-right text-[#4D5154] whitespace-nowrap">{fmtOutflow(result.additionalMedicareAnnual)}</td>
                </tr>
              )}
              <tr>
                <td className="py-2 px-2.5 sm:px-3.5 font-sans text-[#35393C]">
                  {result.crossStateSummary ? (
                    <div>
                      <span>
                        {result.crossStateSummary.mode === 'reciprocity'
                          ? `${stateCode} Residence State Tax (${result.crossStateSummary.workStateCode} Exempt)`
                          : result.crossStateSummary.mode === 'no_state_income_tax'
                            ? `State Income Tax (${result.crossStateSummary.workStateCode} & ${stateCode} — No Tax)`
                            : result.crossStateSummary.mode === 'single_taxing_state'
                              ? result.crossStateSummary.workStateHasNoIncomeTax
                                ? `${stateCode} Residence State Tax (${result.crossStateSummary.workStateCode} No Tax)`
                                : `${result.crossStateSummary.workStateCode} Non-Res State Tax (${stateCode} No Tax)`
                              : `Combined State Tax (${result.crossStateSummary.workStateCode} Work + ${stateCode} Credit)`}
                      </span>
                      <span className="block font-mono text-[10px] text-[#6B7073]">
                        {result.crossStateSummary.mode === 'reciprocity'
                          ? `${result.crossStateSummary.reciprocityForm ?? 'Reciprocity'} · Situs ${result.crossStateSummary.mandatoryProgramsSitus}`
                          : result.crossStateSummary.mode === 'no_state_income_tax'
                            ? `No personal income tax · Situs ${result.crossStateSummary.mandatoryProgramsSitus}`
                            : result.crossStateSummary.mode === 'single_taxing_state'
                              ? result.crossStateSummary.workStateHasNoIncomeTax
                                ? `${result.crossStateSummary.workStateCode} $0.00 (No Tax) · ${stateCode} ${formatCurrency(result.crossStateSummary.residenceStateNetTaxAnnual)}`
                                : `${result.crossStateSummary.workStateCode} ${formatCurrency(result.crossStateSummary.workStateIncomeTaxAnnual)} · ${stateCode} $0.00 (No Tax)`
                              : `${result.crossStateSummary.workStateCode} ${formatCurrency(result.crossStateSummary.workStateIncomeTaxAnnual)} + ${stateCode} ${formatCurrency(result.crossStateSummary.residenceStateNetTaxAnnual)} (Credit -${formatCurrency(result.crossStateSummary.residentTaxCreditAnnual)})`}
                      </span>
                    </div>
                  ) : (
                    `${stateCode} State Income Tax`
                  )}
                </td>
                <td className="py-2 px-2 sm:px-2.5 text-right whitespace-nowrap">{fmtOutflow(result.stateIncomeTaxPeriod)}</td>
                <td className="py-2 px-2.5 sm:px-3.5 text-right text-[#4D5154] whitespace-nowrap">{fmtOutflow(result.stateIncomeTaxAnnual)}</td>
              </tr>
              {(result.localTaxAnnual > 0 || result.localTaxPeriod > 0) && (
                <tr>
                  <td className="py-2 px-2.5 sm:px-3.5 font-sans text-[#35393C]">
                    Local ({result.localLabelApplied})
                  </td>
                  <td className="py-2 px-2 sm:px-2.5 text-right whitespace-nowrap">{fmtOutflow(result.localTaxPeriod)}</td>
                  <td className="py-2 px-2.5 sm:px-3.5 text-right text-[#4D5154] whitespace-nowrap">{fmtOutflow(result.localTaxAnnual)}</td>
                </tr>
              )}
              {result.mandatoryPrograms.map((prog) => (
                <tr key={prog.id}>
                  <td className="py-2 px-2.5 sm:px-3.5 font-sans text-[#35393C]">
                    {prog.name}
                    {result.crossStateSummary && (
                      <span className="ml-1 font-mono text-[10px] text-[#6B7073]">
                        ({result.crossStateSummary.mandatoryProgramsSitus} situs)
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-2 sm:px-2.5 text-right whitespace-nowrap">{fmtOutflow(prog.periodAmount)}</td>
                  <td className="py-2 px-2.5 sm:px-3.5 text-right text-[#4D5154] whitespace-nowrap">{fmtOutflow(prog.annualAmount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-[#F7F7F3] border-t border-[#D4D4CC] font-semibold text-[#0B0D0E]">
                <td className="py-2.5 px-2.5 sm:px-3.5 font-sans">Total Taxes &amp; Insurance</td>
                <td className="py-2.5 px-2 sm:px-2.5 text-right whitespace-nowrap">{fmtOutflow(totalTaxesPeriod)}</td>
                <td className="py-2.5 px-2.5 sm:px-3.5 text-right text-[#4D5154] whitespace-nowrap">{fmtOutflow(totalTaxesAnnual)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Direct Deposit / Net Pay Statement Footer */}
      <div className="bg-[#0B0D0E] text-white rounded-[3px] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9BA1A6]">
            NET PAY THIS PERIOD (ESTIMATED DIRECT DEPOSIT)
          </p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#C4F82A] tabular-nums mt-0.5">
            {formatCurrency(result.netPayPeriod)}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 sm:gap-6 font-mono text-xs tabular-nums">
          <div>
            <p className="text-[10px] uppercase text-[#9BA1A6]">Annual Net</p>
            <p className="font-semibold text-white mt-0.5">{formatCurrency(result.netPayAnnual)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-[#9BA1A6]">Take-Home</p>
            <p className="font-semibold text-white mt-0.5">{takeHomePct.toFixed(1)}%</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-[#9BA1A6]">Eff. Tax</p>
            <p className="font-semibold text-white mt-0.5">{formatPercent(result.effectiveTaxRate)}</p>
          </div>
        </div>
      </div>

      <p className="font-mono text-[10px] text-[#6B7073] leading-relaxed">
        Specimen pay stub generated locally in your browser using verified {input.taxYear} IRS &amp; {stateName} payroll formulas. Use the Print button above to save as PDF or compare line-by-line against your employer statement.
      </p>
    </div>
  );
}
