import { scenarioFragment } from '../lib/privateLink';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  IslandManifestShell,
  navigateMpa,
  syncModeQueryInPlace,
} from '../components/IslandManifestShell';
import { PaycheckWorkbench, type WorkbenchExternalPreset } from '../components/PaycheckWorkbench';
import { SlidingSwitch } from '../components/SlidingSwitch';
import { calculateAnnualTaxLiability } from '../lib/calc/engines';
import {
  createDefaultPaycheckInput,
  formatCurrency,
  formatCurrencyWhole,
  formatPercent,
} from '../lib/calc/helpers';
import { decodeWorkbenchQuery } from '../lib/calc/permalink';
import { RuleUnavailablePanel, useRuleManifestScope } from '../lib/maintenance/manifestGuard';
import { getLocalOptionById, getLocalOptionsForState } from '../lib/tax/locals';
import { getStateRules } from '../lib/tax/states';
import type { FilingStatus, StateCode, SupportedTaxYear } from '../lib/tax/types';

export interface StateCalculatorIslandProps {
  stateCode: StateCode;
  benchmarkHeading: string;
  benchmarkCaption: string;
  benchmarkHeading2026?: string;
  benchmarkCaption2026?: string;
  referenceSalaries: number[];
  referenceHourlyRates: number[];
  leadWithEditorialFirst: boolean;
  editorial?: React.ReactNode;
}

interface InnerProps extends StateCalculatorIslandProps {
  clientSearch: string;
  syncNonce: number;
}

