import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ALL_CANONICAL_PATHS, buildJsonLdGraph, getSeoMetaForRoute, parseRoute } from '../router';
import { checkCrossStateScope, getStateConformity } from '../tax/conformity';
import { getFederalRules } from '../tax/federal';
import {
  LOCAL_TAX_OPTIONS,
  getLocalOptionsForState,
  resolveEffectiveLocalRate,
} from '../tax/locals';
import { getStateDossier } from '../tax/stateDossiers';
import { getAllStates, getStateRules, isStateVerifiedForYear } from '../tax/states';
import type { FilingStatus, PayFrequency, StateCode, SupportedTaxYear } from '../tax/types';
import { computeFederalBracketSlices } from './brackets';
import {
  calculateAnnualTaxLiability,
  calculatePayrollWithholding,
  computeAllowableObbbaDeductions,
} from './engines';
import {
  createDefaultPaycheckInput,
  formatPaycheckSummaryText,
  getPeriodsPerYear,
  round2,
} from './helpers';
import {
  calculateBonusWithholding,
  calculateOvertimeDeduction,
  calculateTipDeduction,
} from './obbba';
import { solveNetToGross } from './reverse';
import { diagnosePaycheckVariance } from './verification';

const TAX_YEARS: SupportedTaxYear[] = [2026, 2027];
const FILING_STATUSES: FilingStatus[] = ['single', 'mfj', 'mfs', 'hoh'];
const PAY_FREQUENCIES: PayFrequency[] = ['weekly', 'biweekly', 'semimonthly', 'monthly', 'annual'];

// ---------------------------------------------------------------------------
// 1. Schema & Rule Metadata Integrity (51 jurisdictions × 2026 & 2027)
// ---------------------------------------------------------------------------
for (const year of TAX_YEARS) {
  const states = getAllStates(year);
  test(`Metadata: exactly 51 jurisdictions (50 states + DC) configured for ${year}`, () => {
    assert.equal(states.length, 51);
  });

  for (const st of states) {
    test(`Schema [${year}] ${st.code} verification metadata & valid defaultLocalId`, () => {
      assert.equal(st.taxYear, year);
      assert.equal(
        st.status,
        isStateVerifiedForYear(st.code, year) ? 'verified' : 'pending'
      );
      assert.match(st.effective_date, /^\d{4}-\d{2}-\d{2}$/);
      assert.match(st.source_url, /^https:\/\//);
      assert.ok(st.summaryNote.length > 20);
      const localOpts = getLocalOptionsForState(st.code);
      assert.ok(
        localOpts.some((opt) => opt.id === st.defaultLocalId),
        `defaultLocalId ${st.defaultLocalId} must exist for ${st.code}`
      );
      const conf = getStateConformity(st.code);
      assert.equal(conf.stateCode, st.code);
      assert.ok(conf.conformitySummary.length > 10);
    });
  }
}

test('Strict year isolation rejects unverified years (2025, 2028) without silent fallback', () => {
  assert.throws(() => getFederalRules(2025), /not verified/i);
  assert.throws(() => getFederalRules(2028), /not verified/i);
});

// ---------------------------------------------------------------------------
// 2. Dual Engine Ledger Conservation across all 18 States × 2026 & 2027 (36 tests)
// ---------------------------------------------------------------------------
for (const year of TAX_YEARS) {
  for (const st of getAllStates(year)) {
    test(`Dual Engine [${year}] ${st.code} ledger conservation & non-negative taxes`, () => {
      const input = createDefaultPaycheckInput({
        taxYear: year,
        payDate: `${year}-07-15`,
        stateCode: st.code,
        localId: st.defaultLocalId,
        annualSalary: 115000,
        section125Annual: 3600,
        retirement401k403b: { annualContribution: 12000, ytdAmount: 0 },
        postTaxDeductionsAnnual: 1200,
      });

      const wh = calculatePayrollWithholding(input);
      const ann = calculateAnnualTaxLiability(input);

      for (const res of [wh, ann]) {
        assert.equal(res.taxYear, year);
        assert.ok(res.federalIncomeTaxAnnual >= 0);
        assert.ok(res.stateIncomeTaxAnnual >= 0);
        assert.ok(res.localTaxAnnual >= 0);
        assert.ok(res.mandatoryProgramsAnnual >= 0);
        assert.ok(res.netPayAnnual > 0 && res.netPayAnnual < res.grossAnnual);

        // Verify exact period accounting ledger identity (within $0.06 rounding across 10 lines)
        const preTaxPeriod =
          res.preTaxSection125Period + res.preTax401kPeriod + res.preTax457bPeriod;
        const recomputedNetPeriod = round2(
          res.grossPeriod -
            preTaxPeriod -
            res.postTaxPeriod -
            res.federalIncomeTaxPeriod -
            res.socialSecurityPeriod -
            res.medicarePeriod -
            res.additionalMedicarePeriod -
            res.stateIncomeTaxPeriod -
            res.localTaxPeriod -
            res.mandatoryProgramsPeriod
        );
        assert.ok(
          Math.abs(recomputedNetPeriod - res.netPayPeriod) <= 0.06,
          `${st.code} ${year} ${res.engine} period net mismatch: ${recomputedNetPeriod} vs ${res.netPayPeriod}`
        );

        if (st.taxType === 'none') {
          assert.equal(res.stateIncomeTaxAnnual, 0);
        } else {
          assert.ok(res.stateIncomeTaxAnnual > 0, `${st.code} should compute positive state tax`);
        }
      }
    });
  }
}

// ---------------------------------------------------------------------------
// 3. 2026 vs 2027 Statutory Rate Progression Checks
// ---------------------------------------------------------------------------
test('2027 statutory updates: IN drops 2.95% -> 2.90%, MO keeps 4.70% top rate with wider $1,392 brackets & $16,600 std ded, WA PFML rises 1.13% -> 1.20%', () => {
  const in26 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({ taxYear: 2026, stateCode: 'IN', annualSalary: 100000 })
  );
  const in27 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({ taxYear: 2027, stateCode: 'IN', annualSalary: 100000 })
  );
  assert.ok(in27.stateIncomeTaxAnnual < in26.stateIncomeTaxAnnual);

  const mo26 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({ taxYear: 2026, stateCode: 'MO', annualSalary: 100000 })
  );
  const mo27 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({ taxYear: 2027, stateCode: 'MO', annualSalary: 100000 })
  );
  assert.ok(mo27.stateIncomeTaxAnnual < mo26.stateIncomeTaxAnnual);

  const wa26 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({ taxYear: 2026, stateCode: 'WA', annualSalary: 100000 })
  );
  const wa27 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({ taxYear: 2027, stateCode: 'WA', annualSalary: 100000 })
  );
  assert.ok(wa27.mandatoryProgramsAnnual > wa26.mandatoryProgramsAnnual);

  const high26 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      annualSalary: 200000,
      section125Annual: 0,
    })
  );
  const high27 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2027,
      stateCode: 'TX',
      annualSalary: 200000,
      section125Annual: 0,
    })
  );
  assert.equal(high26.socialSecurityAnnual, round2(184500 * 0.062));
  assert.equal(high27.socialSecurityAnnual, round2(192300 * 0.062));
});

test('MA 4% Millionaires Surtax applies strictly above threshold ($1,107,750 in 2026)', () => {
  const below = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'MA',
      annualSalary: 1000000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  const above = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'MA',
      annualSalary: 1200000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  const marginalStateTax = above.stateIncomeTaxAnnual - below.stateIncomeTaxAnnual;
  assert.ok(
    marginalStateTax === 13514,
    `Expected $13,514 marginal MA tax with 4% surtax, got ${marginalStateTax}`
  );
});

// ---------------------------------------------------------------------------
// 4. All 4 Filing Statuses × 5 Pay Frequencies (20 tests)
// ---------------------------------------------------------------------------
for (const status of FILING_STATUSES) {
  for (const freq of PAY_FREQUENCIES) {
    test(`Matrix: ${status.toUpperCase()} × ${freq} periods & annual scaling`, () => {
      const input = createDefaultPaycheckInput({
        taxYear: 2026,
        stateCode: 'CA',
        filingStatus: status,
        payFrequency: freq,
        annualSalary: 104000,
      });
      const res = calculatePayrollWithholding(input);
      assert.equal(res.periodsPerYear, getPeriodsPerYear(freq));
      assert.ok(Math.abs(res.grossPeriod * res.periodsPerYear - res.grossAnnual) <= 0.25);
      assert.ok(res.netPayPeriod > 0);
    });
  }
}

// ---------------------------------------------------------------------------
// 5. All Local Tax Jurisdictions (24+ tests covering every option in LOCAL_TAX_OPTIONS)
// ---------------------------------------------------------------------------
for (const opt of LOCAL_TAX_OPTIONS) {
  test(`Local Tax Option: ${opt.id} (${opt.stateCode}) computes cleanly`, () => {
    const input = createDefaultPaycheckInput({
      taxYear: 2026,
      payDate: '2026-07-15',
      stateCode: opt.stateCode,
      localId: opt.id,
      annualSalary: opt.id === 'OR_PORTLAND_METRO' ? 200000 : 100000,
    });
    const res = calculateAnnualTaxLiability(input);
    if (opt.type === 'none') {
      assert.equal(res.localTaxAnnual, 0);
    } else {
      assert.ok(res.localTaxAnnual > 0, `Expected positive local tax for ${opt.id}`);
    }
  });
}

