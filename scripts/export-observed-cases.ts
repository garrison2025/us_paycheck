import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { evaluateTotalCompOffer } from '../src/lib/calc/compare';
import { calculateContractorVsW2, type ContractorComparisonInput } from '../src/lib/calc/contractor';
import {
  calculateAnnualTaxLiability,
  calculatePayrollWithholding,
} from '../src/lib/calc/engines';
import { createDefaultPaycheckInput } from '../src/lib/calc/helpers';
import {
  calculateBonusWithholding,
  calculateOvertimeDeduction,
  calculateTipDeduction,
} from '../src/lib/calc/obbba';
import { solveNetToGross } from '../src/lib/calc/reverse';
import { getFederalRules } from '../src/lib/tax/federal';
import type { FilingStatus, PayFrequency, StateCode, SupportedTaxYear } from '../src/lib/tax/types';

interface GoldenCase {
  id: string;
  tool: string;
  kind: 'normal' | 'boundary' | 'invalid';
  inputs: Record<string, unknown>;
  expected?: Record<string, unknown>;
  expected_error?: string;
}

interface GoldenCatalog {
  version: number;
  cases: GoldenCase[];
}

function executeCase(tc: GoldenCase): {
  id: string;
  status: 'ok' | 'error';
  outputs?: Record<string, number | string | boolean>;
  error?: string;
} {
  const inp = tc.inputs;

  try {
    switch (tc.tool) {
      case 'paycheck_withholding': {
        const year = Number(inp.taxYear);
        getFederalRules(year);
        const salary = Number(inp.annualSalary);
        if (!Number.isFinite(salary) || salary < 0) {
          throw new Error('NEGATIVE_SALARY');
        }
        const res = calculatePayrollWithholding(
          createDefaultPaycheckInput({
            taxYear: year as SupportedTaxYear,
            payDate: String(inp.payDate ?? `${year}-07-15`),
            stateCode: String(inp.stateCode) as StateCode,
            filingStatus: String(inp.filingStatus) as FilingStatus,
            payFrequency: String(inp.payFrequency) as PayFrequency,
            annualSalary: salary,
            section125Annual: Number(inp.section125Annual ?? 0),
            retirement401k403b: {
              annualContribution: Number(inp.contrib401k ?? 0),
              ytdAmount: 0,
            },
            ytd: {
              singleCheckFicaMode: Boolean(inp.singleCheckFicaMode),
              remainingPayPeriods: 26,
              ytdEmployerSsTaxableWages: Number(inp.ytdSsWages ?? 0),
              ytdEmployerMedicareTaxableWages: Number(inp.ytdMedWages ?? 0),
              ytdEmployerSsWithheld: 0,
              ytdEmployerMedicareWithheld: 0,
              ytdAllEmployersGrossTaxableIncome: 0,
              ytdFedWithheld: 0,
              ytdStateWithheld: 0,
              ytdBonusWages: 0,
            },
          })
        );
        return {
          id: tc.id,
          status: 'ok',
          outputs: {
            grossPeriod: res.grossPeriod,
            socialSecurityPeriod: res.socialSecurityPeriod,
            medicarePeriod: res.medicarePeriod,
            additionalMedicarePeriod: res.additionalMedicarePeriod,
            federalIncomeTaxPeriod: res.federalIncomeTaxPeriod,
            netPayPeriod: res.netPayPeriod,
          },
        };
      }

      case 'paycheck_annual': {
        const year = Number(inp.taxYear);
        getFederalRules(year);
        const salary = Number(inp.annualSalary);
        if (!Number.isFinite(salary) || salary < 0) {
          throw new Error('NEGATIVE_SALARY');
        }
        const res = calculateAnnualTaxLiability(
          createDefaultPaycheckInput({
            taxYear: year as SupportedTaxYear,
            payDate: String(inp.payDate ?? `${year}-07-15`),
            stateCode: String(inp.stateCode) as StateCode,
            filingStatus: String(inp.filingStatus) as FilingStatus,
            annualSalary: salary,
            section125Annual: Number(inp.section125Annual ?? 0),
            retirement401k403b: {
              annualContribution: Number(inp.contrib401k ?? 0),
              ytdAmount: 0,
            },
          })
        );
        return {
          id: tc.id,
          status: 'ok',
          outputs: {
            grossAnnual: res.grossAnnual,
            federalIncomeTaxAnnual: res.federalIncomeTaxAnnual,
            socialSecurityAnnual: res.socialSecurityAnnual,
            stateIncomeTaxAnnual: res.stateIncomeTaxAnnual,
            netPayAnnual: res.netPayAnnual,
          },
        };
      }

      case 'reverse_net_to_gross': {
        const target = Number(inp.targetNetAmount);
        if (!Number.isFinite(target) || target < 0) {
          throw new Error('INVALID_NET_TARGET');
        }
        const year = Number(inp.taxYear) as SupportedTaxYear;
        getFederalRules(year);
        const solved = solveNetToGross({
          baseInput: createDefaultPaycheckInput({
            taxYear: year,
            stateCode: String(inp.stateCode) as StateCode,
            filingStatus: String(inp.filingStatus) as FilingStatus,
            payFrequency: 'biweekly',
            section125Annual: 0,
            retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
          }),
          targetNetAmount: target,
          targetBasis: 'annual',
          engine: 'annual',
        });
        return {
          id: tc.id,
          status: 'ok',
          outputs: {
            requiredGrossAnnual: solved.requiredGrossAnnual,
            roundTripError: solved.roundTripErrorAnnual,
          },
        };
      }

      case 'bonus_withholding': {
        const bonus = Number(inp.bonusAmount);
        if (!Number.isFinite(bonus) || bonus < 0) {
          throw new Error('INVALID_BONUS_AMOUNT');
        }
        const year = Number(inp.taxYear) as SupportedTaxYear;
        getFederalRules(year);
        const res = calculateBonusWithholding({
          taxYear: year,
          payDate: String(inp.payDate ?? `${year}-07-15`),
          stateCode: String(inp.stateCode) as StateCode,
          filingStatus: String(inp.filingStatus) as FilingStatus,
          regularAnnualSalary: Number(inp.regularAnnualSalary ?? 0),
          bonusAmount: bonus,
          ytdBonusWages: Number(inp.ytdBonusWages ?? 0),
          ytdEmployerSsTaxableWages: Number(inp.ytdSsWages ?? 0),
          ytdEmployerMedicareTaxableWages: Number(inp.ytdMedWages ?? 0),
          isSeparatelyStated: Boolean(inp.isSeparatelyStated ?? true),
          hasRegularWageWithholdingInCurrentOrPriorYear: Boolean(
            inp.hasRegularWageWithholding ?? true
          ),
        });
        return {
          id: tc.id,
          status: 'ok',
          outputs: {
            flatFederalWithholding: res.flatFederalWithholding,
            socialSecurityWithholding: res.socialSecurityWithholding,
            netBonusFlat: res.netBonusFlat,
          },
        };
      }

      case 'overtime_obbba': {
        const year = Number(inp.taxYear);
        getFederalRules(year);
        const amt = Number(inp.amountEntered);
        if (!Number.isFinite(amt) || amt < 0) {
          throw new Error('INVALID_OVERTIME_AMOUNT');
        }
        const res = calculateOvertimeDeduction({
          taxYear: year,
          filingStatus: String(inp.filingStatus) as FilingStatus,
          stateCode: String(inp.stateCode) as StateCode,
          magi: Number(inp.magi),
          inputMode: 'box12_tt',
          amountEntered: amt,
          isFlsaSection7Eligible: true,
        });
        return {
          id: tc.id,
          status: 'ok',
          outputs: {
            eligible: res.eligible,
            phaseoutReductionAmount: res.phaseoutReductionAmount,
            allowableFederalDeduction: res.allowableFederalDeduction,
          },
        };
      }

      case 'tip_obbba': {
        const year = Number(inp.taxYear);
        getFederalRules(year);
        const tips = Number(inp.reportedVoluntaryTips);
        if (!Number.isFinite(tips) || tips < 0) {
          throw new Error('INVALID_TIPS_AMOUNT');
        }
        const res = calculateTipDeduction({
          taxYear: year,
          filingStatus: String(inp.filingStatus) as FilingStatus,
          stateCode: String(inp.stateCode) as StateCode,
          magi: Number(inp.magi),
          reportedVoluntaryTips: tips,
          isQualifiedOccupation: true,
          isVoluntaryTipsConfirmed: true,
          isSelfEmployed: Boolean(inp.isSelfEmployed),
          selfEmployedNetBusinessIncome: Number(inp.selfEmployedNetBusinessIncome ?? 0),
        });
        return {
          id: tc.id,
          status: 'ok',
          outputs: {
            eligible: res.eligible,
            phaseoutReductionAmount: res.phaseoutReductionAmount,
            allowableFederalDeduction: res.allowableFederalDeduction,
            ficaTaxOnTips: res.ficaTaxOnTips,
          },
        };
      }

      case 'contractor_vs_w2': {
        const gross1099 = Number(inp.gross1099Annual);
        if (!Number.isFinite(gross1099) || gross1099 < 0) {
          throw new Error('INVALID_1099_REVENUE');
        }
        const year = Number(inp.taxYear) as SupportedTaxYear;
        getFederalRules(year);
        const cInput: ContractorComparisonInput = {
          taxYear: year,
          stateCode: String(inp.stateCode) as StateCode,
          localId: inp.localId ? String(inp.localId) : undefined,
          filingStatus: String(inp.filingStatus) as FilingStatus,
          w2Salary: Number(inp.w2Salary ?? 0),
          w2HealthPremiumAnnual: 0,
          w2Retirement401kAnnual: 0,
          w2EmployerMatchPct: 0,
          gross1099Annual: gross1099,
          businessExpensesAnnual: Number(inp.businessExpensesAnnual ?? 0),
          seHealthInsuranceAnnual: 0,
          solo401kAnnual: Number(inp.solo401kAnnual ?? 0),
          includeQbiDeduction: Boolean(inp.includeQbiDeduction ?? true),
          isSstb: Boolean(inp.isSstb ?? false),
          w2WagesPaidAnnual: Number(inp.w2WagesPaidAnnual ?? 0),
          ubiaPropertyAnnual: Number(inp.ubiaPropertyAnnual ?? 0),
          billableHoursPerYear: 1840,
        };
        const res = calculateContractorVsW2(cInput);
        return {
          id: tc.id,
          status: 'ok',
          outputs: {
            seTaxTotal: res.contractor.seTaxTotal,
            qbiDeduction: res.contractor.qbiDeduction,
            stateIncomeTax: res.contractor.stateIncomeTax,
            localTax: res.contractor.localTax,
          },
        };
      }

      case 'compare_offers': {
        const sal = Number(inp.annualSalary);
        if (!Number.isFinite(sal) || sal < 0) {
          throw new Error('NEGATIVE_SALARY');
        }
        const year = Number(inp.taxYear) as SupportedTaxYear;
        getFederalRules(year);
        const res = evaluateTotalCompOffer(
          {
            id: 'cmp-case',
            label: 'Test Offer',
            workState: String(inp.workState) as StateCode,
            residenceState: String(inp.residenceState) as StateCode,
            isRelocating: Boolean(inp.isRelocating ?? false),
            localId: String(inp.localId ?? `${inp.residenceState}_NONE`),
            workLocalId: inp.workLocalId ? String(inp.workLocalId) : undefined,
            annualSalary: sal,
            annualBonus: Number(inp.annualBonus ?? 0),
            section125Annual: 0,
            contrib401k: 0,
            contrib457b: 0,
            employerMatchPct: 0,
          },
          year,
          String(inp.filingStatus) as FilingStatus
        );
        return {
          id: tc.id,
          status: 'ok',
          outputs: {
            workLocalTaxAnnual: res.combinedResult.crossStateSummary?.workLocalTaxAnnual ?? 0,
            stateIncomeTaxAnnual: res.combinedResult.stateIncomeTaxAnnual,
            totalNetAnnual: res.totalNetCashAnnual,
          },
        };
      }

      default:
        throw new Error(`UNKNOWN_TOOL:${tc.tool}`);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (tc.kind === 'invalid' && /not verified/i.test(msg)) {
      return { id: tc.id, status: 'error', error: 'UNSUPPORTED_TAX_YEAR' };
    }
    return { id: tc.id, status: 'error', error: msg };
  }
}

function main(): void {
  const casesPath = path.resolve(process.cwd(), 'tests/golden-cases.json');
  const outPath = path.resolve(process.cwd(), 'test-artifacts/observed-cases.json');
  const catalog = JSON.parse(fs.readFileSync(casesPath, 'utf8')) as GoldenCatalog;
  const results = catalog.cases.map((tc) => {
    const res = executeCase(tc);
    if (res.status === 'ok' && res.outputs && tc.expected) {
      const filtered: Record<string, number | string | boolean> = {};
      for (const k of Object.keys(tc.expected)) {
        if (k in res.outputs) filtered[k] = res.outputs[k];
      }
      return { id: res.id, status: res.status, outputs: filtered };
    }
    return res;
  });
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(
    outPath,
    JSON.stringify({ version: 1, results }, null, 2) + '\n',
    'utf8'
  );
  console.log(`[golden:export] Wrote ${results.length} observed case results to test-artifacts/observed-cases.json.`);
}

main();
