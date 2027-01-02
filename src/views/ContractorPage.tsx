import { ArrowRight, Check, Download, Info, Link2 } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { SlidingSwitch } from '../components/SlidingSwitch';
import {
  calculateContractorVsW2,
  type ContractorComparisonInput,
} from '../lib/calc/contractor';
import { formatCurrency, formatCurrencyWhole, formatPercent } from '../lib/calc/helpers';
import {
  RuleUnavailablePanel,
  useRuleManifestScope,
} from '../lib/maintenance/manifestGuard';
import { readScenario, shareScenario } from '../lib/privateLink';
import { getLocalOptionsForState } from '../lib/tax/locals';
import { getAllStates, getStateRules } from '../lib/tax/states';
import type { FilingStatus, StateCode, SupportedTaxYear } from '../lib/tax/types';

interface ContractorPageProps {
  searchQuery?: string;
  navSyncNonce?: number;
  onNavigate?: (path: string) => void;
}

const VALID_FILING = new Set<string>(['single', 'mfj', 'mfs', 'hoh']);
const VALID_STATES = new Set<string>(getAllStates(2027).map((s) => s.code));

const DEFAULT_CONTRACTOR_INPUT: ContractorComparisonInput = {
  taxYear: 2027,
  stateCode: 'TX',
  localId: 'TX_NONE',
  filingStatus: 'single',
  w2Salary: 120000,
  w2HealthPremiumAnnual: 3000,
  w2Retirement401kAnnual: 10000,
  w2EmployerMatchPct: 4,
  gross1099Annual: 150000,
  businessExpensesAnnual: 8000,
  seHealthInsuranceAnnual: 7800,
  solo401kAnnual: 18000,
  includeQbiDeduction: true,
  isSstb: false,
  billableHoursPerYear: 1840,
};

export function readInitialContractorParams(search = ''): ContractorComparisonInput {
  if (!search) return DEFAULT_CONTRACTOR_INPUT;
  const p = new URLSearchParams(search);
  const taxYear: SupportedTaxYear = p.get('y') === '2026' ? 2026 : 2027;
  const stRaw = p.get('st')?.toUpperCase();
  const stateCode: StateCode =
    stRaw && VALID_STATES.has(stRaw) ? (stRaw as StateCode) : DEFAULT_CONTRACTOR_INPUT.stateCode;
  const validLocals = getLocalOptionsForState(stateCode);
  const locRaw = p.get('loc');
  const localId =
    locRaw && validLocals.some((o) => o.id === locRaw)
      ? locRaw
      : getStateRules(stateCode, taxYear).defaultLocalId;
  const fsRaw = p.get('fs');
  const filingStatus: FilingStatus =
    fsRaw && VALID_FILING.has(fsRaw) ? (fsRaw as FilingStatus) : DEFAULT_CONTRACTOR_INPUT.filingStatus;
  const num = (key: string, fallback: number, max: number) => {
    const raw = p.get(key);
    if (raw === null || raw.trim() === '') return fallback;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.min(max, n) : fallback;
  };
  const w2WagesPaidAnnual = num('w2w', 0, 50_000_000);
  const ubiaPropertyAnnual = num('ubia', 0, 500_000_000);
  return {
    taxYear,
    stateCode,
    localId,
    filingStatus,
    w2Salary: num('w2', DEFAULT_CONTRACTOR_INPUT.w2Salary, 50_000_000),
    w2HealthPremiumAnnual: num('w2h', DEFAULT_CONTRACTOR_INPUT.w2HealthPremiumAnnual, 500_000),
    w2Retirement401kAnnual: num('w2k', DEFAULT_CONTRACTOR_INPUT.w2Retirement401kAnnual, 200_000),
    w2EmployerMatchPct: num('w2m', DEFAULT_CONTRACTOR_INPUT.w2EmployerMatchPct, 100),
    gross1099Annual: num('g1099', DEFAULT_CONTRACTOR_INPUT.gross1099Annual, 50_000_000),
    businessExpensesAnnual: num('exp', DEFAULT_CONTRACTOR_INPUT.businessExpensesAnnual, 50_000_000),
    seHealthInsuranceAnnual: num('seh', DEFAULT_CONTRACTOR_INPUT.seHealthInsuranceAnnual, 500_000),
    solo401kAnnual: num('s401', DEFAULT_CONTRACTOR_INPUT.solo401kAnnual, 200_000),
    includeQbiDeduction: p.get('qbi') !== '0',
    isSstb: p.get('sstb') === '1',
    ...(w2WagesPaidAnnual > 0 ? { w2WagesPaidAnnual } : {}),
    ...(ubiaPropertyAnnual > 0 ? { ubiaPropertyAnnual } : {}),
    billableHoursPerYear: Math.max(1, num('hrs', DEFAULT_CONTRACTOR_INPUT.billableHoursPerYear, 8760)),
  };
}

