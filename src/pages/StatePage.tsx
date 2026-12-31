import { ArrowRight, ExternalLink } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AdSlot } from '../components/AdSlot';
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
import { getStateConformity } from '../lib/tax/conformity';
import { getLocalOptionById, getLocalOptionsForState } from '../lib/tax/locals';
import { getReciprocityPartnersForState } from '../lib/tax/reciprocity';
import { getStateDossier } from '../lib/tax/stateDossiers';
import { getStateFaqItems } from '../lib/tax/stateFaq';
import { getStateRules } from '../lib/tax/states';
import type { FilingStatus, StateCode, SupportedTaxYear } from '../lib/tax/types';

interface StatePageProps {
  stateCode: StateCode;
  initialMode?: 'stub' | 'verify' | 'reverse';
  urlSearch?: string;
  navSyncNonce?: number;
  onModeSync?: (mode: 'stub' | 'verify' | 'reverse', nextSearch?: string) => void;
  onNavigate: (path: string) => void;
}

export function StatePage({
  stateCode,
  initialMode,
  urlSearch,
  navSyncNonce,
  onModeSync,
  onNavigate,
}: StatePageProps) {
  const effectiveSearch =
    urlSearch !== undefined ? urlSearch : typeof window !== 'undefined' ? window.location.search : '';

  const initialUrlState = useMemo(() => {
    return decodeWorkbenchQuery(effectiveSearch, stateCode);
  }, [stateCode]);

  const [taxYear, setTaxYear] = useState<SupportedTaxYear>(
    initialUrlState.patch.taxYear === 2027 ? 2027 : 2026
  );
  const [tableStatus, setTableStatus] = useState<FilingStatus>('single');
  const [workbenchPreset, setWorkbenchPreset] = useState<WorkbenchExternalPreset | undefined>(
    undefined
  );
  const state = getStateRules(stateCode, taxYear);
  const defaultRouteLocalId = state.defaultLocalId;
  const dossier = useMemo(() => getStateDossier(stateCode, taxYear), [stateCode, taxYear]);
  const localOptions = getLocalOptionsForState(stateCode);
  const [selectedLocalId, setSelectedLocalId] = useState<string>(
    initialUrlState.patch.localId ?? defaultRouteLocalId
  );

  const prevRouteScopeRef = useRef<string>(stateCode);
  useEffect(() => {
    if (prevRouteScopeRef.current === stateCode) return;
    prevRouteScopeRef.current = stateCode;
    const st = getStateRules(stateCode, taxYear);
    setSelectedLocalId(st.defaultLocalId);
  }, [stateCode, taxYear]);

  const prevNavNonceRef = useRef<number | undefined>(navSyncNonce);
  useEffect(() => {
    if (navSyncNonce === prevNavNonceRef.current) return;
    prevNavNonceRef.current = navSyncNonce;
    const decoded = decodeWorkbenchQuery(effectiveSearch, stateCode);
    const nextYear: SupportedTaxYear = decoded.patch.taxYear === 2027 ? 2027 : 2026;
    const st = getStateRules(stateCode, nextYear);
    setTaxYear(nextYear);
    setSelectedLocalId(decoded.patch.localId ?? st.defaultLocalId);
  }, [navSyncNonce, effectiveSearch, stateCode]);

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
  const conformity = getStateConformity(stateCode);
  const isPureZeroTax = state.taxType === 'none' && state.mandatoryPrograms.length === 0;
  const benchmarkScopeAccess = useRuleManifestScope({
    jurisdiction: stateCode,
    localId: selectedLocalId,
    taxYear,
    payDate: `${taxYear}-07-15`,
  });

  const referenceRows = useMemo(() => {
    return dossier.referenceSalaries.map((salary) => {
      const res = calculateAnnualTaxLiability(
        createDefaultPaycheckInput({
          taxYear,
          payDate: `${taxYear}-07-15`,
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
  }, [dossier.referenceSalaries, taxYear, stateCode, selectedLocalId, tableStatus]);

  const hourlyReferenceRows = useMemo(() => {
    return dossier.referenceHourlyRates.map((rate) => {
      const baseRes = calculateAnnualTaxLiability(
        createDefaultPaycheckInput({
          taxYear,
          payDate: `${taxYear}-07-15`,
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
          payDate: `${taxYear}-07-15`,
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
  }, [dossier.referenceHourlyRates, taxYear, stateCode, selectedLocalId, tableStatus]);

  const stateFaqItems = useMemo(
    () => getStateFaqItems(stateCode, taxYear),
    [stateCode, taxYear]
  );

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  const neighborRules = state.neighborStates.map((code) => getStateRules(code, taxYear));
  const reciprocityInfo = useMemo(() => getReciprocityPartnersForState(stateCode), [stateCode]);
  const hasReciprocityInfo =
    reciprocityInfo.exemptsResidentsOf === 'ALL' ||
    reciprocityInfo.exemptsResidentsOf.length > 0 ||
    reciprocityInfo.residentsExemptWhenWorkingIn.length > 0;

  const minSalaryK = Math.round(dossier.referenceSalaries[0] / 1000);
  const maxSalaryK = Math.round(dossier.referenceSalaries[dossier.referenceSalaries.length - 1] / 1000);
  const minHourly = dossier.referenceHourlyRates[0];
  const maxHourly = dossier.referenceHourlyRates[dossier.referenceHourlyRates.length - 1];

  // Reusable editorial sections composed in archetype-specific order so different states
  // genuinely emphasize their real payroll mechanics rather than sharing one rigid template.

  const reciprocityCard = hasReciprocityInfo ? (
    <div
      data-testid="state-reciprocity-card"
      className="bg-white border border-[#0B0D0E] rounded-[4px] overflow-hidden"
    >
      <div className="bg-[#0B0D0E] text-[#FCFCFA] px-5 py-2.5 flex items-center justify-between font-mono text-[11px]">
        <span>interstate reciprocity &amp; commuter desk</span>
        <span className="text-[#C4F82A]">{state.code}</span>
      </div>
      <div className="p-5 space-y-3.5 text-sm">
        {(reciprocityInfo.exemptsResidentsOf === 'ALL' ||
          reciprocityInfo.exemptsResidentsOf.length > 0) && (
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
              Working in {state.name} ({reciprocityInfo.workForm})
            </p>
            <p className="text-xs text-[#4D5154] leading-relaxed">{reciprocityInfo.workNote}</p>
            {reciprocityInfo.exemptsResidentsOf !== 'ALL' && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {reciprocityInfo.exemptsResidentsOf.map((code) => {
                  const peer = getStateRules(code, taxYear);
                  return (
                    <a
                      key={code}
                      href={`/paycheck-calculator/${peer.slug}/`}
                      onClick={(e) => handleLink(e, `/paycheck-calculator/${peer.slug}/`)}
                      className="px-2 py-0.5 rounded-[2px] bg-[#F7F7F3] border border-[#D4D4CC] font-mono text-[11px] text-[#0B0D0E] hover:border-[#0B0D0E]"
                    >
                      {peer.name} ({code})
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {reciprocityInfo.residentsExemptWhenWorkingIn.length > 0 && (
          <div className="pt-3 border-t border-[#ECECE6] space-y-1.5">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
              {state.name} Residents Commuting Out
            </p>
            <div className="flex flex-wrap gap-1.5">
              {reciprocityInfo.residentsExemptWhenWorkingIn.map(({ workState, form }) => {
                const peer = getStateRules(workState, taxYear);
                return (
                  <a
                    key={workState}
                    href={`/paycheck-calculator/${peer.slug}/`}
                    onClick={(e) => handleLink(e, `/paycheck-calculator/${peer.slug}/`)}
                    className="px-2 py-0.5 rounded-[2px] bg-[#FCFCFA] border border-[#D4D4CC] font-mono text-[11px] text-[#0B0D0E] hover:border-[#0B0D0E]"
                  >
                    {workState} · {form}
                  </a>
                );
              })}
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-[#ECECE6]">
          <a
            href={`/compare/?a=${state.code}`}
            onClick={(e) => handleLink(e, `/compare/?a=${state.code}`)}
            className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#0B0D0E] hover:underline underline-offset-4"
          >
            Model {state.code} Cross-State Commuter Tax <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  ) : null;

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
                {dossier.benchmarkHeading}
              </h2>
              <p className="text-sm text-[#4D5154] mt-1">
                {dossier.benchmarkCaption}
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

          {benchmarkScopeAccess.blocked ? (
            <RuleUnavailablePanel
              access={benchmarkScopeAccess}
              scopeLabel={`${state.code} ${taxYear} Wage Benchmarks`}
            />
          ) : (
            <>
          <div className="space-y-2.5">
            <h3 className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#54585A]">
              {taxYear} {state.name} Annual Salary Schedule (${minSalaryK}K – ${maxSalaryK}K)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b-2 border-[#0B0D0E] font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
                    <th className="py-2.5 text-left font-medium">Annual Gross</th>
                    <th className="py-2.5 text-right font-medium">Biweekly Net</th>
                    <th className="py-2.5 text-right font-medium">Annual Net</th>
                    {isPureZeroTax ? (
                      <>
                        <th className="py-2.5 text-right font-medium">Federal Tax</th>
                        <th className="py-2.5 text-right font-medium">FICA (SS + Med)</th>
                      </>
                    ) : (
                      <>
                        <th className="py-2.5 text-right font-medium">Federal + FICA</th>
                        <th className="py-2.5 text-right font-medium">
                          {state.mandatoryPrograms.length > 0 && state.taxType === 'none'
                            ? `${state.code} Leave / Ins.`
                            : localOptions.length > 1
                              ? `${state.code} State & Local`
                              : `${state.code} State Tax`}
                        </th>
                      </>
                    )}
                    <th className="py-2.5 text-right font-medium">Effective Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECE6]">
                  {referenceRows.map((row) => (
                    <tr key={row.salary} className="group hover:bg-[#F7F7F3] transition-colors">
                      <td className="py-3 font-mono font-semibold text-[#0B0D0E] tabular-nums">
                        <button
                          type="button"
                          onClick={() => handleLoadReferenceSalary(row.salary)}
                          aria-label={`Load ${formatCurrencyWhole(row.salary)} ${tableStatus === 'mfj' ? 'Married Filing Jointly' : 'Single'} into workbench`}
                          className="inline-flex items-center gap-1.5 text-left hover:underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D0E] rounded-[2px]"
                        >
                          <span>{formatCurrencyWhole(row.salary)}</span>
                          <span className="font-mono text-[10px] font-normal text-[#6B7073] opacity-70 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
                            Load ↑
                          </span>
                        </button>
                      </td>
                      <td className="py-3 text-right font-mono font-semibold text-[#0B0D0E] tabular-nums">
                        <span className="px-1.5 py-0.5 rounded-[2px] bg-[#C4F82A]/35">
                          {formatCurrency(row.biweeklyNet)}
                        </span>
                      </td>
                      <td className="py-3 text-right font-mono text-[#0B0D0E] tabular-nums">
                        {formatCurrency(row.annualNet)}
                      </td>
                      {isPureZeroTax ? (
                        <>
                          <td className="py-3 text-right font-mono text-[#4D5154] tabular-nums">
                            {formatCurrency(row.federalTax)}
                          </td>
                          <td className="py-3 text-right font-mono text-[#4D5154] tabular-nums">
                            {formatCurrency(row.ficaTax)}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="py-3 text-right font-mono text-[#4D5154] tabular-nums">
                            {formatCurrency(row.federalTax + row.ficaTax)}
                          </td>
                          <td className="py-3 text-right font-mono text-[#4D5154] tabular-nums">
                            {formatCurrency(row.stateLocalAndMandatory)}
                          </td>
                        </>
                      )}
                      <td className="py-3 text-right font-mono text-[#0B0D0E] tabular-nums">
                        {formatPercent(row.effectiveRate)}
                      </td>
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
                Click any rate to load Hourly mode ↑
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse" data-testid="state-hourly-ref-table">
                <thead>
                  <tr className="border-b-2 border-[#0B0D0E] font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
                    <th className="py-2.5 text-left font-medium">Hourly Rate</th>
                    <th className="py-2.5 text-right font-medium">40h Annual Gross</th>
                    <th className="py-2.5 text-right font-medium">Biweekly Net (40h)</th>
                    <th className="py-2.5 text-right font-medium">Biweekly (40h + 5h OT)</th>
                    <th className="py-2.5 text-right font-medium">Annual Net (40h)</th>
                    <th className="py-2.5 text-right font-medium">Effective Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECE6]">
                  {hourlyReferenceRows.map((row) => (
                    <tr key={row.rate} className="group hover:bg-[#F7F7F3] transition-colors">
                      <td className="py-3 font-mono font-semibold text-[#0B0D0E] tabular-nums">
                        <button
                          type="button"
                          onClick={() => handleLoadReferenceHourly(row.rate)}
                          aria-label={`Load $${row.rate} per hour ${tableStatus === 'mfj' ? 'Married Filing Jointly' : 'Single'} into workbench`}
                          className="inline-flex items-center gap-1.5 text-left hover:underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D0E] rounded-[2px]"
                        >
                          <span>${row.rate}/hr</span>
                          <span className="font-mono text-[10px] font-normal text-[#6B7073] opacity-70 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
                            Load ↑
                          </span>
                        </button>
                      </td>
                      <td className="py-3 text-right font-mono text-[#4D5154] tabular-nums">
                        {formatCurrencyWhole(row.annualGross)}
                      </td>
                      <td className="py-3 text-right font-mono font-semibold text-[#0B0D0E] tabular-nums">
                        <span className="px-1.5 py-0.5 rounded-[2px] bg-[#C4F82A]/35">
                          {formatCurrency(row.biweeklyNet40)}
                        </span>
                      </td>
                      <td className="py-3 text-right font-mono font-semibold text-[#0B0D0E] tabular-nums">
                        {formatCurrency(row.biweeklyNet45Ot)}
                      </td>
                      <td className="py-3 text-right font-mono text-[#0B0D0E] tabular-nums">
                        {formatCurrency(row.annualNet40)}
                      </td>
                      <td className="py-3 text-right font-mono text-[#0B0D0E] tabular-nums">
                        {formatPercent(row.effectiveRate)}
                      </td>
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

  // Build state-relevant statutory facts (never showing meaningless "$0 / $0" or "N/A" fields)
  const statutorySpecs: Array<{ label: string; value: string; mono?: boolean }> = [];
  if (state.taxType === 'none') {
    statutorySpecs.push({
      label: 'Personal Income Tax',
      value: '0.00% (No State Wage Tax)',
    });
  } else if (state.taxType === 'flat' && state.flatRate) {
    statutorySpecs.push({
      label: `${taxYear} Statutory Rate`,
      value: `Flat ${(state.flatRate * 100).toFixed(2)}%${state.surtax ? ` + ${(state.surtax.rate * 100).toFixed(0)}% Surtax` : ''}`,
    });
  } else if (state.brackets?.single) {
    const tiers = state.brackets.single;
    const low = (tiers[0].rate * 100).toFixed(2).replace(/\.00$/, '');
    const high = (tiers[tiers.length - 1].rate * 100).toFixed(2).replace(/\.00$/, '');
    statutorySpecs.push({
      label: `${taxYear} Rate Range`,
      value: `${low}% – ${high}% (${tiers.length} brackets)`,
    });
  }

  statutorySpecs.push({
    label: 'Withholding Certificate',
    value: dossier.withholdingForm,
  });

  if (state.standardDeduction.single > 0 || state.standardDeduction.mfj > 0) {
    statutorySpecs.push({
      label: 'Standard Deduction (Single / MFJ)',
      value: `${formatCurrencyWhole(state.standardDeduction.single)} / ${formatCurrencyWhole(state.standardDeduction.mfj)}`,
      mono: true,
    });
  } else if (state.personalExemption) {
    statutorySpecs.push({
      label: 'Personal Exemption (Single / MFJ)',
      value: `${formatCurrencyWhole(state.personalExemption.single)} / ${formatCurrencyWhole(state.personalExemption.mfj)}`,
      mono: true,
    });
  } else if (state.personalExemptionCredit) {
    statutorySpecs.push({
      label: 'Taxpayer Exemption Credit',
      value: `${formatCurrencyWhole(state.personalExemptionCredit.single)} Single / ${formatCurrencyWhole(state.personalExemptionCredit.mfj)} MFJ`,
      mono: true,
    });
  }

  if (state.taxType !== 'none') {
    statutorySpecs.push({
      label: 'OBBBA Overtime/Tips Conformity',
      value: conformity.overtimeDeductionConforms
        ? 'Conforms (Federal Taxable Income base)'
        : 'Federal Only (State Decoupled)',
    });
  } else {
    statutorySpecs.push({
      label: 'Constitutional / Statutory Authority',
      value: conformity.statutoryNote,
      mono: true,
    });
  }

  const editorialDossierSection = (
    <section
      aria-labelledby="state-summary-heading"
      data-testid="state-editorial-dossier"
      data-archetype={dossier.layoutArchetype}
      className="grid grid-cols-1 lg:grid-cols-12 gap-6"
    >
      {/* Main Independent State Research Essay + Checkpoints */}
      <div
        className={`${
          dossier.layoutArchetype === 'zero_tax_focus' ? 'lg:col-span-8' : 'lg:col-span-7'
        } bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden`}
      >
        <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#54585A]">
          <span>{dossier.editorialKicker}</span>
          <span>TAX YEAR {taxYear}</span>
        </div>
        <div className="p-5 sm:p-7 space-y-6">
          <div className="space-y-3">
            <h2
              id="state-summary-heading"
              className="font-blueprint text-2xl sm:text-[26px] font-bold tracking-[-0.02em] leading-snug text-[#0B0D0E]"
            >
              {dossier.editorialHeading}
            </h2>
            <p className="text-[15px] text-[#2B3033] leading-relaxed">{dossier.researchLead}</p>
            <p className="text-sm text-[#4D5154] leading-relaxed">{dossier.researchBody}</p>
          </div>

          {/* 3 State-Specific Pay Stub Audit Checkpoints */}
          <div className="pt-5 border-t border-[#ECECE6] space-y-3">
            <h3 className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#54585A]">
              {state.name} Pay Stub Audit Checkpoints
            </h3>
            <ol className="divide-y divide-[#ECECE6]">
              {dossier.checkpoints.map((cp, idx) => (
                <li key={cp.title} className="py-3 first:pt-1 last:pb-0 flex gap-3.5">
                  <span className="font-mono text-xs font-semibold text-[#54585A] tabular-nums pt-0.5 shrink-0">
                    0{idx + 1}
                  </span>
                  <div className="space-y-1">
                    <p className="font-semibold text-sm text-[#0B0D0E]">{cp.title}</p>
                    <p className="text-xs text-[#4D5154] leading-relaxed">{cp.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Tailored Statutory Parameter Grid */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-[#ECECE6] text-sm">
            {statutorySpecs.map((spec) => (
              <div key={spec.label}>
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[#6B7073]">
                  {spec.label}
                </dt>
                <dd
                  className={`${
                    spec.mono ? 'font-mono tabular-nums' : 'font-medium'
                  } text-[#0B0D0E] mt-0.5 text-sm`}
                >
                  {spec.value}
                </dd>
              </div>
            ))}
          </dl>

          {/* Supplemental Bonus & Official Source Footer */}
          <div className="pt-4 border-t border-[#ECECE6] space-y-2">
            <p className="text-xs text-[#4D5154] leading-relaxed">
              <strong className="font-mono text-[11px] uppercase text-[#0B0D0E] mr-1.5">
                Bonus / Supplemental Rule:
              </strong>
              {dossier.supplementalBonusNote}
            </p>
            {state.taxType !== 'none' && (
              <p className="text-xs text-[#54585A] leading-relaxed">
                {conformity.conformitySummary} ({conformity.statutoryNote})
              </p>
            )}
            <a
              href={state.source_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-mono text-xs font-medium text-[#0B0D0E] hover:underline underline-offset-4 pt-1"
            >
              Official Source: {state.source_label} <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Right Column — Dynamically Tailored to Each State's Archetype */}
      <div
        className={`${
          dossier.layoutArchetype === 'zero_tax_focus' ? 'lg:col-span-4' : 'lg:col-span-5'
        } space-y-5`}
      >
        {/* Archetype Spotlight Panel */}
        <div
          className={`rounded-[4px] p-5 sm:p-6 space-y-2.5 border ${
            dossier.layoutArchetype === 'zero_tax_focus' ||
            dossier.layoutArchetype === 'mandatory_leave_focus'
              ? 'bg-[#0B0D0E] text-white border-[#0B0D0E]'
              : 'bg-[#F7F7F3] text-[#0B0D0E] border-[#D4D4CC]'
          }`}
        >
          <p
            className={`font-mono text-[10px] uppercase tracking-[0.14em] ${
              dossier.layoutArchetype === 'zero_tax_focus' ||
              dossier.layoutArchetype === 'mandatory_leave_focus'
                ? 'text-[#C4F82A]'
                : 'text-[#54585A]'
            }`}
          >
            {dossier.layoutArchetype === 'zero_tax_focus'
              ? 'Zero-Tax Jurisdiction Note'
              : dossier.layoutArchetype === 'mandatory_leave_focus'
                ? 'Mandatory State Payroll Insurance'
                : dossier.layoutArchetype === 'metro_local_focus'
                  ? 'Local & Municipal Situs Focus'
                  : dossier.layoutArchetype === 'reciprocity_corridor'
                    ? 'Commuter Corridor Analysis'
                    : dossier.layoutArchetype === 'rate_reform_focus'
                      ? 'Statutory Rate Trajectory'
                      : 'Bracket Structure Note'}
          </p>
          <h3 className="font-blueprint text-lg font-bold leading-snug">{dossier.spotlightTitle}</h3>
          <p
            className={`text-sm leading-relaxed ${
              dossier.layoutArchetype === 'zero_tax_focus' ||
              dossier.layoutArchetype === 'mandatory_leave_focus'
                ? 'text-[#D0D4D7]'
                : 'text-[#4D5154]'
            }`}
          >
            {dossier.spotlightBody}
          </p>

          {/* Mandatory Program Schedule Table for SDI / PFML States */}
          {state.mandatoryPrograms.length > 0 && (() => {
            const isDarkPanel =
              dossier.layoutArchetype === 'zero_tax_focus' ||
              dossier.layoutArchetype === 'mandatory_leave_focus';
            return (
              <div
                className={`pt-3 mt-2 border-t space-y-2.5 ${
                  isDarkPanel ? 'border-white/15' : 'border-[#D4D4CC]'
                }`}
              >
                {state.mandatoryPrograms.map((prog) => (
                  <div key={prog.id} className="text-xs space-y-0.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`font-semibold ${
                          isDarkPanel ? 'text-white' : 'text-[#0B0D0E]'
                        }`}
                      >
                        {prog.name}
                      </span>
                      <span
                        className={`font-mono tabular-nums shrink-0 ${
                          isDarkPanel
                            ? 'text-[#C4F82A]'
                            : 'text-[#0B0D0E] bg-[#C4F82A]/50 px-1.5 py-0.5 rounded-[2px] font-semibold'
                        }`}
                      >
                        {(prog.employeeRate * 100).toFixed(prog.employeeRate < 0.005 ? 3 : 2)}%
                      </span>
                    </div>
                    <p
                      className={`leading-snug ${
                        isDarkPanel ? 'text-[#A8AEB2]' : 'text-[#4D5154]'
                      }`}
                    >
                      {prog.description}
                    </p>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>

        {/* Reciprocity Desk (elevated here for reciprocity & commuter states) */}
        {reciprocityCard}

        {/* Progressive Bracket Compact Table (for progressive states without reciprocity clutter) */}
        {state.taxType === 'progressive' &&
          state.brackets?.single &&
          state.brackets.single.length <= 7 &&
          !hasReciprocityInfo && (
            <div className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
              <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 font-mono text-[11px] text-[#54585A]">
                {taxYear} {state.code} single marginal brackets
              </div>
              <div className="p-4">
                <table className="w-full text-xs font-mono border-collapse">
                  <thead>
                    <tr className="border-b border-[#0B0D0E] text-[#54585A]">
                      <th className="py-1.5 text-left font-medium">Taxable Income (Single)</th>
                      <th className="py-1.5 text-right font-medium">Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECECE6]">
                    {state.brackets.single.map((b) => (
                      <tr key={b.min}>
                        <td className="py-1.5 text-[#2B3033] tabular-nums">
                          {formatCurrencyWhole(b.min)} –{' '}
                          {b.max === null ? 'and above' : formatCurrencyWhole(b.max)}
                        </td>
                        <td className="py-1.5 text-right font-semibold text-[#0B0D0E] tabular-nums">
                          {(b.rate * 100).toFixed(2)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        {/* Neighboring & Peer State Comparison */}
        <div className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
          <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 font-mono text-[11px] text-[#54585A]">
            regional &amp; relocation comparisons
          </div>
          <div className="p-5 space-y-3.5">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Compare {state.name} With Nearby States
            </h3>
            <ul className="divide-y divide-[#ECECE6]">
              {neighborRules.map((nbr) => {
                const anchorLabel =
                  nbr.code === 'NY'
                    ? 'NYC & NY Pay Stub Calculator'
                    : nbr.code === 'NJ'
                      ? 'NJ Paycheck & Pay Stub Calculator'
                      : nbr.code === 'GA'
                        ? 'Georgia Paycheck Estimator (GA)'
                        : nbr.code === 'IL'
                          ? 'Illinois Paycheck Estimator'
                          : nbr.code === 'PA'
                            ? 'PA Paycheck Calculator (Philadelphia)'
                            : nbr.code === 'NC'
                              ? 'NC Paycheck Calculator (3.99%)'
                              : `${nbr.name} Paycheck Calculator`;
                return (
                  <li key={nbr.code}>
                    <a
                      href={`/paycheck-calculator/${nbr.slug}/`}
                      onClick={(e) => handleLink(e, `/paycheck-calculator/${nbr.slug}/`)}
                      className="flex items-center justify-between py-2.5 text-sm text-[#0B0D0E] hover:underline underline-offset-4"
                    >
                      <span className="font-medium">{anchorLabel}</span>
                      <span className="font-mono text-xs text-[#54585A]">
                        {nbr.taxType === 'none'
                          ? '0%'
                          : nbr.taxType === 'flat' && nbr.flatRate
                            ? `${(nbr.flatRate * 100).toFixed(2)}%`
                            : 'Progressive'}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
            <div className="pt-2 border-t border-[#ECECE6] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <a
                href={`/compare/?a=${state.code}`}
                onClick={(e) => handleLink(e, `/compare/?a=${state.code}`)}
                className="inline-flex items-center gap-1.5 font-medium text-[#0B0D0E] hover:underline underline-offset-4"
              >
                Compare {state.code} Offer Side-by-Side <ArrowRight className="w-3.5 h-3.5" />
              </a>
              <a
                href="/methodology/"
                onClick={(e) => handleLink(e, '/methodology/')}
                className="text-[#54585A] hover:text-[#0B0D0E] hover:underline underline-offset-4"
              >
                {taxYear} IRS Tables →
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );

  // Vary the FAQ reading layout across archetypes so neighboring pages don't look like
  // identical 2x2 template boxes
  const faqSection = (
      <section
        aria-labelledby="state-qa-heading"
        data-testid="state-qa-section"
        className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden"
      >
        <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#54585A]">
          <span>{state.name.toLowerCase()} statutory Q&amp;A</span>
          <span>TAX YEAR {taxYear} · INDEPENDENTLY RESEARCHED</span>
        </div>
        <div className="p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="state-qa-heading" className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
              {dossier.faqHeading}
            </h2>
            <div className="flex flex-wrap gap-4 font-mono text-xs">
              <a
                href="/overtime-tax-calculator/"
                onClick={(e) => handleLink(e, '/overtime-tax-calculator/')}
                className="text-[#4D5154] hover:text-[#0B0D0E] hover:underline underline-offset-4"
              >
                Overtime Tax →
              </a>
              <a
                href="/tip-tax-calculator/"
                onClick={(e) => handleLink(e, '/tip-tax-calculator/')}
                className="text-[#4D5154] hover:text-[#0B0D0E] hover:underline underline-offset-4"
              >
                Tips Tax →
              </a>
              <a
                href="/bonus-tax-calculator/"
                onClick={(e) => handleLink(e, '/bonus-tax-calculator/')}
                className="text-[#4D5154] hover:text-[#0B0D0E] hover:underline underline-offset-4"
              >
                Bonus 22% vs. Aggregate →
              </a>
            </div>
          </div>

          {dossier.layoutArchetype === 'zero_tax_focus' ||
          dossier.layoutArchetype === 'reciprocity_corridor' ? (
            /* Editorial numbered reading list layout */
            <div className="divide-y divide-[#ECECE6]">
              {stateFaqItems.map((item, idx) => (
                <article
                  key={item.question}
                  className="py-4 first:pt-1 last:pb-0 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6"
                >
                  <div className="md:col-span-5 flex gap-3">
                    <span className="font-mono text-xs text-[#6B7073] pt-0.5 tabular-nums shrink-0">
                      Q{idx + 1}
                    </span>
                    <h3 className="font-blueprint text-base font-bold text-[#0B0D0E] leading-snug">
                      {item.question}
                    </h3>
                  </div>
                  <p className="md:col-span-7 text-sm text-[#4D5154] leading-relaxed pl-7 md:pl-0">
                    {item.answer}
                  </p>
                </article>
              ))}
            </div>
          ) : dossier.layoutArchetype === 'rate_reform_focus' ||
            dossier.layoutArchetype === 'progressive_bracket_focus' ? (
            /* Featured lead question + 3-column concise editorial notes */
            <div className="space-y-4">
              <article className="bg-[#FCFCFA] border border-[#D4D4CC] rounded-[3px] p-5 space-y-2">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#54585A]">
                  Key {state.code} Statutory Change
                </p>
                <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E] leading-snug">
                  {stateFaqItems[0].question}
                </h3>
                <p className="text-sm text-[#2B3033] leading-relaxed">{stateFaqItems[0].answer}</p>
              </article>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {stateFaqItems.slice(1).map((item) => (
                  <article
                    key={item.question}
                    className="border-t-2 border-[#0B0D0E] pt-3.5 space-y-2"
                  >
                    <h3 className="font-blueprint text-[15px] font-bold text-[#0B0D0E] leading-snug">
                      {item.question}
                    </h3>
                    <p className="text-sm text-[#4D5154] leading-relaxed">{item.answer}</p>
                  </article>
                ))}
              </div>
            </div>
          ) : (
            /* 2x2 Magazine Spread for Metro Local & Mandatory Leave States */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {stateFaqItems.map((item) => (
                <article
                  key={item.question}
                  className="bg-[#FCFCFA] border border-[#E5E5DF] rounded-[3px] p-4 sm:p-5 space-y-2"
                >
                  <h3 className="font-blueprint text-base font-bold text-[#0B0D0E] leading-snug">
                    {item.question}
                  </h3>
                  <p className="text-sm text-[#4D5154] leading-relaxed">{item.answer}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
  );

  // Lead with the Editorial Dossier BEFORE wage tables for Zero-Tax, Mandatory-Leave,
  // and Reciprocity-Corridor states; lead with interactive Wage Tables for Metro-Local,
  // Rate-Reform, and Progressive-Bracket states.
  const leadWithEditorialFirst =
    dossier.layoutArchetype === 'zero_tax_focus' ||
    dossier.layoutArchetype === 'mandatory_leave_focus' ||
    dossier.layoutArchetype === 'reciprocity_corridor';

  return (
    <div className="space-y-10">
      {/* Editorial Breadcrumb & State Header */}
      <div className="pb-6 border-b border-[#D4D4CC] space-y-3">
        <nav aria-label="Breadcrumb" className="font-mono text-[11px] text-[#54585A] flex flex-wrap items-center gap-2">
          <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-[#0B0D0E] hover:underline">
            HOME
          </a>
          <span aria-hidden="true">/</span>
          <span className="text-[#0B0D0E] font-medium uppercase">
            {state.code} · {state.name}
          </span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
          <div className="lg:col-span-8 space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#54585A]">
              {dossier.editorialKicker} · {taxYear}
            </p>
            <h1 className="font-blueprint text-3xl sm:text-[42px] font-bold tracking-[-0.03em] leading-[1.06] text-[#0B0D0E]">
              {state.primaryKeyword}
            </h1>
          </div>
          <div className="lg:col-span-4">
            <p className="text-[14px] text-[#4D5154] leading-relaxed">
              {dossier.heroLead}
            </p>
          </div>
        </div>
      </div>

      {/* Interactive City / County Quick-Switch Controls (Only for Local-Tax States) */}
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

      {/* Pre-Configured Interactive State Workbench */}
      <PaycheckWorkbench
        initialStateCode={stateCode}
        initialLocalId={selectedLocalId}
        initialMode={initialMode ?? 'stub'}
        urlSearch={effectiveSearch}
        modeSyncNonce={navSyncNonce}
        externalLocalId={selectedLocalId}
        externalPreset={workbenchPreset}
        onModeChange={onModeSync}
        onLocalChange={(id) => setSelectedLocalId(id)}
        onStateChange={(nextCode, nextSearch) => {
          const nextState = getStateRules(nextCode, taxYear);
          const query = nextSearch
            ? nextSearch.startsWith('?')
              ? nextSearch
              : `?${nextSearch}`
            : '';
          onNavigate(`/paycheck-calculator/${nextState.slug}/${query}`);
        }}
        onTaxYearChange={(yr) => setTaxYear(yr)}
      />

      {/* Adaptive Editorial Composition */}
      {leadWithEditorialFirst ? (
        <>
          {editorialDossierSection}
          {wageBenchmarksSection}
        </>
      ) : (
        <>
          {wageBenchmarksSection}
          {editorialDossierSection}
        </>
      )}

      {/* Independent Semantic HTML State Q&A (Zero FAQPage JSON-LD) */}
      {faqSection}

      <AdSlot slotId={import.meta.env?.VITE_ADSENSE_SLOT_STATE} label="Advertisement" />
    </div>
  );
}