test('Date-versioned Philadelphia Wage Tax transitions on 2026-07-01 for both Resident and Non-Resident', () => {
  const resOpt = LOCAL_TAX_OPTIONS.find((o) => o.id === 'PA_PHILA_RES')!;
  const nonResOpt = LOCAL_TAX_OPTIONS.find((o) => o.id === 'PA_PHILA_NONRES')!;
  assert.equal(resolveEffectiveLocalRate(resOpt, '2026-06-30'), 0.0374);
  assert.equal(resolveEffectiveLocalRate(resOpt, '2026-07-01'), 0.03735);
  assert.equal(resolveEffectiveLocalRate(nonResOpt, '2026-06-30'), 0.0343);
  assert.equal(resolveEffectiveLocalRate(nonResOpt, '2026-07-01'), 0.03425);
});

// ---------------------------------------------------------------------------
// 6. Layer 4 Conformity, Reciprocity & W-4 / Catch-Up / YTD Reconciliation
// ---------------------------------------------------------------------------
test('Layer 4 PA 401(k) non-conformity: 401(k) reduces federal tax but NOT PA state tax', () => {
  const without401k = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      stateCode: 'PA',
      annualSalary: 100000,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  const with401k = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      stateCode: 'PA',
      annualSalary: 100000,
      retirement401k403b: { annualContribution: 20000, ytdAmount: 0 },
    })
  );
  assert.ok(with401k.federalIncomeTaxAnnual < without401k.federalIncomeTaxAnnual);
  assert.equal(with401k.stateIncomeTaxAnnual, without401k.stateIncomeTaxAnnual);
});

test('Layer 4 NJ Section 125 non-conformity: Sec 125 reduces federal/FICA but NOT NJ state tax', () => {
  const noS125 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({ stateCode: 'NJ', annualSalary: 100000, section125Annual: 0 })
  );
  const withS125 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({ stateCode: 'NJ', annualSalary: 100000, section125Annual: 6000 })
  );
  assert.ok(withS125.socialSecurityAnnual < noS125.socialSecurityAnnual);
  assert.equal(withS125.stateIncomeTaxAnnual, noS125.stateIncomeTaxAnnual);
});

test('Layer 4 GA non-conformity vs CO rolling conformity on OBBBA overtime deduction', () => {
  const gaBase = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({ stateCode: 'GA', annualSalary: 100000, obbbaOvertimeDeduction: 0 })
  );
  const gaOt = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      stateCode: 'GA',
      annualSalary: 100000,
      obbbaOvertimeDeduction: 10000,
    })
  );
  assert.equal(gaOt.stateIncomeTaxAnnual, gaBase.stateIncomeTaxAnnual);

  const coBase = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({ stateCode: 'CO', annualSalary: 100000, obbbaOvertimeDeduction: 0 })
  );
  const coOt = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      stateCode: 'CO',
      annualSalary: 100000,
      obbbaOvertimeDeduction: 10000,
    })
  );
  assert.ok(coOt.stateIncomeTaxAnnual < coBase.stateIncomeTaxAnnual);
});

test('Cross-state scope engine resolves reciprocity (PA-NJ) and dual-state credit + convenience rule (NY-NJ)', () => {
  const same = checkCrossStateScope('TX', 'TX', false);
  assert.equal(same.inScope, true);
  assert.equal(same.mode, 'single_state');

  const relocating = checkCrossStateScope('NY', 'TX', true);
  assert.equal(relocating.inScope, true);
  assert.equal(relocating.mode, 'single_state');

  const paNj = checkCrossStateScope('PA', 'NJ', false);
  assert.equal(paNj.inScope, true);
  assert.equal(paNj.mode, 'reciprocity');
  assert.equal(paNj.hasReciprocity, true);
  assert.equal(paNj.reciprocityForm, 'Form REV-419');
  assert.ok(paNj.reciprocityNote && paNj.reciprocityNote.toLowerCase().includes('reciprocity'));

  const nyNj = checkCrossStateScope('NY', 'NJ', false);
  assert.equal(nyNj.inScope, true);
  assert.equal(nyNj.mode, 'dual_state_credit');
  assert.equal(nyNj.hasReciprocity, false);
  assert.equal(nyNj.convenienceRuleApplies, true);
  assert.ok(nyNj.warningMessage && nyNj.warningMessage.length > 20);
});

test('W-4 Step 2, Step 3, Step 4(a), Step 4(b), Step 4(c) all adjust Pub 15-T withholding in expected direction', () => {
  const base = calculatePayrollWithholding(createDefaultPaycheckInput({ annualSalary: 100000 }));
  const step2 = calculatePayrollWithholding(
    createDefaultPaycheckInput({
      annualSalary: 100000,
      w4: {
        step2MultipleJobs: true,
        step3DependentsCredit: 0,
        step4aOtherIncome: 0,
        step4bDeductions: 0,
        step4cExtraWithholdingPerPeriod: 0,
      },
    })
  );
  const step3 = calculatePayrollWithholding(
    createDefaultPaycheckInput({
      annualSalary: 100000,
      w4: {
        step2MultipleJobs: false,
        step3DependentsCredit: 4400,
        step4aOtherIncome: 0,
        step4bDeductions: 0,
        step4cExtraWithholdingPerPeriod: 0,
      },
    })
  );
  const step4a = calculatePayrollWithholding(
    createDefaultPaycheckInput({
      annualSalary: 100000,
      w4: {
        step2MultipleJobs: false,
        step3DependentsCredit: 0,
        step4aOtherIncome: 15000,
        step4bDeductions: 0,
        step4cExtraWithholdingPerPeriod: 0,
      },
    })
  );
  const step4b = calculatePayrollWithholding(
    createDefaultPaycheckInput({
      annualSalary: 100000,
      w4: {
        step2MultipleJobs: false,
        step3DependentsCredit: 0,
        step4aOtherIncome: 0,
        step4bDeductions: 15000,
        step4cExtraWithholdingPerPeriod: 0,
      },
    })
  );
  const step4c = calculatePayrollWithholding(
    createDefaultPaycheckInput({
      annualSalary: 100000,
      w4: {
        step2MultipleJobs: false,
        step3DependentsCredit: 0,
        step4aOtherIncome: 0,
        step4bDeductions: 0,
        step4cExtraWithholdingPerPeriod: 100,
      },
    })
  );

  assert.ok(step2.federalIncomeTaxPeriod > base.federalIncomeTaxPeriod);
  assert.ok(step3.federalIncomeTaxPeriod < base.federalIncomeTaxPeriod);
  assert.ok(step4a.federalIncomeTaxPeriod > base.federalIncomeTaxPeriod);
  assert.ok(step4b.federalIncomeTaxPeriod < base.federalIncomeTaxPeriod);
  assert.equal(round2(step4c.federalIncomeTaxPeriod - base.federalIncomeTaxPeriod), 100);
});

test('Catch-up tiers (age50to59, age60to63, age64plus) enforce 2026 & 2027 IRS statutory caps', () => {
  const age55 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      annualSalary: 200000,
      retirement401k403b: { annualContribution: 35000, ytdAmount: 0, ageBracket: 'age50to59' },
    })
  );
  assert.equal(age55.preTax401kAnnual, 32500); // 24500 + 8000
  assert.ok(age55.retirementLimitWarnings.length > 0);

  const age62 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2027,
      annualSalary: 200000,
      retirement401k403b: { annualContribution: 40000, ytdAmount: 0, ageBracket: 'age60to63' },
    })
  );
  assert.equal(age62.preTax401kAnnual, 37250); // 25500 + 11750

  const age65 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2027,
      annualSalary: 200000,
      retirement401k403b: { annualContribution: 40000, ytdAmount: 0, ageBracket: 'age64plus' },
    })
  );
  assert.equal(age65.preTax401kAnnual, 34000); // 25500 + 8500
});

test('Independent 401(k) and 457(b) pools allow $24,500 + $24,500 = $49,000 in 2026 and $25,500 + $25,500 in 2027', () => {
  const res26 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      annualSalary: 160000,
      retirement401k403b: { annualContribution: 24500, ytdAmount: 0 },
      retirement457b: { annualContribution: 24500, ytdAmount: 0 },
    })
  );
  assert.equal(res26.preTax401kAnnual, 24500);
  assert.equal(res26.preTax457bAnnual, 24500);

  const res27 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2027,
      annualSalary: 160000,
      retirement401k403b: { annualContribution: 25500, ytdAmount: 0 },
      retirement457b: { annualContribution: 25500, ytdAmount: 0 },
    })
  );
  assert.equal(res27.preTax401kAnnual, 25500);
  assert.equal(res27.preTax457bAnnual, 25500);
});

test('Multi-employer YTD reconciliation computes Excess SS Credit and Fed/State refund or due', () => {
  const res = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'CA',
      annualSalary: 150000,
      ytd: {
        remainingPayPeriods: 0,
        ytdEmployerSsTaxableWages: 110000,
        ytdEmployerMedicareTaxableWages: 110000,
        ytdEmployerSsWithheld: 6820,
        ytdEmployerMedicareWithheld: 1595,
        ytdAllEmployersGrossTaxableIncome: 230000,
        ytdFedWithheld: 45000,
        ytdStateWithheld: 14000,
        ytdBonusWages: 0,
      },
    })
  );
  assert.ok(
    res.ytdReconciliation,
    'Expected ytdReconciliation when ytdAllEmployersGrossTaxableIncome > 0'
  );
  assert.ok(res.ytdReconciliation.projectedExcessSsCredit > 0);
  assert.ok(res.ytdReconciliation.estimatedFedRefundOrDue > 0);
});

test('Hourly mode supports both 1.5x and 2.0x overtime multipliers', () => {
  const ot15 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      payMode: 'hourly',
      hourlyRate: 40,
      hoursPerWeek: 40,
      overtimeHoursPerWeek: 10,
      overtimeMultiplier: 1.5,
    })
  );
  const ot20 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      payMode: 'hourly',
      hourlyRate: 40,
      hoursPerWeek: 40,
      overtimeHoursPerWeek: 10,
      overtimeMultiplier: 2.0,
    })
  );
  assert.equal(ot15.grossAnnual, (40 * 40 + 10 * 40 * 1.5) * 52);
  assert.equal(ot20.grossAnnual, (40 * 40 + 10 * 40 * 2.0) * 52);
});