export function encodeContractorQuery(input: ContractorComparisonInput): string {
  const p = new URLSearchParams();
  p.set('y', String(input.taxYear));
  p.set('st', input.stateCode);
  if (input.localId) p.set('loc', input.localId);
  p.set('fs', input.filingStatus);
  p.set('w2', String(input.w2Salary));
  p.set('w2h', String(input.w2HealthPremiumAnnual));
  p.set('w2k', String(input.w2Retirement401kAnnual));
  p.set('w2m', String(input.w2EmployerMatchPct));
  p.set('g1099', String(input.gross1099Annual));
  p.set('exp', String(input.businessExpensesAnnual));
  p.set('seh', String(input.seHealthInsuranceAnnual));
  p.set('s401', String(input.solo401kAnnual));
  p.set('qbi', input.includeQbiDeduction ? '1' : '0');
  p.set('sstb', input.isSstb ? '1' : '0');
  if ((input.w2WagesPaidAnnual ?? 0) > 0) p.set('w2w', String(input.w2WagesPaidAnnual));
  if ((input.ubiaPropertyAnnual ?? 0) > 0) p.set('ubia', String(input.ubiaPropertyAnnual));
  p.set('hrs', String(input.billableHoursPerYear));
  return `?${p.toString()}`;
}

interface ContractorPreset {
  id: string;
  label: string;
  patch: Partial<ContractorComparisonInput>;
}

function getContractorPresets(taxYear: SupportedTaxYear): ContractorPreset[] {
  const electiveLimit = taxYear === 2027 ? 25500 : 24500;
  return [
    {
      id: 'swe-tx',
      label: 'TX Engineer ($150K W-2 vs $185K 1099)',
      patch: {
        stateCode: 'TX',
        localId: 'TX_NONE',
        filingStatus: 'single',
        w2Salary: 150000,
        w2HealthPremiumAnnual: 3600,
        w2Retirement401kAnnual: 15000,
        w2EmployerMatchPct: 4,
        gross1099Annual: 185000,
        businessExpensesAnnual: 8500,
        seHealthInsuranceAnnual: 7800,
        solo401kAnnual: electiveLimit,
        includeQbiDeduction: true,
        isSstb: false,
        billableHoursPerYear: 1840,
      },
    },
    {
      id: 'ca-consultant',
      label: 'CA Consultant ($130K W-2 vs $165K 1099)',
      patch: {
        stateCode: 'CA',
        localId: 'CA_NONE',
        filingStatus: 'single',
        w2Salary: 130000,
        w2HealthPremiumAnnual: 3000,
        w2Retirement401kAnnual: 12000,
        w2EmployerMatchPct: 3,
        gross1099Annual: 165000,
        businessExpensesAnnual: 10000,
        seHealthInsuranceAnnual: 8400,
        solo401kAnnual: 20000,
        includeQbiDeduction: true,
        isSstb: true,
        billableHoursPerYear: 1840,
      },
    },
    {
      id: 'nyc-designer',
      label: 'NYC Freelancer ($115K W-2 vs $145K 1099)',
      patch: {
        stateCode: 'NY',
        localId: 'NY_NYC',
        filingStatus: 'single',
        w2Salary: 115000,
        w2HealthPremiumAnnual: 2800,
        w2Retirement401kAnnual: 10000,
        w2EmployerMatchPct: 4,
        gross1099Annual: 145000,
        businessExpensesAnnual: 7200,
        seHealthInsuranceAnnual: 9600,
        solo401kAnnual: 15000,
        includeQbiDeduction: true,
        isSstb: false,
        billableHoursPerYear: 1800,
      },
    },
    {
      id: 'mfj-clinician',
      label: 'FL Healthcare ($180K W-2 vs $225K 1099 · MFJ)',
      patch: {
        stateCode: 'FL',
        localId: 'FL_NONE',
        filingStatus: 'mfj',
        w2Salary: 180000,
        w2HealthPremiumAnnual: 6000,
        w2Retirement401kAnnual: electiveLimit,
        w2EmployerMatchPct: 5,
        gross1099Annual: 225000,
        businessExpensesAnnual: 14000,
        seHealthInsuranceAnnual: 14400,
        solo401kAnnual: 35000,
        includeQbiDeduction: true,
        isSstb: true,
        billableHoursPerYear: 1840,
      },
    },
  ];
}