function StateCalculatorInner({
  stateCode,
  benchmarkHeading,
  benchmarkCaption,
  benchmarkHeading2026,
  benchmarkCaption2026,
  referenceSalaries,
  referenceHourlyRates,
  leadWithEditorialFirst,
  editorial,
  clientSearch,
  syncNonce,
}: InnerProps) {
  const [taxYear, setTaxYear] = useState<SupportedTaxYear>(2027);
  const [tableStatus, setTableStatus] = useState<FilingStatus>('single');
  const [workbenchPreset, setWorkbenchPreset] = useState<WorkbenchExternalPreset | undefined>(
    undefined
  );
  const state = getStateRules(stateCode, taxYear);
  const localOptions = getLocalOptionsForState(stateCode);
  const [selectedLocalId, setSelectedLocalId] = useState<string>(state.defaultLocalId);

  const prevSyncNonceRef = useRef<number>(syncNonce);
  useEffect(() => {
    if (syncNonce === prevSyncNonceRef.current) return;
    prevSyncNonceRef.current = syncNonce;
    const decoded = decodeWorkbenchQuery(clientSearch, stateCode);
    const nextYear: SupportedTaxYear = decoded.patch.taxYear === 2026 ? 2026 : 2027;
    const st = getStateRules(stateCode, nextYear);
    setTaxYear(nextYear);
    setSelectedLocalId(decoded.patch.localId ?? st.defaultLocalId);
  }, [syncNonce, clientSearch, stateCode]);

  const handleLoadReferenceSalary = (salary: number) => {
    setWorkbenchPreset({
      payMode: 'salary',
      salary,
      filingStatus: tableStatus,
      nonce: Date.now(),
    });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleLoadReferenceHourly = (hourlyRate: number) => {
    setWorkbenchPreset({
      payMode: 'hourly',
      hourlyRate,
      filingStatus: tableStatus,
      nonce: Date.now(),
    });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activeLocal = getLocalOptionById(selectedLocalId, stateCode);
  const isPureZeroTax = state.taxType === 'none' && state.mandatoryPrograms.length === 0;
  const benchmarkPayDate = taxYear === 2027 ? '2027-02-15' : '2026-07-15';
  const benchmarkScopeAccess = useRuleManifestScope({
    jurisdiction: stateCode,
    localId: selectedLocalId,
    taxYear,
    payDate: benchmarkPayDate,
  });

  const referenceRows = useMemo(() => {
    return referenceSalaries.map((salary) => {
      const res = calculateAnnualTaxLiability(
        createDefaultPaycheckInput({
          taxYear,
          payDate: benchmarkPayDate,
          stateCode,
          localId: selectedLocalId,
          filingStatus: tableStatus,
          payFrequency: 'biweekly',
          annualSalary: salary,
          section125Annual: 0,
          retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
        })
      );
      return {
        salary,
        biweeklyNet: res.netPayPeriod,
        annualNet: res.netPayAnnual,
        federalTax: res.federalIncomeTaxAnnual,
        ficaTax: res.socialSecurityAnnual + res.medicareAnnual + res.additionalMedicareAnnual,
        stateLocalAndMandatory:
          res.stateIncomeTaxAnnual + res.localTaxAnnual + res.mandatoryProgramsAnnual,
        effectiveRate: res.effectiveTaxRate,
      };
    });
  }, [referenceSalaries, taxYear, stateCode, selectedLocalId, tableStatus]);

  const hourlyReferenceRows = useMemo(() => {
    return referenceHourlyRates.map((rate) => {
      const baseRes = calculateAnnualTaxLiability(
        createDefaultPaycheckInput({
          taxYear,
          payDate: benchmarkPayDate,
          stateCode,
          localId: selectedLocalId,
          filingStatus: tableStatus,
          payFrequency: 'biweekly',
          payMode: 'hourly',
          hourlyRate: rate,
          hoursPerWeek: 40,
          overtimeHoursPerWeek: 0,
          overtimeMultiplier: 1.5,
          section125Annual: 0,
          retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
        })
      );
      const otRes = calculateAnnualTaxLiability(
        createDefaultPaycheckInput({
          taxYear,
          payDate: benchmarkPayDate,
          stateCode,
          localId: selectedLocalId,
          filingStatus: tableStatus,
          payFrequency: 'biweekly',
          payMode: 'hourly',
          hourlyRate: rate,
          hoursPerWeek: 40,
          overtimeHoursPerWeek: 5,
          overtimeMultiplier: 1.5,
          section125Annual: 0,
          retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
        })
      );
      return {
        rate,
        annualGross: baseRes.grossAnnual,
        biweeklyNet40: baseRes.netPayPeriod,
        biweeklyNet45Ot: otRes.netPayPeriod,
        annualNet40: baseRes.netPayAnnual,
        effectiveRate: baseRes.effectiveTaxRate,
      };
    });
  }, [referenceHourlyRates, taxYear, stateCode, selectedLocalId, tableStatus]);

  const minSalaryK = Math.round(referenceSalaries[0] / 1000);
  const maxSalaryK = Math.round(referenceSalaries[referenceSalaries.length - 1] / 1000);
  const minHourly = referenceHourlyRates[0];
  const maxHourly = referenceHourlyRates[referenceHourlyRates.length - 1];
  const isPending2027 = taxYear === 2027 && state.status !== 'verified';
  const activeBenchmarkHeading = isPending2027
    ? `${state.name} 2027 Gross Pay Benchmarks (Net Pay Pending)`
    : taxYear === 2026 && benchmarkHeading2026
      ? benchmarkHeading2026
      : benchmarkHeading;
  const activeBenchmarkCaption = isPending2027
    ? `2027 ${state.name} withholding tables are pending official release. Switch to 2026 archive above for verified ${state.name} take-home pay tables.`
    : taxYear === 2026 && benchmarkCaption2026
      ? benchmarkCaption2026
      : benchmarkCaption;

  const wageBenchmarksSection = (
    <section
      aria-labelledby="salary-ref-heading"
      className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden"
    >
      <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#54585A]">
        <span>
          {taxYear} {state.name.toLowerCase()} wage benchmarks · ${minSalaryK}k–${maxSalaryK}k &amp; ${minHourly}–${maxHourly}/hr
        </span>
        <span>STD DEDUCTION · 0 PRE-TAX DEFERRALS</span>
      </div>
      <div className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#ECECE6]">
          <div>
            <h2 id="salary-ref-heading" className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
              {activeBenchmarkHeading}
            </h2>
            <p className="text-sm text-[#4D5154] mt-1">
              {activeBenchmarkCaption}
              {localOptions.length > 1 ? ` Active jurisdiction: ${activeLocal.label}.` : ''}
            </p>
          </div>
          <SlidingSwitch<'single' | 'mfj'>
            ariaLabel="Reference Table Filing Status"
            controlRole="group"
            tone="obsidian"
            className="self-start min-w-[216px]"
            value={tableStatus === 'mfj' ? 'mfj' : 'single'}
            onChange={setTableStatus}
            options={[
              { value: 'single', label: 'Single' },
              { value: 'mfj', label: 'Married (MFJ)' },
            ]}
          />
        </div>

        {benchmarkScopeAccess.blocked && !benchmarkScopeAccess.loading ? (
          <>
          <p className="text-sm">Gross pay examples: {referenceSalaries.map(n => formatCurrencyWhole(n)).join(' · ')} per year or {referenceHourlyRates.map(n => `$${n}/hr`).join(' · ')}.</p>
          <RuleUnavailablePanel
            access={benchmarkScopeAccess}
            scopeLabel={`${state.code} ${taxYear} Wage Benchmarks`}
            onSwitchTo2026={taxYear === 2027 ? () => setTaxYear(2026) : undefined}
          />
          </>
        ) : (
          <>
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#54585A]">
                  {taxYear} {state.name} Annual Salary Schedule (${minSalaryK}K – ${maxSalaryK}K)
                </h3>
                <span className="sm:hidden font-mono text-[10px] text-[#6B7073]">
                  Swipe table →
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[580px] text-sm border-collapse">
                  <thead>
                    <tr className="border-b-2 border-[#0B0D0E] font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
                      <th className="py-2.5 pl-0 pr-3 text-left font-medium whitespace-nowrap">Annual Gross</th>
                      <th className="py-2.5 px-2.5 sm:px-3 text-right font-medium whitespace-nowrap">Biweekly Net</th>
                      <th className="py-2.5 px-2.5 sm:px-3 text-right font-medium whitespace-nowrap">Annual Net</th>
                      {isPureZeroTax ? (
                        <>
                          <th className="py-2.5 px-2.5 sm:px-3 text-right font-medium whitespace-nowrap">Federal Tax</th>
                          <th className="py-2.5 px-2.5 sm:px-3 text-right font-medium whitespace-nowrap">FICA (SS + Med)</th>
                        </>
                      ) : (
                        <>
                          <th className="py-2.5 px-2.5 sm:px-3 text-right font-medium whitespace-nowrap">Federal + FICA</th>
                          <th className="py-2.5 px-2.5 sm:px-3 text-right font-medium whitespace-nowrap">
                            {state.mandatoryPrograms.length > 0 && state.taxType === 'none'
                              ? `${state.code} Leave / Ins.`
                              : localOptions.length > 1
                                ? `${state.code} State & Local`
                                : `${state.code} State Tax`}
                          </th>
                        </>
                      )}
                      <th className="py-2.5 pl-3 pr-0 text-right font-medium whitespace-nowrap">Effective Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECECE6]">
                    {referenceRows.map((row) => (
                      <tr key={row.salary} className="group hover:bg-[#F7F7F3] transition-colors h-[46px]">
                        <td className="py-3 pl-0 pr-3 font-mono font-semibold text-[#0B0D0E] tabular-nums whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleLoadReferenceSalary(row.salary)}
                            aria-label={`Load ${formatCurrencyWhole(row.salary)} ${tableStatus === 'mfj' ? 'Married Filing Jointly' : 'Single'} into workbench`}
                            className="inline-flex items-center gap-1.5 text-left whitespace-nowrap hover:underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D0E] rounded-[2px]"
                          >
                            <span>{formatCurrencyWhole(row.salary)}</span>
                            <span className="font-mono text-[10px] font-normal text-[#6B7073] opacity-70 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity whitespace-nowrap">
                              Load ↑
                            </span>
                          </button>
                        </td>
                        {benchmarkScopeAccess.loading ? (
                          <>
                            <td className="py-3 px-2.5 sm:px-3 text-right font-mono text-xs text-[#6B7073] whitespace-nowrap">Verifying…</td>
                            <td className="py-3 px-2.5 sm:px-3 text-right font-mono text-xs text-[#6B7073] whitespace-nowrap">—</td>
                            <td className="py-3 px-2.5 sm:px-3 text-right font-mono text-xs text-[#6B7073] whitespace-nowrap">—</td>
                            <td className="py-3 px-2.5 sm:px-3 text-right font-mono text-xs text-[#6B7073] whitespace-nowrap">—</td>
                            <td className="py-3 pl-3 pr-0 text-right font-mono text-xs text-[#6B7073] whitespace-nowrap">—</td>
                          </>
                        ) : (
                          <>
                            <td className="py-3 px-2.5 sm:px-3 text-right font-mono font-semibold text-[#0B0D0E] tabular-nums whitespace-nowrap">
                              <span className="px-1.5 py-0.5 rounded-[2px] bg-[#C4F82A]/35">
                                {formatCurrency(row.biweeklyNet)}
                              </span>
                            </td>
                            <td className="py-3 px-2.5 sm:px-3 text-right font-mono text-[#0B0D0E] tabular-nums whitespace-nowrap">
                              {formatCurrency(row.annualNet)}
                            </td>
                            {isPureZeroTax ? (
                              <>
                                <td className="py-3 px-2.5 sm:px-3 text-right font-mono text-[#4D5154] tabular-nums whitespace-nowrap">
                                  {formatCurrency(row.federalTax)}
                                </td>
                                <td className="py-3 px-2.5 sm:px-3 text-right font-mono text-[#4D5154] tabular-nums whitespace-nowrap">
                                  {formatCurrency(row.ficaTax)}
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="py-3 px-2.5 sm:px-3 text-right font-mono text-[#4D5154] tabular-nums whitespace-nowrap">
                                  {formatCurrency(row.federalTax + row.ficaTax)}
                                </td>
                                <td className="py-3 px-2.5 sm:px-3 text-right font-mono text-[#4D5154] tabular-nums whitespace-nowrap">
                                  {formatCurrency(row.stateLocalAndMandatory)}
                                </td>
                              </>
                            )}
                            <td className="py-3 pl-3 pr-0 text-right font-mono text-[#0B0D0E] tabular-nums whitespace-nowrap">
                              {formatPercent(row.effectiveRate)}
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-5 border-t border-[#ECECE6] space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#54585A]">
                  {taxYear} {state.name} Hourly &amp; Overtime Schedule (${minHourly}/hr – ${maxHourly}/hr · 40h vs. +5h OT)
                </h3>
                <span className="font-mono text-[10px] text-[#6B7073]">
                  <span className="sm:hidden">Swipe table → · </span>Click any rate to load Hourly mode ↑
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[580px] text-sm border-collapse" data-testid="state-hourly-ref-table">
                  <thead>
                    <tr className="border-b-2 border-[#0B0D0E] font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
                      <th className="py-2.5 pl-0 pr-3 text-left font-medium whitespace-nowrap">Hourly Rate</th>
                      <th className="py-2.5 px-2.5 sm:px-3 text-right font-medium whitespace-nowrap">40h Annual Gross</th>
                      <th className="py-2.5 px-2.5 sm:px-3 text-right font-medium whitespace-nowrap">Biweekly Net (40h)</th>
                      <th className="py-2.5 px-2.5 sm:px-3 text-right font-medium whitespace-nowrap">Biweekly (40h + 5h OT)</th>
                      <th className="py-2.5 px-2.5 sm:px-3 text-right font-medium whitespace-nowrap">Annual Net (40h)</th>
                      <th className="py-2.5 pl-3 pr-0 text-right font-medium whitespace-nowrap">Effective Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECECE6]">
                    {hourlyReferenceRows.map((row) => (
                      <tr key={row.rate} className="group hover:bg-[#F7F7F3] transition-colors h-[46px]">
                        <td className="py-3 pl-0 pr-3 font-mono font-semibold text-[#0B0D0E] tabular-nums whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleLoadReferenceHourly(row.rate)}
                            aria-label={`Load $${row.rate} per hour ${tableStatus === 'mfj' ? 'Married Filing Jointly' : 'Single'} into workbench`}
                            className="inline-flex items-center gap-1.5 text-left whitespace-nowrap hover:underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D0E] rounded-[2px]"
                          >
                            <span>${row.rate}/hr</span>
                            <span className="font-mono text-[10px] font-normal text-[#6B7073] opacity-70 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity whitespace-nowrap">
                              Load ↑
                            </span>
                          </button>
                        </td>
                        <td className="py-3 px-2.5 sm:px-3 text-right font-mono text-[#4D5154] tabular-nums whitespace-nowrap">
                          {formatCurrencyWhole(row.annualGross)}
                        </td>
                        {benchmarkScopeAccess.loading ? (
                          <>
                            <td className="py-3 px-2.5 sm:px-3 text-right font-mono text-xs text-[#6B7073] whitespace-nowrap">Verifying…</td>
                            <td className="py-3 px-2.5 sm:px-3 text-right font-mono text-xs text-[#6B7073] whitespace-nowrap">—</td>
                            <td className="py-3 px-2.5 sm:px-3 text-right font-mono text-xs text-[#6B7073] whitespace-nowrap">—</td>
                            <td className="py-3 pl-3 pr-0 text-right font-mono text-xs text-[#6B7073] whitespace-nowrap">—</td>
                          </>
                        ) : (
                          <>
                            <td className="py-3 px-2.5 sm:px-3 text-right font-mono font-semibold text-[#0B0D0E] tabular-nums whitespace-nowrap">
                              <span className="px-1.5 py-0.5 rounded-[2px] bg-[#C4F82A]/35">
                                {formatCurrency(row.biweeklyNet40)}
                              </span>
                            </td>
                            <td className="py-3 px-2.5 sm:px-3 text-right font-mono font-semibold text-[#0B0D0E] tabular-nums whitespace-nowrap">
                              {formatCurrency(row.biweeklyNet45Ot)}
                            </td>
                            <td className="py-3 px-2.5 sm:px-3 text-right font-mono text-[#0B0D0E] tabular-nums whitespace-nowrap">
                              {formatCurrency(row.annualNet40)}
                            </td>
                            <td className="py-3 pl-3 pr-0 text-right font-mono text-[#0B0D0E] tabular-nums whitespace-nowrap">
                              {formatPercent(row.effectiveRate)}
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );

  return (
    <div className="space-y-10">
      {localOptions.length > 1 && (
        <section
          aria-label={`${state.name} Local Tax Jurisdictions`}
          className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden"
        >
          <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#54585A]">
            <span>{state.name.toLowerCase()} local jurisdiction selector</span>
            <span className="text-[#0B0D0E] font-medium">ACTIVE: {activeLocal.shortLabel}</span>
          </div>
          <div className="p-5 space-y-3">
            <p className="text-xs text-[#4D5154]">{activeLocal.note}</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Local jurisdiction quick switch">
              {localOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={selectedLocalId === opt.id}
                  onClick={() => setSelectedLocalId(opt.id)}
                  className={`warp-btn-press px-3.5 py-2 font-mono text-xs font-medium rounded-[3px] border whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedLocalId === opt.id
                      ? 'bg-[#0B0D0E] text-[#C4F82A] border-[#0B0D0E]'
                      : 'bg-[#F7F7F3] text-[#2B3033] border-[#D4D4CC] hover:border-[#0B0D0E] hover:text-[#0B0D0E]'
                  }`}
                >
                  {opt.shortLabel}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      <PaycheckWorkbench
        initialStateCode={stateCode}
        initialLocalId={selectedLocalId}
        initialMode="stub"
        urlSearch={clientSearch}
        modeSyncNonce={syncNonce}
        externalLocalId={selectedLocalId}
        externalPreset={workbenchPreset}
        externalTaxYear={taxYear}
        onModeChange={syncModeQueryInPlace}
        onLocalChange={(id) => setSelectedLocalId(id)}
        onStateChange={(nextCode, nextSearch) => {
          const nextState = getStateRules(nextCode, taxYear);
          const query = nextSearch
            ? nextSearch.startsWith('?')
              ? nextSearch
              : `?${nextSearch}`
            : '';
          navigateMpa(`/paycheck-calculator/${nextState.slug}/${scenarioFragment(query)}`);
        }}
        onTaxYearChange={(yr) => setTaxYear(yr)}
      />

      {leadWithEditorialFirst ? (
        <>
          {editorial}
          {wageBenchmarksSection}
        </>
      ) : (
        <>
          {wageBenchmarksSection}
          {editorial}
        </>
      )}
    </div>
  );
}

export function StateCalculatorIsland(props: StateCalculatorIslandProps) {
  return (
    <IslandManifestShell jurisdiction={props.stateCode}>
      {({ clientSearch, syncNonce }) => (
        <StateCalculatorInner
          {...props}
          clientSearch={clientSearch}
          syncNonce={syncNonce}
        />
      )}
    </IslandManifestShell>
  );
}