// ---------------------------------------------------------------------------
// 7. OBBBA Overtime, Tips & Bonus Calculators
// ---------------------------------------------------------------------------
test('OBBBA Overtime: 1.5x (÷3), 2.0x (÷4), Box 12 TT direct, FLSA false, MFS, and MAGI phase-out', () => {
  const r15 = calculateOvertimeDeduction({
    taxYear: 2026,
    filingStatus: 'single',
    stateCode: 'GA',
    magi: 100000,
    isFlsaSection7Eligible: true,
    inputMode: 'total_1_5x',
    amountEntered: 15000,
  });
  assert.equal(r15.qualifiedOvertimeHalfPremium, 5000);
  assert.equal(r15.allowableFederalDeduction, 5000);
  assert.equal(r15.stateConforms, false);

  const r20 = calculateOvertimeDeduction({
    taxYear: 2026,
    filingStatus: 'single',
    stateCode: 'CO',
    magi: 100000,
    isFlsaSection7Eligible: true,
    inputMode: 'total_2_0x',
    amountEntered: 20000,
  });
  assert.equal(r20.qualifiedOvertimeHalfPremium, 5000);
  assert.equal(r20.stateConforms, true);

  const rPhase = calculateOvertimeDeduction({
    taxYear: 2026,
    filingStatus: 'single',
    stateCode: 'TX',
    magi: 200000,
    isFlsaSection7Eligible: true,
    inputMode: 'box12_tt',
    amountEntered: 12500,
  });
  assert.equal(rPhase.phaseoutReductionSteps, 50);
  assert.equal(rPhase.allowableFederalDeduction, 7500);

  const rMfs = calculateOvertimeDeduction({
    taxYear: 2026,
    filingStatus: 'mfs',
    stateCode: 'TX',
    magi: 90000,
    isFlsaSection7Eligible: true,
    inputMode: 'box12_tt',
    amountEntered: 5000,
  });
  assert.equal(rMfs.eligible, false);
  assert.equal(rMfs.allowableFederalDeduction, 0);

  const rNoFlsa = calculateOvertimeDeduction({
    taxYear: 2026,
    filingStatus: 'single',
    stateCode: 'TX',
    magi: 90000,
    isFlsaSection7Eligible: false,
    inputMode: 'box12_tt',
    amountEntered: 5000,
  });
  assert.equal(rNoFlsa.eligible, false);
});

test('OBBBA Tips: self-employed net income cap, mandatory service charge rejection, occupation check, FICA intact', () => {
  const se = calculateTipDeduction({
    taxYear: 2026,
    filingStatus: 'single',
    stateCode: 'NV',
    magi: 80000,
    reportedVoluntaryTips: 22000,
    isQualifiedOccupation: true,
    isVoluntaryTipsConfirmed: true,
    isSelfEmployed: true,
    selfEmployedNetBusinessIncome: 14000,
  });
  assert.equal(se.eligible, true);
  assert.equal(se.eligibleTipsAfterBusinessCap, 14000);
  assert.equal(se.allowableFederalDeduction, 14000);
  assert.equal(se.payrollTaxType, 'schedule_se');
  assert.equal(se.ficaTaxOnTips, round2(22000 * 0.9235 * 0.153));

  const autoGrat = calculateTipDeduction({
    taxYear: 2026,
    filingStatus: 'mfj',
    stateCode: 'FL',
    magi: 120000,
    reportedVoluntaryTips: 18000,
    isQualifiedOccupation: true,
    isVoluntaryTipsConfirmed: false,
    isSelfEmployed: false,
    selfEmployedNetBusinessIncome: 0,
  });
  assert.equal(autoGrat.eligible, false);
  assert.equal(autoGrat.allowableFederalDeduction, 0);

  const badOcc = calculateTipDeduction({
    taxYear: 2026,
    filingStatus: 'single',
    stateCode: 'TX',
    magi: 70000,
    reportedVoluntaryTips: 10000,
    isQualifiedOccupation: false,
    isVoluntaryTipsConfirmed: true,
    isSelfEmployed: false,
    selfEmployedNetBusinessIncome: 0,
  });
  assert.equal(badOcc.eligible, false);
});

test('Bonus Tax: $1M 37% tier split and 3 Pub 15 preconditions enforcement', () => {
  const split = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-07-15',
    stateCode: 'TX',
    filingStatus: 'single',
    regularAnnualSalary: 250000,
    bonusAmount: 200000,
    ytdBonusWages: 900000,
    ytdEmployerSsTaxableWages: 200000,
    ytdEmployerMedicareTaxableWages: 200000,
    isSeparatelyStated: true,
    hasRegularWageWithholdingInCurrentOrPriorYear: true,
  });
  assert.equal(split.flatFederalWithholding, 59000);
  assert.equal(split.socialSecurityWithholding, 0);
  assert.equal(split.additionalMedicareWithholding, round2(200000 * 0.009));

  const mustAgg = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-07-15',
    stateCode: 'TX',
    filingStatus: 'single',
    regularAnnualSalary: 100000,
    bonusAmount: 10000,
    ytdBonusWages: 0,
    ytdEmployerSsTaxableWages: 50000,
    ytdEmployerMedicareTaxableWages: 50000,
    isSeparatelyStated: false,
    hasRegularWageWithholdingInCurrentOrPriorYear: false,
  });
  assert.equal(mustAgg.flatMethodEligible, false);
  assert.equal(mustAgg.recommendedMethod, 'aggregate');
  assert.equal(mustAgg.preconditionAlerts.length, 2);
});

// ---------------------------------------------------------------------------
// 8. Net-to-Gross Reverse Solver (< $1 error across states & engines) (6 tests)
// ---------------------------------------------------------------------------
const REVERSE_CASES: Array<{
  state: StateCode;
  localId?: string;
  freq: PayFrequency;
  engine: 'annual' | 'withholding';
  target: number;
  basis: 'annual' | 'period';
}> = [
  { state: 'TX', freq: 'biweekly', engine: 'annual', target: 85000, basis: 'annual' },
  { state: 'CA', freq: 'biweekly', engine: 'annual', target: 3200, basis: 'period' },
  { state: 'NY', localId: 'NY_NYC', freq: 'semimonthly', engine: 'withholding', target: 4500, basis: 'period' },
  { state: 'PA', localId: 'PA_PHILA_RES', freq: 'biweekly', engine: 'annual', target: 70000, basis: 'annual' },
  { state: 'WA', freq: 'monthly', engine: 'withholding', target: 9000, basis: 'period' },
  { state: 'MD', localId: 'MD_MONTGOMERY', freq: 'weekly', engine: 'annual', target: 1500, basis: 'period' },
];

for (const rc of REVERSE_CASES) {
  test(`Reverse Solver: ${rc.state} (${rc.localId ?? 'default'}) ${rc.engine} ${rc.freq} round-trip < $1`, () => {
    const res = solveNetToGross({
      baseInput: createDefaultPaycheckInput({
        taxYear: 2026,
        stateCode: rc.state,
        localId: rc.localId,
        payFrequency: rc.freq,
        section125Annual: 2400,
        retirement401k403b: { annualContribution: 10000, ytdAmount: 0 },
      }),
      targetNetAmount: rc.target,
      targetBasis: rc.basis,
      engine: rc.engine,
    });
    assert.ok(res.roundTripErrorAnnual < 1, `Annual error ${res.roundTripErrorAnnual} >= $1`);
    assert.ok(res.roundTripErrorPeriod < 0.25, `Period error ${res.roundTripErrorPeriod} >= $0.25`);
  });
}

// ---------------------------------------------------------------------------
// 9. Paycheck Verification Diagnostic Engine (2 tests)
// ---------------------------------------------------------------------------
test('Verify Diagnostic: exact match returns Within Rounding Tolerance', () => {
  const input = createDefaultPaycheckInput({ stateCode: 'TX', annualSalary: 95000 });
  const expected = calculatePayrollWithholding(input);
  const diag = diagnosePaycheckVariance({
    actualNetPayPeriod: expected.netPayPeriod + 0.4,
    expectedResult: expected,
    paycheckInput: input,
    confirmedW4Details: true,
    confirmedPreTaxTypes: true,
    confirmedYtdWages: true,
    includesBonusOrCommission: false,
    isMultiStateOrReciprocity: false,
  });
  assert.equal(diag.statusLabel, 'Within Rounding Tolerance');
  assert.equal(diag.completenessPercent, 100);
  assert.equal(diag.missingInputs.length, 0);
});

test('Verify Diagnostic: incomplete inputs flag Variance Pending Verification & missingInputs (never Employer Error)', () => {
  const input = createDefaultPaycheckInput({
    stateCode: 'NY',
    localId: 'NY_NONE',
    annualSalary: 110000,
  });
  const expected = calculatePayrollWithholding(input);
  const diag = diagnosePaycheckVariance({
    actualNetPayPeriod: expected.netPayPeriod - 140,
    expectedResult: expected,
    paycheckInput: input,
    confirmedW4Details: false,
    confirmedPreTaxTypes: false,
    confirmedYtdWages: false,
    includesBonusOrCommission: false,
    isMultiStateOrReciprocity: true,
  });
  assert.equal(diag.statusLabel, 'Variance Pending Verification');
  assert.equal(diag.ruleCoverage, 'Multi-State Reciprocity / Credit Mode');
  assert.equal(diag.missingInputs.length, 3);
  assert.ok(diag.candidateCauses.some((c) => c.id === 'local_tax_omitted'));
  assert.ok(diag.candidateCauses.some((c) => c.id === 'multi_state'));
  assert.ok(!diag.summaryStatement.toLowerCase().includes('employer error'));
});

