import assert from 'node:assert/strict';
import test from 'node:test';
import { getLocalOptionsForState } from '../tax/locals';
import { getAllStates } from '../tax/states';
import type { FilingStatus, PayFrequency, StateCode, SupportedTaxYear } from '../tax/types';
import { calculateAnnualTaxLiability, calculatePayrollWithholding } from './engines';
import { createDefaultPaycheckInput, round2 } from './helpers';

const ALL_STATES: StateCode[] = getAllStates(2026).map((s) => s.code);
const ALL_FILING_STATUSES: FilingStatus[] = ['single', 'mfj', 'mfs', 'hoh'];
const ALL_TAX_YEARS: SupportedTaxYear[] = [2026, 2027];
const REFERENCE_SALARIES = [40000, 60000, 80000, 100000, 150000] as const;
const ALL_FREQUENCIES: PayFrequency[] = ['weekly', 'biweekly', 'semimonthly', 'monthly', 'annual'];
const NO_INCOME_TAX_STATES = new Set<StateCode>(['AK', 'FL', 'NV', 'NH', 'SD', 'TN', 'TX', 'WA', 'WY']);

// ---------------------------------------------------------------------------
// 1. 51 Jurisdictions (50 States + DC) × 4 Filing Statuses × 2 Tax Years (408 tests)
// ---------------------------------------------------------------------------
for (const stateCode of ALL_STATES) {
  for (const filingStatus of ALL_FILING_STATUSES) {
    for (const taxYear of ALL_TAX_YEARS) {
      test(`Matrix [${stateCode} · ${filingStatus} · ${taxYear}]: accounting balance, bounds & statutory invariants`, () => {
        const payDate = `${taxYear}-07-15`;
        const input = createDefaultPaycheckInput({
          taxYear,
          payDate,
          stateCode,
          filingStatus,
          annualSalary: 115000,
          section125Annual: 2400,
          retirement401k403b: { annualContribution: 8000, ytdAmount: 0 },
          postTaxDeductionsAnnual: 600,
        });

        const res = calculateAnnualTaxLiability(input);

        // Exact annual accounting balance to the penny
        const reconstructedNet = round2(
          res.grossAnnual -
            res.preTaxSection125Annual -
            res.preTax401kAnnual -
            res.preTax457bAnnual -
            res.totalTaxesAnnual -
            res.postTaxAnnual
        );
        assert.equal(res.netPayAnnual, reconstructedNet);
        assert.ok(res.netPayAnnual > 55000 && res.netPayAnnual < res.grossAnnual);
        assert.ok(res.federalIncomeTaxAnnual > 0);
        assert.ok(res.socialSecurityAnnual > 0 && res.socialSecurityAnnual <= 11922.6);
        assert.ok(res.medicareAnnual > 0);
        assert.ok(res.effectiveTaxRate > 0.08 && res.effectiveTaxRate < 0.45);

        if (NO_INCOME_TAX_STATES.has(stateCode)) {
          assert.equal(res.stateIncomeTaxAnnual, 0);
        } else if (stateCode === 'ND' && filingStatus === 'mfj') {
          // North Dakota statutorily has a 0% bracket up to ~$78,950–$82,000 taxable for MFJ
          assert.ok(res.stateIncomeTaxAnnual >= 0);
        } else {
          assert.ok(res.stateIncomeTaxAnnual > 0, `${stateCode} should have positive state income tax`);
        }

        // 2027 inflation indexing strictly lowers federal tax vs 2026 at identical gross
        if (taxYear === 2027) {
          const res2026 = calculateAnnualTaxLiability({
            ...input,
            taxYear: 2026,
            payDate: '2026-07-15',
          });
          assert.ok(
            res.federalIncomeTaxAnnual < res2026.federalIncomeTaxAnnual,
            `Expected 2027 federal tax (${res.federalIncomeTaxAnnual}) < 2026 (${res2026.federalIncomeTaxAnnual})`
          );
        }
      });
    }
  }
}