const parsePositive = (raw: string): number => {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function ContractorPage({
  searchQuery,
  navSyncNonce = 0,
  onNavigate,
}: ContractorPageProps) {
  const effectiveSearch =
    searchQuery !== undefined
      ? searchQuery
      : typeof window !== 'undefined'
        ? readScenario()
        : '';

  const [input, setInput] = useState<ContractorComparisonInput>(() =>
    readInitialContractorParams(effectiveSearch)
  );
  const [copiedLink, setCopiedLink] = useState(false);

  const prevNavRef = useRef({ search: effectiveSearch, nonce: navSyncNonce });
  useEffect(() => {
    const prev = prevNavRef.current;
    if (prev.search === effectiveSearch && prev.nonce === navSyncNonce) return;
    prevNavRef.current = { search: effectiveSearch, nonce: navSyncNonce };
    setInput(readInitialContractorParams(effectiveSearch));
  }, [effectiveSearch, navSyncNonce]);

  const handleShareLink = () => {
    if (typeof window === 'undefined') return;
    const fullUrl = shareScenario(encodeContractorQuery(input));
    if (!fullUrl) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(fullUrl).catch(() => {});
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const allStates = getAllStates(input.taxYear);
  const localOptions = getLocalOptionsForState(input.stateCode);
  const result = useMemo(() => calculateContractorVsW2(input), [input]);

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  const handleStateChange = (code: StateCode) => {
    const st = getStateRules(code, input.taxYear);
    setInput((prev) => ({
      ...prev,
      stateCode: code,
      localId: st.defaultLocalId,
    }));
  };

  const scopeAccess = useRuleManifestScope({
    jurisdiction: input.stateCode,
    localId: input.localId,
    taxYear: input.taxYear,
    payDate: input.taxYear === 2027 ? '2027-02-15' : '2026-07-15',
  });

  const handleExportCsv = async () => {
    if (scopeAccess.blocked || !(await scopeAccess.revalidate())) return;
    const rows: string[][] = [
      ['Metric', 'W-2 Employee ($)', '1099 Independent Contractor ($)', 'Difference (1099 - W-2)'],
      [
        'Gross Compensation / Revenue',
        result.w2.grossSalary.toFixed(2),
        result.contractor.grossRevenue.toFixed(2),
        (result.contractor.grossRevenue - result.w2.grossSalary).toFixed(2),
      ],
      [
        'Schedule C Business Expenses',
        '0.00',
        (-result.contractor.businessExpenses).toFixed(2),
        (-result.contractor.businessExpenses).toFixed(2),
      ],
      [
        'Federal Income Tax',
        (-result.w2.federalIncomeTax).toFixed(2),
        (-result.contractor.federalIncomeTax).toFixed(2),
        (result.w2.federalIncomeTax - result.contractor.federalIncomeTax).toFixed(2),
      ],
      [
        'FICA / Self-Employment Tax (15.3%)',
        (-result.w2.ficaTotal).toFixed(2),
        (-result.contractor.seTaxTotal).toFixed(2),
        (result.w2.ficaTotal - result.contractor.seTaxTotal).toFixed(2),
      ],
      [
        `${result.stateName} State Income Tax`,
        (-result.w2.stateIncomeTax).toFixed(2),
        (-result.contractor.stateIncomeTax).toFixed(2),
        (result.w2.stateIncomeTax - result.contractor.stateIncomeTax).toFixed(2),
      ],
      [
        'Local Tax & Mandatory State Insurance',
        (-(result.w2.localTax + result.w2.mandatoryPrograms)).toFixed(2),
        (-result.contractor.localTax).toFixed(2),
        (result.w2.localTax + result.w2.mandatoryPrograms - result.contractor.localTax).toFixed(2),
      ],
      [
        'Health Insurance Premiums',
        (-result.w2.preTaxHealth).toFixed(2),
        (-result.contractor.allowedHealthInsurance).toFixed(2),
        (result.w2.preTaxHealth - result.contractor.allowedHealthInsurance).toFixed(2),
      ],
      [
        '401(k) / Solo 401(k) Contribution',
        (-result.w2.preTax401k).toFixed(2),
        (-result.contractor.allowedSolo401k).toFixed(2),
        (result.w2.preTax401k - result.contractor.allowedSolo401k).toFixed(2),
      ],
      [
        'Net Annual Cash Take-Home',
        result.w2.netCashTakeHome.toFixed(2),
        result.contractor.netCashTakeHome.toFixed(2),
        result.netCashDelta1099MinusW2.toFixed(2),
      ],
      [
        'Total Wealth Retained (Cash + Retirement + Match)',
        result.w2.totalWealthRetained.toFixed(2),
        result.contractor.totalWealthRetained.toFixed(2),
        result.totalWealthDelta1099MinusW2.toFixed(2),
      ],
      [
        'Equivalent 1099 Revenue for Cash Parity',
        '',
        result.equivalent1099GrossForCashParity.toFixed(2),
        `${formatCurrency(result.equivalent1099HourlyForCashParity)}/hr`,
      ],
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `1099-vs-w2-${input.taxYear}-${input.stateCode.toLowerCase()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const inputClass =
    'w-full px-3 py-2 bg-[#FCFCFA] border border-[#D4D4CC] rounded-[3px] text-sm text-[#0B0D0E] focus:outline-none focus:border-[#0B0D0E] focus:bg-white transition-colors';

  const cashWinner1099 = result.netCashDelta1099MinusW2 >= 0;
  const wealthWinner1099 = result.totalWealthDelta1099MinusW2 >= 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-[#D4D4CC] space-y-2.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
          [ spec. 1099 — Schedule SE 15.3% · 50% SE Deduction · § 199A QBI · Solo 401(k) ]
        </p>
        <h1 className="font-blueprint text-3xl sm:text-[40px] font-bold tracking-[-0.03em] text-[#0B0D0E] leading-tight">
          1099 vs. W-2 Tax &amp; Take-Home Calculator ({input.taxYear})
        </h1>
        <p className="text-[15px] text-[#4D5154] max-w-3xl leading-relaxed">
          Use this 1099 vs w2 freelance tax calculator, self employment tax calculator, and quarterly tax calculator to compare a W-2 offer against a 1099 contractor rate with real {input.taxYear} IRS math: Schedule SE tax (15.3% on 92.35% of net profit up to the Social Security cap), the 50% SE deduction, Section 199A 20% QBI deduction, Solo 401(k) limits, quarterly Form 1040-ES payments, and the exact break-even 1099 rate.
        </p>
      </div>

      {/* Controls & Presets */}
      <div className="bg-white border border-[#D4D4CC] rounded-[4px] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
              Quick Scenarios:
            </span>
            {getContractorPresets(input.taxYear).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setInput((prev) => ({ ...prev, ...preset.patch }))}
                className="px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-[#FCFCFA] hover:border-[#0B0D0E] hover:bg-white font-mono text-[11px] text-[#0B0D0E] cursor-pointer transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <SlidingSwitch<SupportedTaxYear>
            ariaLabel="Tax Year"
            controlRole="group"
            tone="obsidian"
            className="min-w-[140px]"
            value={input.taxYear}
            onChange={(yr) =>
              setInput((prev) => ({
                ...prev,
                taxYear: yr,
                localId:
                  yr === 2027 && prev.stateCode === 'PA' && prev.localId === 'PA_NONE'
                    ? 'PA_PHILA_RES'
                    : prev.localId,
              }))
            }
            options={[
              { value: 2026, label: '2026 archive' },
              { value: 2027, label: '2027' },
            ]}
          />
        </div>

        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            localOptions.length > 1 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
          } gap-3.5 pt-3 border-t border-[#ECECE6]`}
        >
          <div>
            <label htmlFor="c1099-state" className="block font-mono text-[11px] text-[#54585A] mb-1">
              State of Residence (50 States + DC)
            </label>
            <select
              id="c1099-state"
              value={input.stateCode}
              onChange={(e) => handleStateChange(e.target.value as StateCode)}
              className={inputClass}
            >
              {allStates.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.name} ({st.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="c1099-filing" className="block font-mono text-[11px] text-[#54585A] mb-1">
              Filing Status
            </label>
            <select
              id="c1099-filing"
              value={input.filingStatus}
              onChange={(e) =>
                setInput((prev) => ({ ...prev, filingStatus: e.target.value as FilingStatus }))
              }
              className={inputClass}
            >
              <option value="single">Single</option>
              <option value="mfj">Married Filing Jointly</option>
              <option value="mfs">Married Filing Separately</option>
              <option value="hoh">Head of Household</option>
            </select>
          </div>

          {localOptions.length > 1 && (
            <div>
              <label htmlFor="c1099-local" className="block font-mono text-[11px] text-[#54585A] mb-1">
                City / County Local Tax
              </label>
              <select
                id="c1099-local"
                value={input.localId ?? localOptions[0].id}
                onChange={(e) => setInput((prev) => ({ ...prev, localId: e.target.value }))}
                className={inputClass}
              >
                {localOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="c1099-billable-hours"
              className="block font-mono text-[11px] text-[#54585A] mb-1"
            >
              Billable Hours / Year
            </label>
            <input
              id="c1099-billable-hours"
              type="number"
              min={500}
              max={3000}
              step={40}
              value={input.billableHoursPerYear}
              onChange={(e) =>
                setInput((prev) => ({
                  ...prev,
                  billableHoursPerYear: Math.max(100, parsePositive(e.target.value)),
                }))
              }
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>
        </div>
      </div>

      {/* Dual Column Input Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* W-2 Offer Column */}
        <section className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
          <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 flex items-center justify-between font-mono text-[11px] text-[#54585A]">
            <span>[ column a — w-2 employee offer ]</span>
            <span>7.65% EMPLOYEE FICA</span>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="w2-salary" className="block font-mono text-[11px] text-[#54585A] mb-1">
                  W-2 Annual Base Salary ($)
                </label>
                <input
                  id="w2-salary"
                  type="number"
                  min={0}
                  step={5000}
                  value={input.w2Salary}
                  onChange={(e) =>
                    setInput((prev) => ({ ...prev, w2Salary: parsePositive(e.target.value) }))
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="w2-match" className="block font-mono text-[11px] text-[#54585A] mb-1">
                  Employer 401(k) Match (%)
                </label>
                <input
                  id="w2-match"
                  type="number"
                  min={0}
                  max={25}
                  step={0.5}
                  value={input.w2EmployerMatchPct}
                  onChange={(e) =>
                    setInput((prev) => ({
                      ...prev,
                      w2EmployerMatchPct: Math.min(25, parsePositive(e.target.value)),
                    }))
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="w2-health" className="block font-mono text-[11px] text-[#54585A] mb-1">
                  Employee Health Premium ($/yr)
                </label>
                <input
                  id="w2-health"
                  type="number"
                  min={0}
                  step={300}
                  value={input.w2HealthPremiumAnnual}
                  onChange={(e) =>
                    setInput((prev) => ({
                      ...prev,
                      w2HealthPremiumAnnual: parsePositive(e.target.value),
                    }))
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="w2-401k" className="block font-mono text-[11px] text-[#54585A] mb-1">
                  Employee 401(k) Deferral ($/yr)
                </label>
                <input
                  id="w2-401k"
                  type="number"
                  min={0}
                  step={500}
                  value={input.w2Retirement401kAnnual}
                  onChange={(e) =>
                    setInput((prev) => ({
                      ...prev,
                      w2Retirement401kAnnual: parsePositive(e.target.value),
                    }))
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
            </div>
          </div>
        </section>

        {/* 1099 Contractor Column */}
        <section className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
          <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 flex items-center justify-between font-mono text-[11px] text-[#54585A]">
            <span>[ column b — 1099 independent contractor ]</span>
            <span>SCHEDULE C + SE (15.3%)</span>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="c1099-gross" className="block font-mono text-[11px] text-[#54585A] mb-1">
                  1099 Gross Annual Revenue ($)
                </label>
                <input
                  id="c1099-gross"
                  type="number"
                  min={0}
                  step={5000}
                  value={input.gross1099Annual}
                  onChange={(e) =>
                    setInput((prev) => ({ ...prev, gross1099Annual: parsePositive(e.target.value) }))
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="c1099-expenses" className="block font-mono text-[11px] text-[#54585A] mb-1">
                  Business Expenses (Sch. C $/yr)
                </label>
                <input
                  id="c1099-expenses"
                  type="number"
                  min={0}
                  step={500}
                  value={input.businessExpensesAnnual}
                  onChange={(e) =>
                    setInput((prev) => ({
                      ...prev,
                      businessExpensesAnnual: parsePositive(e.target.value),
                    }))
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="c1099-health" className="block font-mono text-[11px] text-[#54585A] mb-1">
                  Self-Employed Health Ins. ($/yr)
                </label>
                <input
                  id="c1099-health"
                  type="number"
                  min={0}
                  step={300}
                  value={input.seHealthInsuranceAnnual}
                  onChange={(e) =>
                    setInput((prev) => ({
                      ...prev,
                      seHealthInsuranceAnnual: parsePositive(e.target.value),
                    }))
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="c1099-solo401k" className="block font-mono text-[11px] text-[#54585A] mb-1">
                  Solo 401(k) / SEP-IRA ($/yr)
                </label>
                <input
                  id="c1099-solo401k"
                  type="number"
                  min={0}
                  step={1000}
                  value={input.solo401kAnnual}
                  onChange={(e) =>
                    setInput((prev) => ({
                      ...prev,
                      solo401kAnnual: parsePositive(e.target.value),
                    }))
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#ECECE6] text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer text-[#0B0D0E]">
                <input
                  type="checkbox"
                  checked={input.includeQbiDeduction}
                  onChange={(e) =>
                    setInput((prev) => ({ ...prev, includeQbiDeduction: e.target.checked }))
                  }
                  className="accent-[#0B0D0E]"
                />
                <span>Apply Section 199A 20% QBI Deduction</span>
              </label>

              {input.includeQbiDeduction && (
                <label className="inline-flex items-center gap-2 cursor-pointer text-[#4D5154]">
                  <input
                    type="checkbox"
                    checked={input.isSstb}
                    onChange={(e) =>
                      setInput((prev) => ({ ...prev, isSstb: e.target.checked }))
                    }
                    className="accent-[#0B0D0E]"
                  />
                  <span>SSTB (Consulting / Health / Law)</span>
                </label>
              )}
            </div>

            {input.includeQbiDeduction && !input.isSstb && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-[#ECECE6]">
                <div>
                  <label htmlFor="c1099-w2-wages" className="block font-mono text-[11px] text-[#54585A] mb-1">
                    W-2 Wages Paid by Business (§ 199A, optional)
                  </label>
                  <input
                    id="c1099-w2-wages"
                    type="number"
                    min={0}
                    step={1000}
                    value={input.w2WagesPaidAnnual ?? 0}
                    onChange={(e) =>
                      setInput((prev) => ({
                        ...prev,
                        w2WagesPaidAnnual: parsePositive(e.target.value),
                      }))
                    }
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="c1099-ubia" className="block font-mono text-[11px] text-[#54585A] mb-1">
                    UBIA Qualified Property (§ 199A, optional)
                  </label>
                  <input
                    id="c1099-ubia"
                    type="number"
                    min={0}
                    step={5000}
                    value={input.ubiaPropertyAnnual ?? 0}
                    onChange={(e) =>
                      setInput((prev) => ({
                        ...prev,
                        ubiaPropertyAnnual: parsePositive(e.target.value),
                      }))
                    }
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {scopeAccess.blocked ? (
        <RuleUnavailablePanel
          access={scopeAccess}
          scopeLabel={`${input.stateCode} · ${input.taxYear}`}
          onSwitchTo2026={
            input.taxYear === 2027
              ? () => setInput((prev) => ({ ...prev, taxYear: 2026 }))
              : undefined
          }
        />
      ) : (
        <>
      {/* Hero Verdict & Break-Even Parity Callout */}
      <section className="bg-[#0B0D0E] text-white border border-[#0B0D0E] rounded-[4px] p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#9FA4A8]">
              W-2 Annual Net Cash
            </p>
            <p className="font-blueprint text-3xl font-bold tabular-nums text-white">
              <AnimatedNumber value={result.w2.netCashTakeHome} format={formatCurrencyWhole} />
            </p>
            <p className="font-mono text-xs text-[#9FA4A8] tabular-nums">
              {formatCurrency(result.w2.netMonthlyCash)}/mo · {formatPercent(result.w2.effectiveTaxRate)} tax rate
            </p>
          </div>

          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#9FA4A8]">
              1099 Annual Net Cash
            </p>
            <p className="font-blueprint text-3xl font-bold tabular-nums text-[#C4F82A]">
              <AnimatedNumber value={result.contractor.netCashTakeHome} format={formatCurrencyWhole} />
            </p>
            <p className="font-mono text-xs text-[#C5C9CC] tabular-nums">
              {formatCurrency(result.contractor.netMonthlyCash)}/mo ·{' '}
              {cashWinner1099 ? '+' : '-'}
              {formatCurrencyWhole(Math.abs(result.netCashDelta1099MinusW2))} vs. W-2
            </p>
          </div>

          <div className="space-y-1 md:border-l md:border-[#24292D] md:pl-6">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#C4F82A]">
              Break-Even 1099 Rate for W-2 Parity
            </p>
            <p className="font-blueprint text-3xl font-bold tabular-nums text-white">
              {formatCurrencyWhole(result.equivalent1099GrossForCashParity)}/yr
            </p>
            <p className="font-mono text-xs text-[#C5C9CC] tabular-nums">
              {formatCurrency(result.equivalent1099HourlyForCashParity)}/hr ({input.billableHoursPerYear.toLocaleString()} billable hrs) · {result.cashParityMultiplier.toFixed(2)}× W-2 salary
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#24292D] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
          <div>
            <span className="text-[#9FA4A8] block">Total Wealth Delta (Cash + Retirement + Match)</span>
            <span className="text-white font-semibold tabular-nums">
              {wealthWinner1099 ? '1099 leads by +' : 'W-2 leads by +'}
              {formatCurrencyWhole(Math.abs(result.totalWealthDelta1099MinusW2))}/yr
            </span>
          </div>
          <div>
            <span className="text-[#9FA4A8] block">Quarterly Form 1040-ES (Federal + SE)</span>
            <span className="text-white font-semibold tabular-nums">
              {formatCurrency(result.contractor.quarterlyFederalPayment)} / quarter
            </span>
          </div>
          <div>
            <span className="text-[#9FA4A8] block">Quarterly State &amp; Local Estimated Tax</span>
            <span className="text-white font-semibold tabular-nums">
              {formatCurrency(result.contractor.quarterlyStateLocalPayment)} / quarter
            </span>
          </div>
        </div>
      </section>

      {/* Side-by-Side Tax Ledger */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
        <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-[#54585A]">
            [ fig. 01 — {input.taxYear} {result.stateName} side-by-side w-2 vs. 1099 tax audit ledger ]
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="contractor-share-btn"
              onClick={handleShareLink}
              aria-label="Copy shareable 1099 vs. W-2 link"
              className="warp-btn-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-white hover:border-[#0B0D0E] font-mono text-[11px] font-medium text-[#0B0D0E] cursor-pointer"
            >
              {copiedLink ? (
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
            <button
              type="button"
              onClick={handleExportCsv}
              className="warp-btn-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border border-[#D4D4CC] bg-white hover:border-[#0B0D0E] font-mono text-[11px] font-medium text-[#0B0D0E] cursor-pointer"
            >
              <Download className="w-3 h-3 text-[#54585A]" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="p-5 overflow-x-auto">
          <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E] mb-4">
            Line-by-Line W-2 vs. 1099 Tax Breakdown ({input.taxYear})
          </h2>
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b-2 border-[#0B0D0E] font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
                <th className="py-2.5 text-left font-medium">Component</th>
                <th className="py-2.5 text-right font-medium">W-2 Employee</th>
                <th className="py-2.5 text-right font-medium">1099 Contractor</th>
                <th className="py-2.5 text-right font-medium">Notes / Statute</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECECE6] font-mono text-xs tabular-nums">
              <tr className="font-semibold text-[#0B0D0E]">
                <td className="py-2.5 font-sans text-[13px]">Gross Compensation / Revenue</td>
                <td className="py-2.5 text-right">{formatCurrency(result.w2.grossSalary)}</td>
                <td className="py-2.5 text-right">{formatCurrency(result.contractor.grossRevenue)}</td>
                <td className="py-2.5 text-right font-sans text-[11px] text-[#54585A]">
                  {formatCurrency(result.w2.impliedHourlyRate2080)}/hr vs {formatCurrency(result.contractor.impliedHourlyRate)}/hr
                </td>
              </tr>
              <tr>
                <td className="py-2.5 font-sans text-[13px] text-[#35393C]">Schedule C Business Expenses</td>
                <td className="py-2.5 text-right text-[#6B7073]">$0.00</td>
                <td className="py-2.5 text-right">-{formatCurrency(result.contractor.businessExpenses)}</td>
                <td className="py-2.5 text-right font-sans text-[11px] text-[#54585A]">Reduces SE &amp; income tax</td>
              </tr>
              <tr>
                <td className="py-2.5 font-sans text-[13px] text-[#35393C]">50% SE Tax Adjustment (Sch. 1)</td>
                <td className="py-2.5 text-right text-[#6B7073]">$0.00</td>
                <td className="py-2.5 text-right text-[#3F5900]">-{formatCurrency(result.contractor.halfSeTaxDeduction)} AGI</td>
                <td className="py-2.5 text-right font-sans text-[11px] text-[#54585A]">Above-the-line deduction</td>
              </tr>
              <tr>
                <td className="py-2.5 font-sans text-[13px] text-[#35393C]">Section 199A QBI Deduction (20%)</td>
                <td className="py-2.5 text-right text-[#6B7073]">$0.00</td>
                <td className="py-2.5 text-right text-[#3F5900]">-{formatCurrency(result.contractor.qbiDeduction)} tax base</td>
                <td className="py-2.5 text-right font-sans text-[11px] text-[#54585A]">
                  {input.includeQbiDeduction ? (input.isSstb ? 'SSTB threshold check' : '20% Federal QBI') : 'Disabled'}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 font-sans text-[13px] text-[#35393C]">Federal Income Tax</td>
                <td className="py-2.5 text-right">-{formatCurrency(result.w2.federalIncomeTax)}</td>
                <td className="py-2.5 text-right">-{formatCurrency(result.contractor.federalIncomeTax)}</td>
                <td className="py-2.5 text-right font-sans text-[11px] text-[#54585A]">{input.taxYear} IRS brackets</td>
              </tr>
              <tr>
                <td className="py-2.5 font-sans text-[13px] text-[#35393C]">
                  Social Security &amp; Medicare (FICA / SE Tax)
                </td>
                <td className="py-2.5 text-right">-{formatCurrency(result.w2.ficaTotal)}</td>
                <td className="py-2.5 text-right">-{formatCurrency(result.contractor.seTaxTotal)}</td>
                <td className="py-2.5 text-right font-sans text-[11px] text-[#54585A]">7.65% vs 15.3% × 92.35%</td>
              </tr>
              <tr>
                <td className="py-2.5 font-sans text-[13px] text-[#35393C]">{result.stateName} State Income Tax</td>
                <td className="py-2.5 text-right">-{formatCurrency(result.w2.stateIncomeTax)}</td>
                <td className="py-2.5 text-right">-{formatCurrency(result.contractor.stateIncomeTax)}</td>
                <td className="py-2.5 text-right font-sans text-[11px] text-[#54585A]">State AGI basis</td>
              </tr>
              {(result.w2.localTax > 0 || result.contractor.localTax > 0 || result.w2.mandatoryPrograms > 0) && (
                <tr>
                  <td className="py-2.5 font-sans text-[13px] text-[#35393C]">
                    Local Tax &amp; Mandatory State Insurance (SDI/PFML)
                  </td>
                  <td className="py-2.5 text-right">
                    -{formatCurrency(result.w2.localTax + result.w2.mandatoryPrograms)}
                  </td>
                  <td className="py-2.5 text-right">-{formatCurrency(result.contractor.localTax)}</td>
                  <td className="py-2.5 text-right font-sans text-[11px] text-[#54585A]">
                    {result.contractor.localLabelApplied}
                  </td>
                </tr>
              )}
              <tr>
                <td className="py-2.5 font-sans text-[13px] text-[#35393C]">Health Insurance Out-of-Pocket</td>
                <td className="py-2.5 text-right">-{formatCurrency(result.w2.preTaxHealth)}</td>
                <td className="py-2.5 text-right">-{formatCurrency(result.contractor.allowedHealthInsurance)}</td>
                <td className="py-2.5 text-right font-sans text-[11px] text-[#54585A]">Sec. 125 vs Sch. 1 Line 17</td>
              </tr>
              <tr>
                <td className="py-2.5 font-sans text-[13px] text-[#35393C]">401(k) / Solo 401(k) Deferral</td>
                <td className="py-2.5 text-right">-{formatCurrency(result.w2.preTax401k)}</td>
                <td className="py-2.5 text-right">-{formatCurrency(result.contractor.allowedSolo401k)}</td>
                <td className="py-2.5 text-right font-sans text-[11px] text-[#54585A]">
                  1099 cap {formatCurrencyWhole(result.contractor.maxSolo401kLimit)}
                </td>
              </tr>
              <tr className="bg-[#F7F7F3] font-bold text-[#0B0D0E]">
                <td className="py-3 font-sans text-sm">Net Annual Cash Take-Home</td>
                <td className="py-3 text-right">{formatCurrency(result.w2.netCashTakeHome)}</td>
                <td className="py-3 text-right">{formatCurrency(result.contractor.netCashTakeHome)}</td>
                <td className="py-3 text-right font-mono text-xs text-[#3F5900]">
                  {cashWinner1099 ? '+' : '-'}
                  {formatCurrency(Math.abs(result.netCashDelta1099MinusW2))}
                </td>
              </tr>
              <tr className="bg-[#0B0D0E] text-white font-semibold">
                <td className="py-3 px-2 font-sans text-sm">
                  Total Wealth Retained (Cash + Retirement + W-2 Match)
                </td>
                <td className="py-3 text-right">{formatCurrency(result.w2.totalWealthRetained)}</td>
                <td className="py-3 text-right text-[#C4F82A]">
                  {formatCurrency(result.contractor.totalWealthRetained)}
                </td>
                <td className="py-3 px-2 text-right font-mono text-xs text-[#C5C9CC]">
                  Parity: {formatCurrencyWhole(result.equivalent1099GrossForWealthParity)}/yr
                </td>
              </tr>
            </tbody>
          </table>

          {result.contractor.notes.length > 0 && (
            <div className="mt-4 p-3.5 rounded-[3px] bg-[#F7F7F3] border border-[#E5E5DF] space-y-1.5 text-xs text-[#35393C]">
              {result.contractor.notes.map((note) => (
                <p key={note} className="flex items-start gap-2">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#0B0D0E]" />
                  <span>{note}</span>
                </p>
              ))}
            </div>
          )}
        </div>
      </section>
        </>
      )}

      {/* Independently Written 1099 vs W-2 Guide & Q&A */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] p-6 space-y-5">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
            [ guide — independent contractor tax mechanics (2027) ]
          </p>
          <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
            How Much More Does a 1099 Contractor Need to Charge Than a W-2 Salary?
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-[#2B3033] leading-relaxed">
          <div className="space-y-3">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Why 15.3% Self-Employment Tax Is Really 14.13% Before Deduction
            </h3>
            <p>
              W-2 employees pay 7.65% FICA (6.2% Social Security + 1.45% Medicare) while the employer pays a matching 7.65% behind the scenes. Independent contractors pay both halves (15.3%), but IRS Schedule SE applies the rate to <strong>92.35%</strong> of Schedule C net profit—mirroring the fact that W-2 employees are not taxed on their employer&apos;s FICA share—and then lets you deduct 50% of the Social Security and base Medicare portion on Schedule 1 to lower federal and state income tax.
            </p>
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              The Hidden Gap: Unpaid PTO, Health Insurance &amp; 401(k) Match
            </h3>
            <p>
              Self-employment tax alone adds roughly 6.5%–7.5% to your required rate. The bigger swing comes from benefits W-2 employers subsidize: 4 weeks of paid vacation and holidays reduce a 2,080-hour year to ~1,840 billable hours, individual ACA/private health insurance typically costs $4,000–$10,000 more per year than employer group coverage, and a 4%–5% W-2 401(k) match is pure untaxed wealth. Most US contractors need <strong>1.20× to 1.35×</strong> their target W-2 salary in gross 1099 billing to come out ahead.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Section 199A QBI Deduction &amp; Solo 401(k) Leverage
            </h3>
            <p>
              Two provisions can tilt high-margin consulting back toward 1099: first, the <strong>Section 199A Qualified Business Income (QBI)</strong> deduction shelters up to 20% of qualified business profit from federal income tax (with expanded OBBBA phase-in corridors of $75,000 Single / $150,000 MFJ starting at $201,750 Single / $403,500 MFJ in 2026 and $208,300 / $416,600 in 2027). Second, a <strong>Solo 401(k)</strong> lets sole proprietors contribute both the employee deferral ($24,500 in 2026; $25,500 in 2027) and an employer profit-sharing contribution of 20% of net self-employment earnings up to $72,000 (2026) / $75,000 (2027).
            </p>
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Quarterly Estimated Payments (Form 1040-ES Safe Harbor)
            </h3>
            <p>
              Because clients do not withhold taxes from 1099-NEC invoices, contractors remit quarterly estimated taxes to the IRS and state revenue department (due April 15, June 15, September 15, and January 15). To avoid underpayment penalties, pay at least 90% of your current-year tax liability or 100% of your prior-year tax (110% if prior-year AGI exceeded $150,000).
            </p>
          </div>
        </div>

        <nav
          aria-label="Related compensation calculators"
          className="pt-4 border-t border-[#ECECE6] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono"
        >
          {[
            { label: 'W-2 Paycheck Calculator', href: '/' },
            { label: 'Hourly Paycheck Calculator', href: '/hourly-paycheck-calculator/' },
            { label: 'Net-to-Gross Salary Calculator', href: '/net-to-gross-calculator/' },
            { label: 'Relocation State Comparison', href: '/compare/' },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleLink(e, item.href)}
              className="inline-flex items-center gap-1 text-[#0B0D0E] hover:underline underline-offset-4"
            >
              <span>{item.label}</span>
              <ArrowRight className="w-3 h-3" />
            </a>
          ))}
        </nav>
      </section>
    </div>
  );
}