// ---------------------------------------------------------------------------
// 10. All 66 Canonical Routes, SEO Metadata & Static sitemap.xml Parity
// ---------------------------------------------------------------------------
test('Router exports exactly 66 canonical routes matching static public/sitemap.xml', () => {
  assert.equal(ALL_CANONICAL_PATHS.length, 66);
  const sitemapXml = fs.readFileSync(path.resolve(process.cwd(), 'public/sitemap.xml'), 'utf8');
  for (const routePath of ALL_CANONICAL_PATHS) {
    assert.ok(
      sitemapXml.includes(`<loc>https://uspaycheckstudio.com${routePath}</loc>`),
      `sitemap.xml missing ${routePath}`
    );
  }
});

for (const routePath of ALL_CANONICAL_PATHS) {
  test(`Route & SEO [${routePath}] resolves cleanly with SERP-safe title, description, breadcrumbs & JSON-LD`, () => {
    const parsed = parseRoute(routePath);
    const meta = getSeoMetaForRoute(parsed);
    assert.equal(meta.canonicalPath, routePath);
    assert.ok(
      meta.title.length >= 45 && meta.title.length <= 60,
      `Title length out of SERP range (45–60) for ${routePath}: ${meta.title.length} chars ("${meta.title}")`
    );
    assert.ok(
      meta.description.length >= 120 && meta.description.length <= 162,
      `Description length out of SERP range (120–162) for ${routePath}: ${meta.description.length} chars`
    );
    assert.ok(meta.breadcrumbs.length >= 1);

    const graph = buildJsonLdGraph(parsed, 'https://uspaycheckstudio.com');
    const serialized = JSON.stringify(graph);
    assert.ok(serialized.includes('"@type":"WebApplication"'));
    assert.ok(serialized.includes('"@type":"BreadcrumbList"'));
    assert.ok(!serialized.includes('"@type":"FAQPage"'));
    const webApp = graph['@graph'][0] as { name: string; alternateName?: string[]; featureList?: string[] };
    assert.notEqual(webApp.name, 'US Paycheck Studio', `${routePath} WebApplication.name should be route-specific`);
    assert.ok(Array.isArray(webApp.alternateName) && webApp.alternateName.length >= 1);
    assert.ok(Array.isArray(webApp.featureList) && webApp.featureList.length >= 1);
  });
}

// ---------------------------------------------------------------------------
// 11. Semrush High-Value SEO Keywords, YTD FICA Audit & Workbench OBBBA Tests
// ---------------------------------------------------------------------------
test('SEO Metadata covers V1.3 Semrush priority keywords across Home, all 50 states + DC, Overtime, Tips, Bonus, Compare & Methodology', () => {
  const home = getSeoMetaForRoute(parseRoute('/'));
  assert.ok(home.title.toLowerCase().includes('us paycheck calculator'));
  assert.ok(home.title.toLowerCase().includes('salary & hourly'));
  assert.ok(home.description.toLowerCase().includes('take-home pay'));

  const ga = getSeoMetaForRoute(parseRoute('/paycheck-calculator/georgia/'));
  assert.ok(`${ga.title} ${ga.description}`.toLowerCase().includes('paycheck estimator ga'));
  assert.ok(ga.title.toLowerCase().includes('georgia paycheck calculator'));

  const il = getSeoMetaForRoute(parseRoute('/paycheck-calculator/illinois/'));
  assert.ok(`${il.title} ${il.description}`.toLowerCase().includes('paycheck estimator illinois'));
  assert.ok(il.title.toLowerCase().includes('illinois paycheck calculator'));

  const nc = getSeoMetaForRoute(parseRoute('/paycheck-calculator/north-carolina/'));
  assert.ok(nc.title.toLowerCase().includes('nc paycheck calculator'));
  assert.match(nc.title, /3\.49%/);

  const nj = getSeoMetaForRoute(parseRoute('/paycheck-calculator/new-jersey/'));
  assert.ok(nj.title.toLowerCase().includes('nj paycheck calculator'));
  assert.ok(`${nj.title} ${nj.description}`.toLowerCase().includes('new jersey pay stub calculator'));

  const pa = getSeoMetaForRoute(parseRoute('/paycheck-calculator/pennsylvania/'));
  assert.ok(pa.title.toLowerCase().includes('pa paycheck calculator'));
  assert.ok(pa.title.toLowerCase().includes('philadelphia'));

  const ny = getSeoMetaForRoute(parseRoute('/paycheck-calculator/new-york/'));
  assert.ok(ny.title.toLowerCase().includes('nyc paycheck calculator'));
  assert.ok(ny.title.toLowerCase().includes('pay stub calculator ny'));
  assert.ok(ny.description.toLowerCase().includes('new york paycheck calculator'));

  const ot = getSeoMetaForRoute(parseRoute('/overtime-tax-calculator/'));
  assert.ok(ot.title.toLowerCase().includes('overtime tax calculator'));
  assert.ok(ot.title.toLowerCase().includes('no tax on overtime'));

  const tips = getSeoMetaForRoute(parseRoute('/tip-tax-calculator/'));
  assert.ok(tips.title.toLowerCase().includes('no tax on tips calculator'));

  const bonus = getSeoMetaForRoute(parseRoute('/bonus-tax-calculator/'));
  assert.ok(bonus.title.toLowerCase().includes('bonus tax calculator'));
  assert.ok(bonus.title.toLowerCase().includes('22% flat'));

  const cmp = getSeoMetaForRoute(parseRoute('/compare/'));
  assert.ok(cmp.title.toLowerCase().includes('relocation salary calculator'));

  const meth = getSeoMetaForRoute(parseRoute('/methodology/'));
  assert.ok(meth.title.toLowerCase().includes('federal tax brackets'));
  assert.ok(meth.title.toLowerCase().includes('irs pub 15-t'));

  const stateSpecificHooks: Record<string, string> = {
    TX: '0% tx',
    CA: 'ca sdi',
    FL: '0% fl',
    VA: '2%–5.75%',
    WA: 'wa pfml',
    IN: 'county',
    CO: 'famli',
    MD: 'county',
    AZ: 'A-4'.toLowerCase(),
    MA: 'ma pfml',
    MO: 'kansas city',
    NV: '0% nv',
  };

  const seenDescs = new Set<string>();
  for (const st of getAllStates(2027)) {
    const m = getSeoMetaForRoute(parseRoute(`/paycheck-calculator/${st.slug}/`));
    const combined = `${m.title} ${m.description}`.toLowerCase();
    assert.ok(
      combined.includes('salary & hourly') || combined.includes('salary and hourly'),
      `${st.code} missing Salary & Hourly SEO coverage`
    );
    assert.ok(
      combined.includes('take-home pay'),
      `${st.code} missing take-home pay keyword coverage`
    );
    assert.ok(
      m.description.length >= 120 && m.description.length <= 162,
      `${st.code} description length ${m.description.length} outside 120–162`
    );
    assert.ok(!seenDescs.has(m.description), `${st.code} duplicate meta description`);
    seenDescs.add(m.description);
    assert.ok(
      !m.description.includes('Compare federal withholding, FICA and'),
      `${st.code} must use bespoke dossier meta description, not cloned template`
    );
    if (st.status !== 'verified') {
      assert.ok(
        !m.description.includes('2027'),
        `Pending state ${st.code} meta description must not claim 2027 take-home pay`
      );
    }
    const hook = stateSpecificHooks[st.code];
    if (hook) {
      assert.ok(combined.includes(hook), `${st.code} missing state differentiator keyword "${hook}"`);
    }
  }

  for (const code of ['CA', 'NJ'] as const) {
    const res = calculateAnnualTaxLiability(
      createDefaultPaycheckInput({
        taxYear: 2027,
        stateCode: code,
        annualSalary: 120000,
        hsaAnnual: 3000,
      })
    );
    for (const note of res.conformityNotes) {
      assert.ok(!note.includes('.).'), `${code} HSA conformity note must not have double period: ${note}`);
    }
  }
});

test('Withholding Engine computes ytdFicaAudit against 2026 ($11,439) & 2027 ($11,922.60) SS caps', () => {
  const zeroYtd = calculatePayrollWithholding(
    createDefaultPaycheckInput({ taxYear: 2026, stateCode: 'TX', annualSalary: 130000 })
  );
  assert.equal(zeroYtd.ytdFicaAudit, undefined);

  const res2026 = calculatePayrollWithholding(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      annualSalary: 130000,
      payFrequency: 'biweekly',
      ytd: {
        ytdEmployerSsTaxableWages: 160000,
        ytdEmployerMedicareTaxableWages: 160000,
        ytdEmployerSsWithheld: 10000,
        ytdEmployerMedicareWithheld: 2320,
        ytdAllEmployersGrossTaxableIncome: 0,
        ytdFedWithheld: 0,
        ytdStateWithheld: 0,
        ytdBonusWages: 0,
      },
    })
  );
  assert.ok(res2026.ytdFicaAudit);
  assert.equal(res2026.ytdFicaAudit.statutoryAnnualSsMax, 11439);
  assert.equal(
    res2026.ytdFicaAudit.projectedTotalSsWithheld,
    round2(10000 + res2026.socialSecurityPeriod)
  );
  assert.equal(
    res2026.ytdFicaAudit.remainingSsTaxRoom,
    round2(11439 - (10000 + res2026.socialSecurityPeriod))
  );
  assert.equal(
    res2026.ytdFicaAudit.projectedTotalMedicareWithheld,
    round2(2320 + res2026.medicarePeriod + res2026.additionalMedicarePeriod)
  );

  const res2027 = calculatePayrollWithholding(
    createDefaultPaycheckInput({
      taxYear: 2027,
      payDate: '2027-06-15',
      stateCode: 'TX',
      annualSalary: 130000,
      ytd: {
        ytdEmployerSsTaxableWages: 150000,
        ytdEmployerMedicareTaxableWages: 150000,
        ytdEmployerSsWithheld: 9300,
        ytdEmployerMedicareWithheld: 2175,
        ytdAllEmployersGrossTaxableIncome: 0,
        ytdFedWithheld: 0,
        ytdStateWithheld: 0,
        ytdBonusWages: 0,
      },
    })
  );
  assert.ok(res2027.ytdFicaAudit);
  assert.equal(res2027.ytdFicaAudit.statutoryAnnualSsMax, 11922.6);
});