// ---------------------------------------------------------------------------
// 2. 18 States × 5 Reference Salaries ($40K–$150K) Dual-Engine Matrix (90 tests)
// ---------------------------------------------------------------------------
for (const stateCode of ALL_STATES) {
  for (const salary of REFERENCE_SALARIES) {
    test(`Ref Salary [${stateCode} · $${salary.toLocaleString()}]: Dual-engine parity & accounting`, () => {
      const input = createDefaultPaycheckInput({
        taxYear: 2026,
        payDate: '2026-07-15',
        stateCode,
        filingStatus: 'single',
        payFrequency: 'biweekly',
        annualSalary: salary,
        section125Annual: 0,
        retirement401k403b: { annualContribution: 0, ytdAmount: 0 },
        postTaxDeductionsAnnual: 0,
      });

      const annual = calculateAnnualTaxLiability(input);
      const withholding = calculatePayrollWithholding(input);

      // Standard baseline (no W-4 Step 2/3/4): Pub 15-T & Annual federal tax align within $15/yr
      assert.ok(
        Math.abs(withholding.federalIncomeTaxAnnual - annual.federalIncomeTaxAnnual) <= 15,
        `${stateCode} $${salary}: Pub 15-T (${withholding.federalIncomeTaxAnnual}) vs Annual (${annual.federalIncomeTaxAnnual})`
      );

      // FICA SS & Medicare align within $1/yr at <= $150K
      assert.ok(Math.abs(withholding.socialSecurityAnnual - annual.socialSecurityAnnual) <= 1);
      assert.ok(Math.abs(withholding.medicareAnnual - annual.medicareAnnual) <= 1);

      // Monotonicity check: +$10,000 raise strictly increases net pay and total taxes
      const higher = calculateAnnualTaxLiability({ ...input, annualSalary: salary + 10000 });
      assert.ok(higher.netPayAnnual > annual.netPayAnnual);
      assert.ok(higher.totalTaxesAnnual > annual.totalTaxesAnnual);
    });
  }
}

// ---------------------------------------------------------------------------
// 3. 5 Pay Frequencies × 4 Filing Statuses Annual Invariance (20 tests)
// ---------------------------------------------------------------------------
for (const filingStatus of ALL_FILING_STATUSES) {
  const baseline = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: 'CA',
      filingStatus,
      payFrequency: 'annual',
      annualSalary: 120000,
    })
  );

  for (const payFrequency of ALL_FREQUENCIES) {
    test(`Frequency Invariance [${filingStatus} · ${payFrequency}]: Annual liability matches Annual baseline`, () => {
      const res = calculateAnnualTaxLiability(
        createDefaultPaycheckInput({
          taxYear: 2026,
          stateCode: 'CA',
          filingStatus,
          payFrequency,
          annualSalary: 120000,
        })
      );

      assert.equal(res.grossAnnual, baseline.grossAnnual);
      assert.equal(res.federalIncomeTaxAnnual, baseline.federalIncomeTaxAnnual);
      assert.equal(res.socialSecurityAnnual, baseline.socialSecurityAnnual);
      assert.equal(res.medicareAnnual, baseline.medicareAnnual);
      assert.equal(res.stateIncomeTaxAnnual, baseline.stateIncomeTaxAnnual);
      assert.equal(res.netPayAnnual, baseline.netPayAnnual);
    });
  }
}

// ---------------------------------------------------------------------------
// 4. Exhaustive Non-None Local Tax Jurisdiction Verification (20 tests)
// ---------------------------------------------------------------------------
const NON_NONE_LOCALS = ALL_STATES.flatMap((stateCode) =>
  getLocalOptionsForState(stateCode).filter((loc) => loc.type !== 'none')
);

for (const loc of NON_NONE_LOCALS) {
  test(`Local Tax [${loc.stateCode} · ${loc.id}]: Positive local tax & exact net-pay delta`, () => {
    const testSalary = loc.id === 'OR_PORTLAND_METRO' ? 200000 : 100000;
    const withLocal = calculateAnnualTaxLiability(
      createDefaultPaycheckInput({
        taxYear: 2026,
        payDate: '2026-07-15',
        stateCode: loc.stateCode,
        localId: loc.id,
        annualSalary: testSalary,
      })
    );

    assert.ok(withLocal.localTaxAnnual > 0, `Expected ${loc.id} to produce local tax > 0`);
    assert.equal(withLocal.localLabelApplied, loc.label);

    const noneOpt = getLocalOptionsForState(loc.stateCode).find((o) => o.type === 'none');
    if (noneOpt) {
      const baseNoLocal = calculateAnnualTaxLiability(
        createDefaultPaycheckInput({
          taxYear: 2026,
          payDate: '2026-07-15',
          stateCode: loc.stateCode,
          localId: noneOpt.id,
          annualSalary: testSalary,
        })
      );
      assert.equal(
        round2(baseNoLocal.netPayAnnual - withLocal.netPayAnnual),
        withLocal.localTaxAnnual
      );
    } else {
      // Maryland mandates either county or special non-resident local tax (2.25%-3.30%)
      assert.equal(
        withLocal.netPayAnnual,
        round2(
          withLocal.grossAnnual -
            withLocal.preTaxSection125Annual -
            withLocal.preTax401kAnnual -
            withLocal.preTax457bAnnual -
            withLocal.totalTaxesAnnual -
            withLocal.postTaxAnnual
        )
      );
    }
  });
}
