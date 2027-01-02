import { ArrowRight } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
  PaycheckWorkbench,
  type WorkbenchExternalPreset,
} from '../components/PaycheckWorkbench';
import { calculateAnnualTaxLiability } from '../lib/calc/engines';
import {
  createDefaultPaycheckInput,
  formatCurrency,
  formatCurrencyWhole,
  formatPercent,
} from '../lib/calc/helpers';
import { solveNetToGross } from '../lib/calc/reverse';
import {
  RuleUnavailablePanel,
  useRuleManifestScope,
  useRuleManifestScopes,
} from '../lib/maintenance/manifestGuard';
import { getStateRules } from '../lib/tax/states';
import type { StateCode, SupportedTaxYear } from '../lib/tax/types';

interface IntentPageProps {
  onNavigate?: (path: string) => void;
  urlSearch?: string;
  modeSyncNonce?: number;
}

const HOURLY_LADDER_RATES = [18, 22, 25, 30, 35, 45, 60, 85];

export function HourlyPaycheckPage({ onNavigate, urlSearch, modeSyncNonce }: IntentPageProps) {
  const [taxYear, setTaxYear] = useState<SupportedTaxYear>(2027);
  const [activeState, setActiveState] = useState<StateCode>('TX');
  const [preset, setPreset] = useState<WorkbenchExternalPreset | undefined>(undefined);
  const ladderPayDate = taxYear === 2027 ? '2027-02-15' : '2026-07-15';
  const activeDefaultLocalId = getStateRules(activeState, taxYear).defaultLocalId;
  const ladderScopeAccess = useRuleManifestScope({
    jurisdiction: activeState,
    localId: activeDefaultLocalId,
    taxYear,
    payDate: ladderPayDate,
  });

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  const ladderRows = useMemo(() => {
    return HOURLY_LADDER_RATES.map((rate) => {
      const base40 = calculateAnnualTaxLiability(
        createDefaultPaycheckInput({
          taxYear,
          payDate: ladderPayDate,
          stateCode: activeState,
          localId: activeDefaultLocalId,
          filingStatus: 'single',
          payMode: 'hourly',
          hourlyRate: rate,
          hoursPerWeek: 40,
          overtimeHoursPerWeek: 0,
          payFrequency: 'biweekly',
        })
      );
      const with5Ot = calculateAnnualTaxLiability(
        createDefaultPaycheckInput({
          taxYear,
          payDate: ladderPayDate,
          stateCode: activeState,
          localId: activeDefaultLocalId,
          filingStatus: 'single',
          payMode: 'hourly',
          hourlyRate: rate,
          hoursPerWeek: 40,
          overtimeHoursPerWeek: 5,
          overtimeMultiplier: 1.5,
          payFrequency: 'biweekly',
        })
      );
      return {
        rate,
        annualGross40: base40.grossAnnual,
        biweeklyNet40: base40.netPayPeriod,
        annualNet40: base40.netPayAnnual,
        effectiveRate40: base40.effectiveTaxRate,
        biweeklyNet45: with5Ot.netPayPeriod,
        extraBiweeklyFrom5hOt: with5Ot.netPayPeriod - base40.netPayPeriod,
      };
    });
  }, [taxYear, activeState, activeDefaultLocalId, ladderPayDate]);

  const applyRate = (rate: number) => {
    setPreset({
      payMode: 'hourly',
      hourlyRate: rate,
      filingStatus: 'single',
      nonce: Date.now(),
    });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-[#D4D4CC] space-y-2.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
          [ module — hourly wage, overtime 1.5×/2.0× &amp; biweekly net pay ({taxYear}) ]
        </p>
        <h1 className="font-blueprint text-3xl sm:text-[40px] font-bold tracking-[-0.03em] text-[#0B0D0E] leading-tight">
          Hourly Paycheck Calculator ({taxYear})
        </h1>
        <p className="text-[15px] text-[#4D5154] max-w-3xl leading-relaxed">
          Convert any US hourly wage into exact weekly, biweekly, or semi-monthly take-home pay after Federal Pub 15-T withholding, 7.65% FICA, state income tax, local city/county taxes, and mandatory SDI/PFML insurance—with built-in 1.5× and 2.0× overtime support.
        </p>
      </div>

      <PaycheckWorkbench
        initialStateCode="TX"
        initialMode="stub"
        initialPayMode="hourly"
        urlSearch={urlSearch}
        modeSyncNonce={modeSyncNonce}
        externalPreset={preset}
        externalTaxYear={taxYear}
        onTaxYearChange={setTaxYear}
        onActiveStateChange={setActiveState}
      />

      {/* Live Hourly-to-Salary & Overtime Take-Home Reference Table */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
        <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#54585A]">
          <span>[ fig. 01 — {taxYear} hourly-to-biweekly net pay table ({activeState}, single) ]</span>
          <span>CLICK ANY ROW TO LOAD INTO WORKBENCH</span>
        </div>
        <div className="p-5 overflow-x-auto space-y-4">
          <div className="space-y-1">
            <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
              {taxYear} Hourly Rate to Biweekly Take-Home &amp; Overtime Table ({activeState})
            </h2>
            <p className="text-sm text-[#4D5154]">
              Computed live for a Single filer in {activeState} working 40 regular hours/week (2,080 hours/year) versus adding 5 overtime hours/week at 1.5× FLSA time-and-a-half.
            </p>
          </div>

          {ladderScopeAccess.blocked ? (
            <RuleUnavailablePanel
              access={ladderScopeAccess}
              scopeLabel={`${activeState} · ${taxYear}`}
              onSwitchTo2026={taxYear === 2027 ? () => setTaxYear(2026) : undefined}
            />
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b-2 border-[#0B0D0E] font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
                  <th className="py-2.5 text-left font-medium">Hourly Rate</th>
                  <th className="py-2.5 text-right font-medium">Annual Gross (40h)</th>
                  <th className="py-2.5 text-right font-medium">Biweekly Net (40h)</th>
                  <th className="py-2.5 text-right font-medium">Annual Net (40h)</th>
                  <th className="py-2.5 text-right font-medium">Eff. Tax Rate</th>
                  <th className="py-2.5 text-right font-medium">Biweekly Net (+5h OT)</th>
                  <th className="py-2.5 text-right font-medium">Net Gain / Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE6] font-mono text-xs tabular-nums">
                {ladderRows.map((row) => (
                  <tr
                    key={row.rate}
                    onClick={() => applyRate(row.rate)}
                    className="warp-row-hover cursor-pointer"
                  >
                    <td className="py-2.5 font-semibold text-[#0B0D0E] underline decoration-[#D4D4CC] underline-offset-4">
                      ${row.rate.toFixed(2)}/hr
                    </td>
                    <td className="py-2.5 text-right text-[#2B3033]">
                      {formatCurrencyWhole(row.annualGross40)}
                    </td>
                    <td className="py-2.5 text-right font-semibold text-[#0B0D0E]">
                      {formatCurrency(row.biweeklyNet40)}
                    </td>
                    <td className="py-2.5 text-right text-[#2B3033]">
                      {formatCurrencyWhole(row.annualNet40)}
                    </td>
                    <td className="py-2.5 text-right text-[#54585A]">
                      {formatPercent(row.effectiveRate40)}
                    </td>
                    <td className="py-2.5 text-right font-semibold text-[#3F5900]">
                      {formatCurrency(row.biweeklyNet45)}
                    </td>
                    <td className="py-2.5 text-right text-[#3F5900]">
                      +{formatCurrency(row.extraBiweeklyFrom5hOt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Independent Hourly Payroll Guide */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] p-6 space-y-5">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
            [ guide — hourly paychecks, flsa overtime &amp; shift differentials ]
          </p>
          <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
            How Hourly Paychecks &amp; Overtime Withholding Work in {taxYear}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-[#2B3033] leading-relaxed">
          <div className="space-y-3">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Hourly to Salary &amp; Salary to Hourly Conversion (2,080 Hours)
            </h3>
            <p>
              Full-time hourly jobs convert from hourly to salary at 40 hours × 52 weeks = <strong>2,080 hours/year</strong> (or salary to hourly by dividing annual pay by 2,080), producing 52 weekly or 26 biweekly paychecks of 80 hours each. Switch pay frequency above to run a weekly paycheck calculator or biweekly paycheck calculator. Because IRS Pub 15-T annualizes each check independently, working 15 hours of overtime in a single busy week can trigger higher temporary withholding than your actual annual bracket.
            </p>
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              FLSA 1.5× Federal Overtime vs. State Daily Double-Time
            </h3>
            <p>
              Federal FLSA mandates 1.5× regular pay after 40 hours in a workweek for non-exempt employees. California, Alaska, Nevada, and Colorado layer stricter daily thresholds—California requires 1.5× after 8 hours/day and 2.0× after 12 hours/day or after 8 hours on the 7th consecutive workday. Use the Overtime Multiplier selector above to switch between 1.5× and 2.0× immediately.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Why Overtime Is Not Taxed at a Special Higher Rate
            </h3>
            <p>
              Overtime pay is taxed under the exact same federal and state income tax brackets as regular hourly wages. Under the 2025–2028 <strong>OBBBA Qualified Overtime Deduction</strong>, FLSA-eligible workers can deduct up to $12,500 Single ($25,000 MFJ) of the extra 0.5× FLSA overtime premium on Form 1040 (subject to MAGI phase-out above $150,000 / $300,000), though FICA (7.65%) still applies to every overtime dollar.
            </p>
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Next Steps for Overtime, Tips &amp; 1099 Rates
            </h3>
            <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1 font-mono text-xs">
              {[
                { label: 'OBBBA Overtime Tax Calculator', href: '/overtime-tax-calculator/' },
                { label: 'Tip Tax Calculator', href: '/tip-tax-calculator/' },
                { label: '1099 vs. W-2 Rate Calculator', href: '/1099-vs-w2-calculator/' },
                { label: 'Pay Stub Verification Tool', href: '/pay-stub-calculator/' },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleLink(e, link.href)}
                  className="inline-flex items-center gap-1 text-[#0B0D0E] hover:underline underline-offset-4"
                >
                  <span>{link.label}</span>
                  <ArrowRight className="w-3 h-3" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

const NET_TARGETS = [50000, 65000, 80000, 100000, 125000, 150000];
const BENCHMARK_STATES: Array<{ code: StateCode; localId?: string; label: string }> = [
  { code: 'TX', localId: 'TX_NONE', label: 'Texas (0%)' },
  { code: 'IL', localId: 'IL_NONE', label: 'Illinois (4.95%)' },
  { code: 'CA', localId: 'CA_NONE', label: 'California' },
  { code: 'NY', localId: 'NY_NYC', label: 'NY (NYC)' },
];

export function NetToGrossPage({ onNavigate, urlSearch, modeSyncNonce }: IntentPageProps) {
  const [taxYear, setTaxYear] = useState<SupportedTaxYear>(2027);
  const matrixPayDate = taxYear === 2027 ? '2027-02-15' : '2026-07-15';
  const matrixScopes = useMemo(
    () =>
      BENCHMARK_STATES.map((st) => ({
        jurisdiction: st.code,
        localId: st.localId,
        taxYear,
        payDate: matrixPayDate,
      })),
    [taxYear, matrixPayDate]
  );
  const matrixScopeAccess = useRuleManifestScopes(matrixScopes);

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  const ladderMatrix = useMemo(() => {
    return NET_TARGETS.map((targetNet) => {
      const cols = BENCHMARK_STATES.map((st) => {
        const solved = solveNetToGross({
          baseInput: createDefaultPaycheckInput({
            taxYear,
            payDate: taxYear === 2027 ? '2027-02-15' : '2026-07-15',
            stateCode: st.code,
            localId: st.localId,
            filingStatus: 'single',
            payFrequency: 'biweekly',
          }),
          targetNetAmount: targetNet,
          targetBasis: 'annual',
          engine: 'annual',
        });
        return {
          code: st.code,
          gross: solved.requiredGrossAnnual,
          multiplier: solved.requiredGrossAnnual / targetNet,
        };
      });
      return { targetNet, cols };
    });
  }, [taxYear]);

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-[#D4D4CC] space-y-2.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
          [ module — reverse gross-up solver · monotonic binary search &lt; $0.05 round-trip error ]
        </p>
        <h1 className="font-blueprint text-3xl sm:text-[40px] font-bold tracking-[-0.03em] text-[#0B0D0E] leading-tight">
          Net-to-Gross Paycheck &amp; Salary Calculator ({taxYear})
        </h1>
        <p className="text-[15px] text-[#4D5154] max-w-3xl leading-relaxed">
          Use this reverse paycheck calculator for exact net to gross salary planning: enter the annual or per-paycheck take-home pay you need, and our solver computes the pre-tax gross salary required in any US state or city after Federal brackets, FICA caps, state/local income taxes, HSA, and 401(k) contributions.
        </p>
      </div>

      <PaycheckWorkbench
        initialStateCode="TX"
        initialMode="reverse"
        urlSearch={urlSearch}
        modeSyncNonce={modeSyncNonce}
        externalTaxYear={taxYear}
        onTaxYearChange={setTaxYear}
      />

      {/* Target Net-to-Gross Cross-State Ladder */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
        <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#54585A]">
          <span>[ fig. 01 — {taxYear} required gross salary for target annual take-home (single) ]</span>
          <span>EXACT REVERSE SOLVER · 0 PRE-TAX DEFERRALS</span>
        </div>
        <div className="p-5 overflow-x-auto space-y-4">
          <div className="space-y-1">
            <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
              {taxYear} Target Take-Home Pay to Required Gross Salary Matrix
            </h2>
            <p className="text-sm text-[#4D5154]">
              See how much more gross salary you must negotiate in high-tax metros like New York City or California versus Texas or Illinois to keep the exact same net dollars in your checking account.
            </p>
          </div>

          {matrixScopeAccess.blocked ? (
            <RuleUnavailablePanel
              access={matrixScopeAccess}
              scopeLabel={`Benchmark Matrix · ${taxYear}`}
              onSwitchTo2026={taxYear === 2027 ? () => setTaxYear(2026) : undefined}
            />
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b-2 border-[#0B0D0E] font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
                  <th className="py-2.5 text-left font-medium">Target Net Pay</th>
                  {BENCHMARK_STATES.map((st) => (
                    <th key={st.label} className="py-2.5 text-right font-medium">
                      {st.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE6] font-mono text-xs tabular-nums">
                {ladderMatrix.map((row) => (
                  <tr key={row.targetNet} className="warp-row-hover">
                    <td className="py-2.5 font-semibold text-[#0B0D0E]">
                      {formatCurrencyWhole(row.targetNet)} net
                      <span className="block text-[10px] font-normal text-[#6B7073]">
                        ({formatCurrencyWhole(row.targetNet / 12)}/mo)
                      </span>
                    </td>
                    {row.cols.map((col) => (
                      <td key={col.code} className="py-2.5 text-right">
                        <span className="font-semibold text-[#0B0D0E]">
                          {formatCurrencyWhole(col.gross)}
                        </span>
                        <span className="block text-[10px] text-[#54585A]">
                          {col.multiplier.toFixed(2)}× net
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Independent Reverse Gross-Up Guide */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] p-6 space-y-5">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
            [ guide — salary negotiation &amp; employer gross-up math ]
          </p>
          <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
            Why Simple Percentage Multipliers Fail in Net-to-Gross Calculations
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-[#2B3033] leading-relaxed">
          <div className="space-y-3">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Nonlinear Marginal Thresholds &amp; the Social Security Wage Cap
            </h3>
            <p>
              Dividing your desired take-home pay by <code className="font-mono text-xs px-1 py-0.5 bg-[#F2F2EC] rounded-[2px]">(1 − taxRate)</code> breaks down as soon as the gross-up pushes your wages across a progressive Federal or state bracket—or past the Social Security wage cap ($192,300 in 2027; $184,500 in 2026), where the 6.2% OASDI tax abruptly drops to 0% while Additional Medicare (+0.9%) turns on at $200,000. Our solver runs monotonic binary search over the full forward tax engine to keep round-trip error below $0.05.
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Coupling 401(k) Percentages &amp; Relocation Comparisons
            </h3>
            <p>
              When you switch the 401(k) control to <strong>% mode</strong> while solving Net-to-Gross, the solver dynamically recomputes your 401(k) dollar deferral at every candidate salary so your final offer covers both your target checking-account deposit and your retirement savings rate. Negotiating between two cities? Jump to our{' '}
              <a
                href="/compare/"
                onClick={(e) => handleLink(e, '/compare/')}
                className="font-medium text-[#0B0D0E] underline underline-offset-4"
              >
                Relocation Salary Comparison
              </a>{' '}
              or check{' '}
              <a
                href="/1099-vs-w2-calculator/"
                onClick={(e) => handleLink(e, '/1099-vs-w2-calculator/')}
                className="font-medium text-[#0B0D0E] underline underline-offset-4"
              >
                1099 vs. W-2 Rate Parity
              </a>
              .
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

const PAY_STUB_CODES = [
  {
    code: 'FIT / Fed W/H',
    meaning: 'Federal Income Tax Withholding',
    cause: 'Driven by IRS Pub 15-T + Form W-4 Steps 2–4. Step 2(c) checkbox halves brackets and commonly increases withholding by $150–$400/check.',
  },
  {
    code: 'OASDI / SS',
    meaning: 'Social Security Tax (6.2%)',
    cause: 'Calculated on Gross minus Section 125 & HSA (NOT minus 401(k)). Stops mid-year once YTD employer FICA wages reach $192,300 (2027).',
  },
  {
    code: 'MED / HI',
    meaning: 'Medicare (1.45% + 0.9%)',
    cause: 'Uncapped 1.45% on all FICA wages. Payroll must add +0.9% Additional Medicare once single-employer YTD wages exceed $200,000 regardless of MFJ status.',
  },
  {
    code: 'CASDI / NJ-FLI / WA-PFML',
    meaning: 'Mandatory State Payroll Insurance',
    cause: 'Separate from state income tax. CA SDI (1.40% in 2027) has NO wage cap; WA PFML & WA Cares withhold even with 0% state income tax.',
  },
  {
    code: 'HSA (Box 12 Code W)',
    meaning: 'Pre-Tax Payroll HSA Deferral',
    cause: 'Exempt from Federal & FICA nationwide, but California and New Jersey add HSA contributions back to state taxable wages.',
  },
  {
    code: 'GTL / Imputed Income',
    meaning: 'Employer Group-Term Life (> $50K) or Domestic Partner Benefits',
    cause: 'Non-cash taxable fringe added to taxable wages for tax calculation, then backed out—a top cause of $5–$35 unexplained stub variances.',
  },
];

export function PayStubCalculatorPage({ onNavigate, urlSearch, modeSyncNonce }: IntentPageProps) {
  const [taxYear, setTaxYear] = useState<SupportedTaxYear>(2027);
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-[#D4D4CC] space-y-2.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]">
          [ module — real pay stub verifier, printable stub preview &amp; variance diagnostics ]
        </p>
        <h1 className="font-blueprint text-3xl sm:text-[40px] font-bold tracking-[-0.03em] text-[#0B0D0E] leading-tight">
          Pay Stub Calculator &amp; Withholding Verifier ({taxYear})
        </h1>
        <p className="text-[15px] text-[#4D5154] max-w-3xl leading-relaxed">
          Use this paycheck verifier to audit your actual ADP, Workday, Gusto, or Paychex deposit line by line. Enter your real net deposit below to check whether a variance comes from W-4 Step 2, Section 125 vs. 401(k) FICA rules, California/NJ HSA add-backs, YTD Social Security caps, or supplemental bonus withholding, then switch to the <strong>Pay Stub</strong> tab to print an itemized stub.
        </p>
      </div>

      <PaycheckWorkbench
        initialStateCode="TX"
        initialMode="verify"
        urlSearch={urlSearch}
        modeSyncNonce={modeSyncNonce}
        externalTaxYear={taxYear}
        onTaxYearChange={setTaxYear}
      />

      {/* Pay Stub Line-Item Decoder & Top Variance Diagnostics */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] overflow-hidden">
        <div className="bg-[#F7F7F3] border-b border-[#E5E5DF] px-5 py-2.5 font-mono text-[11px] text-[#54585A]">
          [ fig. 01 — pay stub abbreviation decoder &amp; top 6 withholding variance causes ]
        </div>
        <div className="p-5 space-y-4">
          <div className="space-y-1">
            <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
              Pay Stub Line-Item Decoder &amp; Common Variance Causes
            </h2>
            <p className="text-sm text-[#4D5154]">
              Before emailing HR or payroll, cross-check these six line items that explain over 90% of differences between an online estimate and your actual direct deposit.
            </p>
            <p className="sm:hidden font-mono text-[10px] text-[#6B7073] pt-0.5">
              Swipe horizontally →
            </p>
          </div>

          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[540px] text-sm border-collapse">
              <thead>
                <tr className="border-b-2 border-[#0B0D0E] font-mono text-[11px] uppercase tracking-wider text-[#54585A]">
                  <th className="py-2.5 pr-3 text-left font-medium whitespace-nowrap">Stub Code</th>
                  <th className="py-2.5 px-2.5 text-left font-medium whitespace-nowrap">Full Name</th>
                  <th className="py-2.5 pl-2.5 text-left font-medium">Why Your Actual Check May Differ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECE6] text-xs">
                {PAY_STUB_CODES.map((item) => (
                  <tr key={item.code} className="warp-row-hover">
                    <td className="py-3 pr-3 font-mono font-semibold text-[#0B0D0E] whitespace-nowrap">
                      {item.code}
                    </td>
                    <td className="py-3 px-2.5 font-medium text-[#0B0D0E] sm:whitespace-nowrap">
                      {item.meaning}
                    </td>
                    <td className="py-3 pl-2.5 text-[#35393C] leading-relaxed">{item.cause}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Independent Pay Stub Verification FAQ */}
      <section className="bg-white border border-[#D4D4CC] rounded-[4px] p-6 space-y-4">
        <h2 className="font-blueprint text-2xl font-bold text-[#0B0D0E]">
          Frequently Asked Pay Stub Verification Questions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-[#2B3033] leading-relaxed">
          <div className="space-y-2">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              Why does my first paycheck of the year drop after a raise or job switch?
            </h3>
            <p>
              Two January resets hit simultaneously: Social Security (6.2%) restarts from $0 YTD after stopping late the previous year for high earners, and state disability/PFML caps (NY, NJ, MA, WA, OR, CO, CT, RI) reset to $0 YTD. If you changed employers mid-year, the new employer must also restart Social Security withholding from $0 (excess OASDI is refunded on Form 1040 Schedule 3).
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-blueprint text-lg font-bold text-[#0B0D0E]">
              How do I check whether my W-4 will cause a tax bill or refund next April?
            </h3>
            <p>
              Expand the W-4 section above, enter your exact Step 2/3/4 entries, or open our dedicated{' '}
              <a
                href="/w4-calculator/"
                onClick={(e) => handleLink(e, '/w4-calculator/')}
                className="font-medium text-[#0B0D0E] underline underline-offset-4"
              >
                W-4 Withholding Calculator
              </a>{' '}
              to compute exact Step 3 and Step 4(c) entries. You can also check{' '}
              <a
                href="/bonus-tax-calculator/"
                onClick={(e) => handleLink(e, '/bonus-tax-calculator/')}
                className="font-medium text-[#0B0D0E] underline underline-offset-4"
              >
                Bonus Withholding (22% vs. Aggregate)
              </a>{' '}
              or inspect{' '}
              <a
                href="/methodology/"
                onClick={(e) => handleLink(e, '/methodology/')}
                className="font-medium text-[#0B0D0E] underline underline-offset-4"
              >
                2027 IRS Tables
              </a>
              .
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