test('Workbench Annual Engine applies OBBBA Overtime + Tip deductions to Federal & conforming CO, not GA or FICA', () => {
  const gaBase = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({ taxYear: 2026, stateCode: 'GA', annualSalary: 95000 })
  );
  const gaObbba = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'GA',
      annualSalary: 95000,
      obbbaOvertimeDeduction: 5000,
      obbbaTipDeduction: 3000,
    })
  );
  assert.ok(gaObbba.federalIncomeTaxAnnual < gaBase.federalIncomeTaxAnnual);
  assert.equal(gaObbba.stateIncomeTaxAnnual, gaBase.stateIncomeTaxAnnual);
  assert.equal(gaObbba.socialSecurityAnnual, gaBase.socialSecurityAnnual);
  assert.equal(gaObbba.medicareAnnual, gaBase.medicareAnnual);

  const coBase = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({ taxYear: 2026, stateCode: 'CO', annualSalary: 95000 })
  );
  const coObbba = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'CO',
      annualSalary: 95000,
      obbbaOvertimeDeduction: 5000,
      obbbaTipDeduction: 3000,
    })
  );
  assert.ok(coObbba.federalIncomeTaxAnnual < coBase.federalIncomeTaxAnnual);
  assert.ok(coObbba.stateIncomeTaxAnnual < coBase.stateIncomeTaxAnnual);
  assert.equal(coObbba.socialSecurityAnnual, coBase.socialSecurityAnnual);
});

test('PA Local Services Tax ($52 LST) honors statutory $12,000 low-income exemption and $0 salary floor', () => {
  const paZero = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'PA',
      localId: 'PA_EIT_LST',
      annualSalary: 0,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  assert.equal(paZero.localTaxAnnual, 0);
  assert.equal(paZero.netPayAnnual, 0);

  const paLow = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'PA',
      localId: 'PA_EIT_LST',
      annualSalary: 10000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  // 1% PA EIT on $10,000 = $100, no $52 LST below $12,000
  assert.equal(paLow.localTaxAnnual, 100);

  const paAbove = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'PA',
      localId: 'PA_EIT_LST',
      annualSalary: 50000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  // 1% PA EIT ($500) + $52 LST = $552
  assert.equal(paAbove.localTaxAnnual, 552);
});

test('High-income Period-basis Net-to-Gross (above SS cap) hits exact per-paycheck target (<$0.05 error)', () => {
  const solved = solveNetToGross({
    baseInput: createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'CA',
      payFrequency: 'biweekly',
    }),
    targetNetAmount: 8000,
    targetBasis: 'period',
    engine: 'withholding',
  });
  assert.ok(
    solved.roundTripErrorPeriod < 0.05,
    `Expected period round-trip error < $0.05, got ${solved.roundTripErrorPeriod}`
  );
});

test('Zero salary clamps default Section 125 and 401(k) deferrals to $0 (never negative net pay)', () => {
  const input = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'PA',
    localId: 'PA_EIT_LST',
    annualSalary: 0,
  });
  const wh = calculatePayrollWithholding(input);
  const ann = calculateAnnualTaxLiability(input);
  assert.equal(wh.preTax401kAnnual, 0);
  assert.equal(wh.netPayAnnual, 0);
  assert.equal(wh.netPayPeriod, 0);
  assert.equal(ann.preTax401kAnnual, 0);
  assert.equal(ann.netPayAnnual, 0);
  assert.equal(ann.netPayPeriod, 0);
});

test('Excessive post-tax deductions clamp to remaining disposable pay (never negative net pay)', () => {
  const input = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'CA',
    annualSalary: 120000,
    postTaxDeductionsAnnual: 200000,
  });
  const wh = calculatePayrollWithholding(input);
  const ann = calculateAnnualTaxLiability(input);
  assert.equal(wh.netPayAnnual, 0);
  assert.equal(wh.netPayPeriod, 0);
  assert.ok(wh.postTaxAnnual > 0 && wh.postTaxAnnual < 120000);
  assert.equal(ann.netPayAnnual, 0);
  assert.equal(ann.netPayPeriod, 0);
  assert.ok(ann.postTaxAnnual > 0 && ann.postTaxAnnual < 120000);
});

test('Bonus Tax stacks marginal annual federal & MA millionaire surtax on top of regularSalary + ytdBonusWages', () => {
  const maHigh = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-07-15',
    stateCode: 'MA',
    filingStatus: 'single',
    regularAnnualSalary: 400000,
    bonusAmount: 300000,
    ytdBonusWages: 900000,
    ytdEmployerSsTaxableWages: 200000,
    ytdEmployerMedicareTaxableWages: 900000,
    isSeparatelyStated: true,
    hasRegularWageWithholdingInCurrentOrPriorYear: true,
  });
  // Total income before bonus = $1.3M (already > 37% fed threshold & > MA $1M surtax threshold)
  // Marginal federal = 37% of $300k = $111,000; Marginal MA = (5% + 4% surtax) of $300k = $27,000
  assert.equal(maHigh.annualActualFederalTaxImpact, 111000);
  assert.equal(maHigh.stateAndLocalWithholding, 27000);
});

test('W-4 Step 4(c) extreme extra withholding caps at remaining paycheck wages (never > 100% effective tax rate)', () => {
  const res = calculatePayrollWithholding(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'CA',
      annualSalary: 120000,
      w4: {
        step2MultipleJobs: false,
        step3DependentsCredit: 0,
        step4aOtherIncome: 0,
        step4bDeductions: 0,
        step4cExtraWithholdingPerPeriod: 50000,
      },
    })
  );
  assert.equal(res.netPayPeriod, 0);
  assert.ok(res.effectiveTaxRate <= 1, `Expected effectiveTaxRate <= 1, got ${res.effectiveTaxRate}`);
});

test('Federal bracket chart helper mirrors IRS Pub 15-T Step 2 half-width brackets & standard deduction', () => {
  const input = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'CA',
    filingStatus: 'single',
    annualSalary: 120000,
    w4: {
      step2MultipleJobs: true,
      step3DependentsCredit: 0,
      step4aOtherIncome: 0,
      step4bDeductions: 0,
      step4cExtraWithholdingPerPeriod: 0,
    },
  });
  const wh = calculatePayrollWithholding(input);
  const full = computeFederalBracketSlices(2026, 'single', 120000 - 16100, false);
  const half = computeFederalBracketSlices(2026, 'single', 120000 - 8050, true);
  assert.equal(full.marginalRate, 0.22);
  assert.equal(half.isStep2HalfWidth, true);
  assert.equal(half.standardDeduction, 8050);
  assert.equal(half.marginalRate, 0.32);
  assert.equal(half.marginalRate, wh.marginalFederalRate);
});

test('Verify pay stub FICA variance hint uses capped preTax401kAnnual rather than raw uncapped input', () => {
  const input = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'CA',
    annualSalary: 0,
    retirement401k403b: { annualContribution: 20000, ytdAmount: 0 },
  });
  const expectedResult = calculatePayrollWithholding(input);
  const diag = diagnosePaycheckVariance({
    expectedResult,
    paycheckInput: input,
    actualNetPayPeriod: 500,
    confirmedW4Details: true,
    confirmedPreTaxTypes: false,
    confirmedYtdWages: true,
    includesBonusOrCommission: false,
    isMultiStateOrReciprocity: false,
  });
  const sec125Cause = diag.candidateCauses.find((c) => c.id === 'sec125_vs_401k');
  assert.ok(sec125Cause);
  assert.equal(sec125Cause.estimatedImpactHint, undefined);
});

test('2027 Federal Rev. Proc. 2026-35 & all 18 core states (33/51 total) are verified with exact statutory rules', () => {
  const fed27 = getFederalRules(2027);
  for (const fs of ['single', 'mfs', 'hoh'] as const) {
    assert.equal(fed27.brackets[fs].find((b) => b.rate === 0.32)?.max, 264550);
    assert.equal(fed27.brackets[fs].find((b) => b.rate === 0.35)?.min, 264550);
  }

  const verified27 = getAllStates(2027).filter((s) => s.status === 'verified');
  assert.equal(verified27.length, 33);

  // CO 2027 Amendment 87 progressive brackets & 0.43% FAMLI
  const co27 = getStateRules('CO', 2027);
  assert.equal(co27.taxType, 'progressive');
  assert.equal(co27.mandatoryPrograms[0].employeeRate, 0.0043);
  assert.equal(co27.mandatoryPrograms[0].wageCap, 192300);
  const coLow = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({ taxYear: 2027, stateCode: 'CO', annualSalary: 36600, section125Annual: 0, retirement401k403b: { annualContribution: 0, ytdAmount: 0 } })
  );
  assert.equal(coLow.stateIncomeTaxAnnual, round2(20000 * 0.037));

  // NY 2027 lowered bottom brackets, mfs/hoh upper tiers, and 0.452% PFL ($451.81 cap)
  const ny27 = getStateRules('NY', 2027);
  assert.equal(ny27.brackets?.single[0].rate, 0.038);
  assert.equal(ny27.brackets?.mfs.length, 9);
  assert.equal(ny27.brackets?.hoh.length, 9);
  assert.equal(ny27.mandatoryPrograms[0].employeeRate, 0.00452);
  assert.equal(ny27.mandatoryPrograms[0].annualMaxWithholding, 451.81);

  // NJ 2026 & 2027 FLI/TDI/UI official rates
  const nj26 = getStateRules('NJ', 2026);
  const nj27 = getStateRules('NJ', 2027);
  assert.equal(nj26.mandatoryPrograms.find((p) => p.id === 'NJ_FLI')?.employeeRate, 0.0023);
  assert.equal(nj26.mandatoryPrograms.find((p) => p.id === 'NJ_TDI')?.employeeRate, 0.0019);
  assert.equal(nj26.mandatoryPrograms.find((p) => p.id === 'NJ_UI')?.wageCap, 44800);
  assert.equal(nj27.mandatoryPrograms.find((p) => p.id === 'NJ_FLI')?.employeeRate, 0.0024);
  assert.equal(nj27.mandatoryPrograms.find((p) => p.id === 'NJ_TDI')?.employeeRate, 0.0024);
  assert.equal(nj27.mandatoryPrograms.find((p) => p.id === 'NJ_UI')?.wageCap, 46400);

  // MD 2026 & 2027 HB 352 flat std ded, 6.25%/6.50% brackets, and MD FAMLI (2027 only)
  const md26 = getStateRules('MD', 2026);
  const md27 = getStateRules('MD', 2027);
  assert.equal(md26.standardDeduction.single, 3350);
  assert.equal(md26.standardDeduction.mfj, 6700);
  assert.equal(md26.brackets?.single[md26.brackets.single.length - 1].rate, 0.065);
  assert.equal(md26.mandatoryPrograms.length, 0);
  assert.equal(md27.standardDeduction.single, 3350);
  assert.equal(md27.standardDeduction.mfj, 6700);
  assert.equal(md27.brackets?.single[md27.brackets.single.length - 1].rate, 0.065);
  assert.equal(md27.mandatoryPrograms[0].id, 'MD_FAMLI');
  assert.equal(md27.mandatoryPrograms[0].employeeRate, 0.0045);

  // MA 2027 surtax threshold & PFML reallocation; CA 2027 EDD Method B & 1.40% SDI
  const ma27 = getStateRules('MA', 2027);
  assert.equal(ma27.surtax?.threshold, 1143700);
  assert.match(ma27.mandatoryPrograms[0].description, /0\.28% Family \+ 0\.18% Medical/);
  const ca27 = getStateRules('CA', 2027);
  assert.equal(ca27.standardDeduction.single, 5900);
  assert.equal(ca27.personalExemptionCredit?.single, 158);
  assert.equal(ca27.mandatoryPrograms[0].employeeRate, 0.014);

  // GA 2027 official guide; MO 2027 4.70% & $1,392 steps; PA 2027 defaultLocalId
  assert.equal(getStateRules('GA', 2027).flatRate, 0.0499);
  assert.equal(getStateRules('MO', 2027).brackets?.single[0].max, 1392);
  assert.equal(getStateRules('MO', 2027).brackets?.single[7].rate, 0.047);
  assert.equal(getStateRules('PA', 2027).defaultLocalId, 'PA_PHILA_RES');

  // Privacy regression: Overtime & Tips workbench links use hash fragments, never /?y=
  const otTipsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/views/OvertimeTipsPages.tsx'),
    'utf8'
  );
  assert.ok(!otTipsSrc.includes('`/?y='), 'OvertimeTipsPages must not pass scenario params in query string');
  assert.ok(otTipsSrc.includes('scenarioFragment('));
});

test('NJ FLI/TDI and NY PFL mandatory insurance enforce annualMaxWithholding cap when YTD wages > 0', () => {
  const njRules = getStateRules('NJ', 2026);
  const njRes = calculatePayrollWithholding(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'NJ',
      payFrequency: 'biweekly',
      annualSalary: 260000, // $10,000/period
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      ytd: {
        ytdEmployerSsTaxableWages: 100000,
        ytdEmployerMedicareTaxableWages: 100000,
        ytdEmployerSsWithheld: 6200,
        ytdEmployerMedicareWithheld: 1450,
        ytdAllEmployersGrossTaxableIncome: 100000,
        ytdFedWithheld: 0,
        ytdStateWithheld: 0,
        ytdBonusWages: 0,
      },
    })
  );
  for (const prog of njRes.mandatoryPrograms) {
    const rule = njRules.mandatoryPrograms.find((r) => r.id === prog.id);
    assert.ok(prog.periodAmount >= 0 && prog.periodAmount <= prog.annualAmount + 0.01);
    if (rule?.annualMaxWithholding !== null && rule?.annualMaxWithholding !== undefined) {
      assert.ok(
        prog.annualAmount <= rule.annualMaxWithholding + 0.01,
        `${prog.id} annualAmount ${prog.annualAmount} exceeded cap ${rule.annualMaxWithholding}`
      );
    }
  }

  // NY PFL with YTD near wage cap must strictly honor annualMaxWithholding
  const nyRules = getStateRules('NY', 2026);
  const nyPflRule = nyRules.mandatoryPrograms.find((r) => r.id === 'NY_PFL')!;
  const nyRes = calculatePayrollWithholding(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'NY',
      payFrequency: 'biweekly',
      annualSalary: 260000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      ytd: {
        ytdEmployerSsTaxableWages: 90000,
        ytdEmployerMedicareTaxableWages: 90000,
        ytdEmployerSsWithheld: 5580,
        ytdEmployerMedicareWithheld: 1305,
        ytdAllEmployersGrossTaxableIncome: 90000,
        ytdFedWithheld: 0,
        ytdStateWithheld: 0,
        ytdBonusWages: 0,
      },
    })
  );
  const nyPfl = nyRes.mandatoryPrograms.find((p) => p.id === 'NY_PFL')!;
  assert.ok(nyPfl.annualAmount <= (nyPflRule.annualMaxWithholding ?? Infinity) + 0.01);
  assert.ok(nyPfl.periodAmount <= (nyPflRule.annualMaxWithholding ?? Infinity) + 0.01);
});

test('YTD=0 high-income Pub 15-T withholding uses consistent full-year per-period SS averaging', () => {
  const res = calculatePayrollWithholding(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      payFrequency: 'biweekly',
      annualSalary: 260000, // above $184,500 SS cap
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  assert.equal(res.socialSecurityAnnual, 11439);
  assert.equal(res.socialSecurityPeriod, round2(11439 / 26));
  assert.ok(Math.abs(res.netPayPeriod * 26 - res.netPayAnnual) <= 0.5);
});

test('YTD reconciliation returns $0 excess SS credit for single employer above cap and honors W-4 Step 4(c) in projected remaining withholding', () => {
  const singleEmp = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      payFrequency: 'biweekly',
      annualSalary: 250000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      ytd: {
        ytdEmployerSsTaxableWages: 200000,
        ytdEmployerMedicareTaxableWages: 200000,
        ytdEmployerSsWithheld: 11439,
        ytdEmployerMedicareWithheld: 2900,
        ytdAllEmployersGrossTaxableIncome: 200000,
        remainingPayPeriods: 5,
        ytdFedWithheld: 40000,
        ytdStateWithheld: 0,
        ytdBonusWages: 0,
      },
    })
  );
  assert.ok(singleEmp.ytdReconciliation);
  assert.equal(singleEmp.ytdReconciliation.projectedExcessSsCredit, 0);

  const withExtra4c = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      payFrequency: 'biweekly',
      annualSalary: 250000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      w4: {
        step2MultipleJobs: false,
        step3DependentsCredit: 0,
        step4aOtherIncome: 0,
        step4bDeductions: 0,
        step4cExtraWithholdingPerPeriod: 500,
      },
      ytd: {
        ytdEmployerSsTaxableWages: 200000,
        ytdEmployerMedicareTaxableWages: 200000,
        ytdEmployerSsWithheld: 11439,
        ytdEmployerMedicareWithheld: 2900,
        ytdAllEmployersGrossTaxableIncome: 200000,
        remainingPayPeriods: 5,
        ytdFedWithheld: 40000,
        ytdStateWithheld: 0,
        ytdBonusWages: 0,
      },
    })
  );
  assert.ok(withExtra4c.ytdReconciliation);
  assert.equal(
    round2(
      withExtra4c.ytdReconciliation.estimatedFedRefundOrDue -
        singleEmp.ytdReconciliation.estimatedFedRefundOrDue
    ),
    2500
  );
});

test('OBBBA Overtime and Tips marginal FICA respects SS wage cap and Additional Medicare (+0.9%) at high MAGI', () => {
  const highMagiOt = calculateOvertimeDeduction({
    taxYear: 2026,
    filingStatus: 'single',
    stateCode: 'TX',
    magi: 260000, // entirely above $184,500 SS cap and $200,000 Addl Medicare threshold
    isFlsaSection7Eligible: true,
    inputMode: 'total_1_5x',
    amountEntered: 15000,
  });
  // Above both SS cap ($184.5K) and Addl Medicare ($200K): marginal FICA = 1.45% + 0.90% = 2.35%
  assert.equal(highMagiOt.ficaTaxOnOvertime, round2(15000 * 0.0235));

  const highMagiTips = calculateTipDeduction({
    taxYear: 2026,
    filingStatus: 'single',
    stateCode: 'NV',
    magi: 260000,
    reportedVoluntaryTips: 10000,
    isQualifiedOccupation: true,
    isVoluntaryTipsConfirmed: true,
    isSelfEmployed: false,
    selfEmployedNetBusinessIncome: 0,
  });
  assert.equal(highMagiTips.ficaTaxOnTips, round2(10000 * 0.0235));
});

test('Bonus Tax engine supports payFrequency in Aggregate method and statutory CA 10.23% / NY 11.70%+NYC 4.25% flat supplemental rates', () => {
  const caMonthly = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-07-15',
    payFrequency: 'monthly',
    stateCode: 'CA',
    filingStatus: 'single',
    regularAnnualSalary: 120000,
    bonusAmount: 20000,
    ytdBonusWages: 0,
    ytdEmployerSsTaxableWages: 60000,
    ytdEmployerMedicareTaxableWages: 60000,
    isSeparatelyStated: true,
    hasRegularWageWithholdingInCurrentOrPriorYear: true,
  });
  const caWeekly = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-07-15',
    payFrequency: 'weekly',
    stateCode: 'CA',
    filingStatus: 'single',
    regularAnnualSalary: 120000,
    bonusAmount: 20000,
    ytdBonusWages: 0,
    ytdEmployerSsTaxableWages: 60000,
    ytdEmployerMedicareTaxableWages: 60000,
    isSeparatelyStated: true,
    hasRegularWageWithholdingInCurrentOrPriorYear: true,
  });
  assert.equal(caMonthly.flatStateAndLocalWithholding, round2(20000 * 0.1023));
  assert.ok(caMonthly.stateSupplementalNote?.includes('10.23%'));
  // Weekly annualization amplifies aggregate spike far more than monthly
  assert.ok(caWeekly.aggregateFederalWithholding > caMonthly.aggregateFederalWithholding);

  const nycBonus = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-07-15',
    payFrequency: 'biweekly',
    stateCode: 'NY',
    localId: 'NY_NYC',
    filingStatus: 'single',
    regularAnnualSalary: 150000,
    bonusAmount: 10000,
    ytdBonusWages: 0,
    ytdEmployerSsTaxableWages: 75000,
    ytdEmployerMedicareTaxableWages: 75000,
    isSeparatelyStated: true,
    hasRegularWageWithholdingInCurrentOrPriorYear: true,
  });
  assert.equal(nycBonus.flatStateAndLocalWithholding, round2(10000 * (0.117 + 0.0425)));
  assert.ok(nycBonus.stateSupplementalNote?.includes('11.70%'));
});

test('Net-to-Gross reverse solver couples 401(k) percentage dynamically to solved gross within <$1 round-trip error', () => {
  const base = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'CA',
    filingStatus: 'single',
    payFrequency: 'biweekly',
    annualSalary: 100000,
    section125Annual: 2400,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
  });
  const solved = solveNetToGross({
    baseInput: base,
    targetNetAmount: 95000,
    targetBasis: 'annual',
    engine: 'annual',
    retirement401kPercent: 10,
  });
  assert.ok(solved.roundTripErrorAnnual < 1, `Expected <$1 error, got ${solved.roundTripErrorAnnual}`);
  assert.ok(
    Math.abs(solved.verifiedResult.preTax401kAnnual - solved.requiredGrossAnnual * 0.1) <= 1,
    `Expected 401(k) to be 10% of solved gross (${solved.requiredGrossAnnual}), got ${solved.verifiedResult.preTax401kAnnual}`
  );
});

// ---------------------------------------------------------------------------
// 12. P1–P3 Regression Suite (OBBBA Caps/Phase-out, YTD Addl Medicare, Bonus >$1M,
//     CO State OBBBA Savings, Medicare-only YTD Caps, 2027 Copy & 404 Route)
// ---------------------------------------------------------------------------
test('P1 #1: Annual Engine enforces OBBBA statutory caps, MFS=$0, and MAGI phase-out ($150K Single / $300K MFJ)', () => {
  // Single OT cap is $12,500 even if user passes $25,000
  const singleCap = computeAllowableObbbaDeductions('single', 100000, 25000, 0);
  assert.equal(singleCap.allowableOvertime, 12500);
  assert.equal(singleCap.totalAllowable, 12500);

  // MFJ OT cap is $25,000 below $300K MAGI
  const mfjCap = computeAllowableObbbaDeductions('mfj', 250000, 25000, 0);
  assert.equal(mfjCap.allowableOvertime, 25000);
  assert.equal(mfjCap.totalAllowable, 25000);

  // MFS is statutorily ineligible ($0)
  const mfsRes = computeAllowableObbbaDeductions('mfs', 90000, 12500, 10000);
  assert.equal(mfsRes.totalAllowable, 0);

  // Partial MAGI phase-out: Single at $180,000 -> $30K over $150K -> 30 steps × $100 = $3,000 reduction
  const partialPhase = computeAllowableObbbaDeductions('single', 180000, 12500, 0);
  assert.equal(partialPhase.allowableOvertime, 9500);

  // Full MAGI phase-out: Single at $280,000 ($130K over $150K -> $13,000 reduction >= $12,500 cap) -> $0 allowable
  const base280 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      filingStatus: 'single',
      annualSalary: 280000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
    })
  );
  const obbba280 = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      filingStatus: 'single',
      annualSalary: 280000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      obbbaOvertimeDeduction: 25000,
    })
  );
  assert.equal(obbba280.allowableObbbaDeductionAnnual, 0);
  assert.equal(obbba280.federalIncomeTaxAnnual, base280.federalIncomeTaxAnnual);
  assert.equal(obbba280.netPayAnnual, base280.netPayAnnual);
  assert.ok(obbba280.conformityNotes.some((n) => n.toLowerCase().includes('phase-out') || n.toLowerCase().includes('statutory')));
});

test('P1 #2: Explicit YTD Medicare > $200K triggers additionalMedicarePeriod > 0 even when annualSalary < $200K', () => {
  const res = calculatePayrollWithholding(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'TX',
      filingStatus: 'single',
      payFrequency: 'biweekly',
      annualSalary: 120000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      ytd: {
        ytdEmployerSsTaxableWages: 0,
        ytdEmployerMedicareTaxableWages: 210000,
        ytdEmployerSsWithheld: 0,
        ytdEmployerMedicareWithheld: 3045,
        ytdAllEmployersGrossTaxableIncome: 0,
        ytdFedWithheld: 0,
        ytdStateWithheld: 0,
        ytdBonusWages: 0,
      },
    })
  );
  assert.equal(res.additionalMedicareAnnual, 0);
  assert.ok(res.additionalMedicarePeriod > 0, `Expected positive period Additional Medicare, got ${res.additionalMedicarePeriod}`);
  assert.equal(res.additionalMedicarePeriod, round2((120000 / 26) * 0.009));
});

test('P1 #3: Bonus >$1M with flatMethodEligible=false recommends aggregate with mandatory 37% over-$1M floor, caps NJ YTD programs, and clamps net >= $0', () => {
  const ineligibleMega = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-07-15',
    stateCode: 'TX',
    filingStatus: 'single',
    regularAnnualSalary: 200000,
    bonusAmount: 1200000,
    ytdBonusWages: 0,
    ytdEmployerSsTaxableWages: 200000,
    ytdEmployerMedicareTaxableWages: 200000,
    isSeparatelyStated: false,
    hasRegularWageWithholdingInCurrentOrPriorYear: true,
  });
  assert.equal(ineligibleMega.flatMethodEligible, false);
  assert.equal(ineligibleMega.recommendedMethod, 'aggregate');
  assert.ok(
    ineligibleMega.preconditionAlerts.some((a) => a.includes('37%') && a.includes('$1,000,000')),
    'Expected mandatory 37% over-$1M alert when flatMethodEligible is false'
  );
  // Over-$1M excess ($200K) must be withheld at strictly 37% = $74,000 on top of the under-$1M aggregate portion
  const under1MOnly = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-07-15',
    stateCode: 'TX',
    filingStatus: 'single',
    regularAnnualSalary: 200000,
    bonusAmount: 1000000,
    ytdBonusWages: 0,
    ytdEmployerSsTaxableWages: 200000,
    ytdEmployerMedicareTaxableWages: 200000,
    isSeparatelyStated: false,
    hasRegularWageWithholdingInCurrentOrPriorYear: true,
  });
  assert.equal(
    round2(ineligibleMega.aggregateFederalWithholding - under1MOnly.aggregateFederalWithholding),
    74000
  );
  assert.ok(ineligibleMega.netBonusFlat >= 0);
  assert.ok(ineligibleMega.netBonusAggregate >= 0);

  // NJ mandatory payroll insurance programs (FLI/TDI) must cap to $0 once YTD wages exceed NJ wage base
  const njCapped = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-07-15',
    stateCode: 'NJ',
    filingStatus: 'single',
    regularAnnualSalary: 200000,
    bonusAmount: 25000,
    ytdBonusWages: 0,
    ytdEmployerSsTaxableWages: 180000,
    ytdEmployerMedicareTaxableWages: 180000,
    isSeparatelyStated: true,
    hasRegularWageWithholdingInCurrentOrPriorYear: true,
  });
  assert.equal(njCapped.mandatoryProgramWithholding, 0);
});

test('P2 #6: Overtime & Tips calculators compute Colorado (CO) state savings and apply MAGI phase-out exactly once', () => {
  // Colorado conforms (4.40% flat) -> state savings = 4.40% of allowable deduction
  const coOt = calculateOvertimeDeduction({
    taxYear: 2026,
    filingStatus: 'single',
    stateCode: 'CO',
    magi: 180000, // $30K over $150K -> $3,000 phase-out -> $12,500 - $3,000 = $9,500 allowable
    isFlsaSection7Eligible: true,
    inputMode: 'box12_tt',
    amountEntered: 12500,
  });
  assert.equal(coOt.allowableFederalDeduction, 9500);
  assert.equal(coOt.stateConforms, true);
  assert.equal(coOt.estimatedStateTaxSavings, round2(9500 * 0.044));
  assert.equal(
    coOt.estimatedTotalTaxSavings,
    round2(coOt.estimatedFederalTaxSavings + coOt.estimatedStateTaxSavings)
  );
  // Ensure phase-out was NOT double-applied (if double-applied, allowable would be $6,500 instead of $9,500)
  // At $180K Single (24% federal marginal bracket), $9,500 * 24% = $2,280 (approx)
  assert.ok(
    coOt.estimatedFederalTaxSavings >= 2200,
    `Expected single phase-out (~$2,280 fed savings at $9,500), got ${coOt.estimatedFederalTaxSavings}`
  );

  // Georgia decouples -> state savings = $0
  const gaOt = calculateOvertimeDeduction({
    taxYear: 2026,
    filingStatus: 'single',
    stateCode: 'GA',
    magi: 100000,
    isFlsaSection7Eligible: true,
    inputMode: 'box12_tt',
    amountEntered: 5000,
  });
  assert.equal(gaOt.stateConforms, false);
  assert.equal(gaOt.estimatedStateTaxSavings, 0);
  assert.equal(gaOt.estimatedTotalTaxSavings, gaOt.estimatedFederalTaxSavings);

  // Colorado Tips deduction also includes 4.40% CO state savings without double phase-out
  const coTips = calculateTipDeduction({
    taxYear: 2026,
    filingStatus: 'single',
    stateCode: 'CO',
    magi: 180000, // $3,000 phase-out -> $20,000 - $3,000 = $17,000 allowable
    reportedVoluntaryTips: 20000,
    isQualifiedOccupation: true,
    isVoluntaryTipsConfirmed: true,
    isSelfEmployed: false,
    selfEmployedNetBusinessIncome: 0,
  });
  assert.equal(coTips.allowableFederalDeduction, 17000);
  assert.equal(coTips.estimatedStateTaxSavings, round2(17000 * 0.044));
  assert.equal(
    coTips.estimatedTotalTaxSavings,
    round2(coTips.estimatedFederalTaxSavings + coTips.estimatedStateTaxSavings)
  );
});

test('P2 #8: Mandatory state payroll caps honor Medicare-only explicit YTD wages when SS YTD is 0', () => {
  const njRes = calculatePayrollWithholding(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'NJ',
      payFrequency: 'biweekly',
      annualSalary: 200000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      ytd: {
        ytdEmployerSsTaxableWages: 0,
        ytdEmployerMedicareTaxableWages: 180000,
        ytdEmployerSsWithheld: 0,
        ytdEmployerMedicareWithheld: 2610,
        ytdAllEmployersGrossTaxableIncome: 0,
        ytdFedWithheld: 0,
        ytdStateWithheld: 0,
        ytdBonusWages: 0,
      },
    })
  );
  assert.equal(njRes.mandatoryProgramsPeriod, 0);
});

test('P3 #10: 2027 CO/MD state copy reflects 2027 (no hardcoded 2026) and unknown routes return 404 with noindex', () => {
  const co27 = getStateRules('CO', 2027);
  const coFamli27 = co27.mandatoryPrograms.find((p) => p.id === 'CO_FAMLI')!;
  assert.ok(coFamli27.description.includes('2027'));
  assert.ok(!coFamli27.description.includes('2026'));

  const md27 = getStateRules('MD', 2027);
  assert.ok(md27.summaryNote.includes('2027'));
  assert.ok(!md27.summaryNote.includes('2026'));

  const notFound = parseRoute('/does-not-exist-xyz/');
  assert.equal(notFound.page, 'not-found');
  const nfMeta = getSeoMetaForRoute(notFound);
  assert.equal(nfMeta.robots, 'noindex, nofollow');

  const homeMeta = getSeoMetaForRoute(parseRoute('/'));
  assert.equal(homeMeta.robots ?? 'index, follow', 'index, follow');
});

test('Annual Tax effectiveTaxRate includes W-4 Step 4(a) Other Income in denominator (never > 100% or 0% on taxed other income)', () => {
  const highOther = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'CA',
      annualSalary: 50000,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      w4: {
        step2MultipleJobs: false,
        step3DependentsCredit: 0,
        step4aOtherIncome: 200000,
        step4bDeductions: 0,
        step4cExtraWithholdingPerPeriod: 0,
      },
    })
  );
  assert.ok(highOther.effectiveTaxRate > 0.2 && highOther.effectiveTaxRate < 0.3, `Unexpected rate ${highOther.effectiveTaxRate}`);
  assert.equal(
    Number(highOther.effectiveTaxRate.toFixed(6)),
    Number((highOther.totalTaxesAnnual / 250000).toFixed(6))
  );

  const zeroSalWithOther = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'CA',
      annualSalary: 0,
      section125Annual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
      w4: {
        step2MultipleJobs: false,
        step3DependentsCredit: 0,
        step4aOtherIncome: 50000,
        step4bDeductions: 0,
        step4cExtraWithholdingPerPeriod: 0,
      },
    })
  );
  assert.ok(zeroSalWithOther.totalTaxesAnnual > 3000);
  assert.equal(
    Number(zeroSalWithOther.effectiveTaxRate.toFixed(6)),
    Number((zeroSalWithOther.totalTaxesAnnual / 50000).toFixed(6))
  );
});

test('Bonus Tax mandatory state payroll programs apply YTD wages continuously at YTD=$0 (no January high-earner drop to $0)', () => {
  const janYtd0 = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-01-31',
    stateCode: 'NJ',
    localId: 'NJ_NONE',
    filingStatus: 'single',
    payFrequency: 'biweekly',
    regularAnnualSalary: 200000,
    bonusAmount: 20000,
    ytdBonusWages: 0,
    ytdEmployerSsTaxableWages: 0,
    ytdEmployerMedicareTaxableWages: 0,
    isSeparatelyStated: true,
    hasRegularWageWithholdingInCurrentOrPriorYear: true,
  });
  const janYtd1 = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-01-31',
    stateCode: 'NJ',
    localId: 'NJ_NONE',
    filingStatus: 'single',
    payFrequency: 'biweekly',
    regularAnnualSalary: 200000,
    bonusAmount: 20000,
    ytdBonusWages: 0,
    ytdEmployerSsTaxableWages: 1,
    ytdEmployerMedicareTaxableWages: 1,
    isSeparatelyStated: true,
    hasRegularWageWithholdingInCurrentOrPriorYear: true,
  });
  // 2026 NJ FLI (0.23%) + NJ TDI (0.19%) + NJ UI/WF/SWF (0.425%) = 0.845% of $20,000 = $169.00 for both YTD=$0 and YTD=$1
  assert.equal(janYtd0.mandatoryProgramWithholding, 169);
  assert.equal(janYtd0.mandatoryProgramWithholding, janYtd1.mandatoryProgramWithholding);

  // NY PFL (0.388%) also withholds continuously on January bonus at YTD=$0 even when regular salary > $91,374 cap
  const nyJanYtd0 = calculateBonusWithholding({
    taxYear: 2026,
    payDate: '2026-01-31',
    stateCode: 'NY',
    localId: 'NY_NYC',
    filingStatus: 'single',
    payFrequency: 'biweekly',
    regularAnnualSalary: 150000,
    bonusAmount: 20000,
    ytdBonusWages: 0,
    ytdEmployerSsTaxableWages: 0,
    ytdEmployerMedicareTaxableWages: 0,
    isSeparatelyStated: true,
    hasRegularWageWithholdingInCurrentOrPriorYear: true,
  });
  assert.equal(nyJanYtd0.mandatoryProgramWithholding, round2(20000 * 0.00388));
});

test('formatPaycheckSummaryText itemizes Pre-Tax and Post-Tax deductions so summary reconciles cleanly', () => {
  const input = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'CA',
    annualSalary: 120000,
    section125Annual: 2600,
    retirement401k403b: { annualContribution: 6000, ytdAmount: 0 },
    retirement457b: { annualContribution: 1200, ytdAmount: 0 },
    postTaxDeductionsAnnual: 1500,
  });
  const result = calculatePayrollWithholding(input);
  const summary = formatPaycheckSummaryText({
    result,
    taxYear: 2026,
    stateName: 'California',
    frequencyLabel: 'Bi-Weekly',
  });
  assert.ok(summary.includes('Pre-Tax Deductions (Sec 125 $2,600.00 + 401(k) $6,000.00 + 457(b) $1,200.00): -$9,800.00/yr'));
  assert.ok(summary.includes('Post-Tax Deductions: -$1,500.00/yr'));
  assert.ok(summary.includes('Federal Income Tax:'));
  assert.ok(summary.includes('Net Take-Home:'));
});

test('Audit regressions: GA URL is not 404 important-tax-updates, MD 2026 dossier matches HB 352, NV 2027 dossier cites 1.40% CASDI', () => {
  const methSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/views/MethodologyView.tsx'),
    'utf8'
  );
  const statesSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/lib/tax/states.ts'),
    'utf8'
  );
  assert.ok(!methSrc.includes('important-tax-updates'));
  assert.ok(!statesSrc.includes('important-tax-updates'));

  const md26Dossier = JSON.stringify(getStateDossier('MD', 2026));
  assert.ok(md26Dossier.includes('6.50%'));
  assert.ok(md26Dossier.includes('$3,350'));
  assert.ok(!md26Dossier.includes('$2,700'));
  assert.ok(!md26Dossier.includes('$8,500'));

  const nv27Dossier = JSON.stringify(getStateDossier('NV', 2027));
  assert.ok(nv27Dossier.includes('1.40% CASDI'));
  assert.ok(!nv27Dossier.includes('1.30% CASDI'));
});








