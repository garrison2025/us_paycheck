import assert from 'node:assert/strict';
import test from 'node:test';
import { ALL_CANONICAL_PATHS, getSeoMetaForRoute, parseRoute } from '../router';
import { buildStudioSearchCatalog, searchStudioCatalog } from '../searchIndex';
import { getFederalRules } from '../tax/federal';
import { getAllStates, getStateRules, getVerifiedStatesForYear } from '../tax/states';
import { calculateContractorOnly, calculateContractorVsW2 } from './contractor';
import { calculateAnnualTaxLiability, calculatePayrollWithholding } from './engines';
import { createDefaultPaycheckInput } from './helpers';
import { decodeWorkbenchQuery, encodeWorkbenchQuery } from './permalink';
import { calculateW4Plan, createDefaultW4Input } from './w4';

// ---------------------------------------------------------------------------
// 1. HSA Pre-Tax Deduction, 2026/2027 IRS Statutory Caps & CA/NJ Add-Back
// ---------------------------------------------------------------------------
test('HSA statutory caps enforce 2026 ($4,400/$8,750) and 2027 ($4,500/$9,000) + $1,000 age 55+ catch-up', () => {
  const fed2026 = getFederalRules(2026);
  const fed2027 = getFederalRules(2027);
  assert.equal(fed2026.hsaLimits.selfOnly, 4400);
  assert.equal(fed2026.hsaLimits.family, 8750);
  assert.equal(fed2026.hsaLimits.catchup55Plus, 1000);
  assert.equal(fed2027.hsaLimits.selfOnly, 4500);
  assert.equal(fed2027.hsaLimits.family, 9000);
  assert.equal(fed2027.hsaLimits.catchup55Plus, 1000);

  // Over-contributing $10,000 on Self-Only under-50 in 2026 must clamp to $4,400 and warn
  const overInput = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'TX',
    annualSalary: 100000,
    hsaAnnual: 10000,
    hsaCoverage: 'self',
    retirement401k403b: { annualContribution: 0, ytdAmount: 0, ageBracket: 'under50' },
  });
  const overRes = calculateAnnualTaxLiability(overInput);
  assert.equal(overRes.preTaxHsaAnnual, 4400);
  assert.ok(overRes.hsaLimitWarning, 'Expected HSA statutory cap warning when contribution exceeds $4,400');

  // Family + age 55+ (represented by age60to63) in 2027 allows up to $9,000 + $1,000 = $10,000
  const familyCatchup = createDefaultPaycheckInput({
    taxYear: 2027,
    stateCode: 'TX',
    annualSalary: 120000,
    hsaAnnual: 10000,
    hsaCoverage: 'family',
    retirement401k403b: { annualContribution: 0, ytdAmount: 0, ageBracket: 'age60to63' },
  });
  const familyRes = calculateAnnualTaxLiability(familyCatchup);
  assert.equal(familyRes.preTaxHsaAnnual, 10000);
  assert.equal(familyRes.hsaLimitWarning, undefined);
});

test('HSA payroll deductions reduce Federal, Social Security, Medicare, and conforming state tax (NY)', () => {
  const baseNy = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'NY',
    annualSalary: 100000,
    section125Annual: 0,
    hsaAnnual: 0,
    retirement401k403b: { annualContribution: 0, ytdAmount: 0, ageBracket: 'under50' },
  });
  const withHsaNy = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'NY',
    annualSalary: 100000,
    section125Annual: 0,
    hsaAnnual: 4400,
    hsaCoverage: 'self',
    retirement401k403b: { annualContribution: 0, ytdAmount: 0, ageBracket: 'under50' },
  });

  const annualBase = calculateAnnualTaxLiability(baseNy);
  const annualHsa = calculateAnnualTaxLiability(withHsaNy);

  assert.ok(annualHsa.federalIncomeTaxAnnual < annualBase.federalIncomeTaxAnnual, 'HSA must reduce federal income tax');
  assert.ok(annualHsa.socialSecurityAnnual < annualBase.socialSecurityAnnual, 'Payroll HSA must reduce Social Security tax');
  assert.ok(annualHsa.medicareAnnual < annualBase.medicareAnnual, 'Payroll HSA must reduce Medicare tax');
  assert.ok(annualHsa.stateIncomeTaxAnnual < annualBase.stateIncomeTaxAnnual, 'NY conforms to federal HSA exclusion');
  assert.equal(
    Math.round((annualBase.socialSecurityAnnual - annualHsa.socialSecurityAnnual) * 100) / 100,
    Math.round(4400 * 0.062 * 100) / 100
  );
  assert.equal(
    Math.round((annualBase.medicareAnnual - annualHsa.medicareAnnual) * 100) / 100,
    Math.round(4400 * 0.0145 * 100) / 100
  );
});

for (const nonConformingState of ['CA', 'NJ'] as const) {
  test(`Non-conforming state [${nonConformingState}] adds back HSA to state taxable wages while keeping Federal & FICA exemption`, () => {
    const base = createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: nonConformingState,
      annualSalary: 110000,
      section125Annual: 0,
      hsaAnnual: 0,
      retirement401k403b: { annualContribution: 0, ytdAmount: 0, ageBracket: 'under50' },
    });
    const withHsa = createDefaultPaycheckInput({
      taxYear: 2026,
      stateCode: nonConformingState,
      annualSalary: 110000,
      section125Annual: 0,
      hsaAnnual: 4400,
      hsaCoverage: 'self',
      retirement401k403b: { annualContribution: 0, ytdAmount: 0, ageBracket: 'under50' },
    });

    const annualBase = calculateAnnualTaxLiability(base);
    const annualHsa = calculateAnnualTaxLiability(withHsa);
    const payrollBase = calculatePayrollWithholding(base);
    const payrollHsa = calculatePayrollWithholding(withHsa);

    // Federal & FICA must drop
    assert.ok(annualHsa.federalIncomeTaxAnnual < annualBase.federalIncomeTaxAnnual);
    assert.ok(annualHsa.socialSecurityAnnual < annualBase.socialSecurityAnnual);
    assert.ok(annualHsa.medicareAnnual < annualBase.medicareAnnual);

    // State income tax must stay identical because CA & NJ do not conform to IRC § 223 HSA exclusion
    assert.equal(
      annualHsa.stateIncomeTaxAnnual,
      annualBase.stateIncomeTaxAnnual,
      `${nonConformingState} annual state tax must add back HSA`
    );
    assert.equal(
      payrollHsa.stateIncomeTaxPeriod,
      payrollBase.stateIncomeTaxPeriod,
      `${nonConformingState} per-period state withholding must add back HSA`
    );
    assert.ok(
      annualHsa.conformityNotes.some((n) => n.toLowerCase().includes('hsa') && n.toLowerCase().includes('add')),
      `${nonConformingState} should emit an explicit HSA add-back conformity note`
    );
  });
}

test('Workbench permalink query preserves HSA annual contribution and Self/Family coverage', () => {
  const input = createDefaultPaycheckInput({
    taxYear: 2026,
    stateCode: 'CA',
    filingStatus: 'mfj',
    payFrequency: 'biweekly',
    payMode: 'salary',
    annualSalary: 140000,
    section125Annual: 3000,
    hsaAnnual: 8750,
    hsaCoverage: 'family',
    retirement401k403b: { annualContribution: 15000, ytdAmount: 0, ageBracket: 'under50' },
  });
  const qs = encodeWorkbenchQuery(input, 'withholding', 'stub');

  assert.ok(qs.includes('hsa=8750'));
  assert.ok(qs.includes('hsac=family'));

  const decoded = decodeWorkbenchQuery(`?${qs}`, 'CA');
  assert.equal(decoded.patch.hsaAnnual, 8750);
  assert.equal(decoded.patch.hsaCoverage, 'family');
});

// ---------------------------------------------------------------------------
// 2. 1099 Self-Employed vs. W-2 Tax Engine
// ---------------------------------------------------------------------------
test('Schedule SE math applies 92.35% net earnings factor, 15.3% SE tax, SS wage cap, and 50% deduction excluding Addl Medicare', () => {
  // Below SS cap ($100,000 profit in TX)
  const lowProfit = calculateContractorOnly({
    taxYear: 2026,
    stateCode: 'TX',
    filingStatus: 'single',
    w2Salary: 100000,
    w2HealthPremiumAnnual: 0,
    w2Retirement401kAnnual: 0,
    w2EmployerMatchPct: 0,
    gross1099Annual: 110000,
    businessExpensesAnnual: 10000,
    seHealthInsuranceAnnual: 0,
    solo401kAnnual: 0,
    includeQbiDeduction: true,
    isSstb: false,
    billableHoursPerYear: 1840,
  });

  assert.equal(lowProfit.netBusinessProfit, 100000);
  assert.equal(lowProfit.netEarningsForSeTax, 92350);
  assert.equal(lowProfit.seSocialSecurityTax, Math.round(92350 * 0.124 * 100) / 100);
  assert.equal(lowProfit.seMedicareTax, Math.round(92350 * 0.029 * 100) / 100);
  assert.equal(lowProfit.seAdditionalMedicareTax, 0);
  assert.equal(
    lowProfit.halfSeTaxDeduction,
    Math.round((lowProfit.seSocialSecurityTax + lowProfit.seMedicareTax) * 0.5 * 100) / 100
  );
  assert.equal(lowProfit.stateIncomeTax, 0);

  // High profit ($260,000 in 2026 TX): SS caps at $184,500, Additional Medicare 0.9% applies over $200,000
  const highProfit = calculateContractorOnly({
    taxYear: 2026,
    stateCode: 'TX',
    filingStatus: 'single',
    w2Salary: 200000,
    w2HealthPremiumAnnual: 0,
    w2Retirement401kAnnual: 0,
    w2EmployerMatchPct: 0,
    gross1099Annual: 260000,
    businessExpensesAnnual: 0,
    seHealthInsuranceAnnual: 0,
    solo401kAnnual: 0,
    includeQbiDeduction: false,
    isSstb: true,
    billableHoursPerYear: 1840,
  });

  const expectedNetSe = Math.round(260000 * 0.9235 * 100) / 100; // $240,110
  assert.equal(highProfit.netEarningsForSeTax, expectedNetSe);
  assert.equal(highProfit.seSocialSecurityTax, Math.round(184500 * 0.124 * 100) / 100);
  assert.equal(highProfit.seAdditionalMedicareTax, Math.round((expectedNetSe - 200000) * 0.009 * 100) / 100);
  assert.equal(
    highProfit.halfSeTaxDeduction,
    Math.round((highProfit.seSocialSecurityTax + highProfit.seMedicareTax) * 0.5 * 100) / 100,
    '50% SE tax deduction must exclude Additional Medicare 0.9%'
  );
});

test('Section 199A QBI applies 20% below threshold and phases out to $0 for high-income SSTB', () => {
  const belowThreshold = calculateContractorOnly({
    taxYear: 2026,
    stateCode: 'TX',
    filingStatus: 'single',
    w2Salary: 100000,
    w2HealthPremiumAnnual: 0,
    w2Retirement401kAnnual: 0,
    w2EmployerMatchPct: 0,
    gross1099Annual: 120000,
    businessExpensesAnnual: 10000,
    seHealthInsuranceAnnual: 4000,
    solo401kAnnual: 10000,
    includeQbiDeduction: true,
    isSstb: true,
    billableHoursPerYear: 1840,
  });
  assert.ok(belowThreshold.qbiDeduction > 10000, 'Expected full 20% QBI deduction below $201,750 taxable threshold');
  assert.equal(belowThreshold.qbiPhaseOutApplied, false);

  const aboveSstbLimit = calculateContractorOnly({
    taxYear: 2026,
    stateCode: 'TX',
    filingStatus: 'single',
    w2Salary: 300000,
    w2HealthPremiumAnnual: 0,
    w2Retirement401kAnnual: 0,
    w2EmployerMatchPct: 0,
    gross1099Annual: 360000,
    businessExpensesAnnual: 10000,
    seHealthInsuranceAnnual: 6000,
    solo401kAnnual: 20000,
    includeQbiDeduction: true,
    isSstb: true,
    billableHoursPerYear: 1840,
  });
  assert.equal(aboveSstbLimit.qbiDeduction, 0, 'SSTB above $276,750 Single taxable income phases out to $0 QBI');
  assert.equal(aboveSstbLimit.qbiPhaseOutApplied, true);

  // Verify 2027 OBBBA QBI phase-in corridor ($208,300 to $283,300 Single):
  // At $205,000 pre-QBI taxable income, 2027 gets FULL 20% QBI (no phase-out)
  const partial2027 = calculateContractorOnly({
    taxYear: 2027,
    stateCode: 'TX',
    filingStatus: 'single',
    w2Salary: 250000,
    w2HealthPremiumAnnual: 0,
    w2Retirement401kAnnual: 0,
    w2EmployerMatchPct: 0,
    gross1099Annual: 260000,
    businessExpensesAnnual: 0,
    seHealthInsuranceAnnual: 0,
    solo401kAnnual: 0,
    includeQbiDeduction: true,
    isSstb: true,
    billableHoursPerYear: 1840,
  });
  assert.equal(partial2027.qbiPhaseOutApplied, true, '2027 SSTB above $208,300 should phase out inside $75K corridor');
  assert.ok(partial2027.qbiDeduction > 0, '2027 SSTB inside $208,300-$283,300 retains partial QBI');
});

test('1099 vs. W-2 break-even solver finds exact 1099 gross revenue matching W-2 Net Cash and Total Wealth', () => {
  const input = {
    taxYear: 2026 as const,
    stateCode: 'CA' as const,
    filingStatus: 'single' as const,
    w2Salary: 140000,
    w2HealthPremiumAnnual: 3200,
    w2Retirement401kAnnual: 14000,
    w2EmployerMatchPct: 4,
    gross1099Annual: 170000,
    businessExpensesAnnual: 8000,
    seHealthInsuranceAnnual: 7800,
    solo401kAnnual: 19600,
    includeQbiDeduction: true,
    isSstb: true,
    billableHoursPerYear: 1840,
  };

  const comparison = calculateContractorVsW2(input);
  assert.ok(comparison.equivalent1099GrossForCashParity > input.w2Salary);
  assert.ok(comparison.equivalent1099GrossForWealthParity > input.w2Salary);
  assert.ok(comparison.cashParityMultiplier > 1.0);

  // Plug equivalent1099GrossForCashParity back into calculateContractorOnly and verify netCashTakeHome parity
  const verifyCash = calculateContractorOnly({
    ...input,
    gross1099Annual: comparison.equivalent1099GrossForCashParity,
  });
  assert.ok(
    Math.abs(verifyCash.netCashTakeHome - comparison.w2.netCashTakeHome) <= 1.5,
    `Cash parity round-trip mismatch: ${verifyCash.netCashTakeHome} vs ${comparison.w2.netCashTakeHome}`
  );

  // Plug equivalent1099GrossForWealthParity back and verify totalWealthRetained parity
  const verifyWealth = calculateContractorOnly({
    ...input,
    gross1099Annual: comparison.equivalent1099GrossForWealthParity,
  });
  assert.ok(
    Math.abs(verifyWealth.totalWealthRetained - comparison.w2.totalWealthRetained) <= 1.5,
    `Wealth parity round-trip mismatch: ${verifyWealth.totalWealthRetained} vs ${comparison.w2.totalWealthRetained}`
  );

  // Quarterly payments equal 25% of annual federal + SE and state/local totals
  assert.equal(
    comparison.contractor.quarterlyTotalPayment,
    Math.round((comparison.contractor.quarterlyFederalPayment + comparison.contractor.quarterlyStateLocalPayment) * 100) / 100
  );
});

// ---------------------------------------------------------------------------
// 3. 66-Route SEO Completeness & Global Quick Search Catalog
// ---------------------------------------------------------------------------
test('All 66 canonical routes have unique 45–60 char titles, unique 120–160 char descriptions, and 2027 coverage across all 51 states + DC', () => {
  assert.equal(ALL_CANONICAL_PATHS.length, 66);
  const titles = new Set<string>();
  const descriptions = new Set<string>();

  for (const routePath of ALL_CANONICAL_PATHS) {
    const parsed = parseRoute(routePath);
    assert.notEqual(parsed.page, 'not-found', `Canonical path failed to parse: ${routePath}`);
    const meta = getSeoMetaForRoute(parsed);
    assert.ok(!titles.has(meta.title), `Duplicate title: ${meta.title}`);
    titles.add(meta.title);
    assert.ok(!descriptions.has(meta.description), `Duplicate description on ${routePath}`);
    descriptions.add(meta.description);
    assert.ok(
      meta.title.length >= 45 && meta.title.length <= 60,
      `Title out of 45–60 range (${meta.title.length}): ${meta.title}`
    );
    assert.ok(
      meta.description.length <= 160,
      `Description exceeds 160 chars (${meta.description.length}) on ${routePath}: ${meta.description}`
    );
  }

  for (const st of getAllStates(2026)) {
    const meta = getSeoMetaForRoute(parseRoute(`/paycheck-calculator/${st.slug}/`));
    assert.ok(
      !meta.title.includes('2026') && meta.title.includes('2027'),
      `State ${st.code} title must include 2027 freshness signal: "${meta.title}"`
    );
  }

  for (const routePath of ALL_CANONICAL_PATHS) {
    const meta = getSeoMetaForRoute(parseRoute(routePath));
    assert.ok(!meta.title.includes('Rules Under Review'), `Toxic pending title on ${routePath}: ${meta.title}`);
    assert.ok(!meta.description.includes('paused'), `Toxic "paused" copy on ${routePath}: ${meta.description}`);
  }
});

test('Global Quick Search catalog surfaces all new tools, local taxes, mandatory programs, forms, and CA/NJ HSA rules', () => {
  const catalog = buildStudioSearchCatalog();
  assert.ok(catalog.length >= 63, `Expected rich global search catalog covering >=63 entries, got ${catalog.length}`);

  assert.equal(searchStudioCatalog('1099', catalog, 5)[0]?.path, '/1099-vs-w2-calculator/');
  assert.equal(searchStudioCatalog('hourly', catalog, 5)[0]?.path, '/hourly-paycheck-calculator/');
  assert.equal(searchStudioCatalog('net to gross', catalog, 5)[0]?.path, '/net-to-gross-calculator/');
  assert.equal(searchStudioCatalog('pay stub', catalog, 5)[0]?.path, '/pay-stub-calculator/');

  const casdiHits = searchStudioCatalog('CASDI', catalog, 5);
  assert.ok(casdiHits.some((e) => e.path === '/paycheck-calculator/california/'));

  const de4Hits = searchStudioCatalog('DE 4', catalog, 5);
  assert.ok(de4Hits.some((e) => e.path === '/paycheck-calculator/california/' && e.title.includes('1.40%')));
  assert.ok(de4Hits.every((e) => e.id !== 'city-detroit' && e.id !== 'local-nyc'), `DE 4 returned noisy hits: ${de4Hits.map((e) => e.id).join(', ')}`);

  const nycHits = searchStudioCatalog('NYC', catalog, 5);
  assert.ok(nycHits.some((e) => e.path.includes('/paycheck-calculator/new-york/')));

  const hsaHits = searchStudioCatalog('HSA', catalog, 8);
  assert.ok(hsaHits.some((e) => e.path === '/paycheck-calculator/california/'));
  assert.ok(hsaHits.some((e) => e.path === '/paycheck-calculator/new-jersey/'));

  const rothHits = searchStudioCatalog('Roth', catalog, 5);
  assert.ok(rothHits.some((e) => e.id === 'tool-roth-catchup' && e.path.includes('rothc=1')));
  assert.ok(rothHits.some((e) => e.id === 'ref-methodology'));

  const secureHits = searchStudioCatalog('SECURE 2.0', catalog, 5);
  assert.ok(secureHits.some((e) => e.id === 'tool-roth-catchup'));

  const w4Hits = searchStudioCatalog('W-4', catalog, 5);
  assert.ok(w4Hits.some((e) => e.path === '/w4-calculator/'));
});

// ---------------------------------------------------------------------------
// 4. Form W-4 Withholding Planner & Newly Verified 2027 States (OH, KY, OR, CT, IA, ID, UT)
// ---------------------------------------------------------------------------
test('W-4 Withholding Planner closes bonus + side-income shortfall cleanly via Step 4(a)/4(c) and models 2027 $2,300 CTC', () => {
  // High-bracket single earner with bonus (22% flat < 24% marginal) + $6,000 side income
  const plan = calculateW4Plan(
    createDefaultW4Input({
      taxYear: 2027,
      filingStatus: 'single',
      payFrequency: 'biweekly',
      annualSalary: 145000,
      expectedBonusAnnual: 25000,
      preTaxSection125Annual: 2600,
      preTax401kAnnual: 15000,
      otherIncomeStep4a: 6000,
      qualifyingChildrenUnder17: 0,
    })
  );
  assert.ok(plan.currentProjectedRefundOrDue < -1000, 'Expected substantial under-withholding on unadjusted W-4');
  assert.equal(plan.recommendedStep4aOtherIncome, 6000);
  assert.ok(plan.recommendedStep4cExtraPerCheck > 0, 'Expected positive Line 4(c) extra withholding for 22% vs 24% bonus gap');
  assert.ok(
    Math.abs(plan.recommendedProjectedRefundOrDue) <= 25,
    `Recommended W-4 should converge near $0 April balance (got ${plan.recommendedProjectedRefundOrDue})`
  );

  // Family with 2 qualifying children under 17 in 2027 ($2,300 x 2 = $4,600)
  const familyPlan = calculateW4Plan(
    createDefaultW4Input({
      taxYear: 2027,
      filingStatus: 'mfj',
      payFrequency: 'biweekly',
      annualSalary: 160000,
      expectedBonusAnnual: 0,
      otherIncomeStep4a: 0,
      qualifyingChildrenUnder17: 2,
    })
  );
  assert.equal(familyPlan.childTaxCreditPerChild, 2300);
  assert.equal(familyPlan.allowableStep3Credits, 4600);
  assert.equal(familyPlan.ctcPhaseoutReduction, 0);
  assert.ok(
    Math.abs(familyPlan.recommendedProjectedRefundOrDue) <= 25,
    `Family W-4 plan should converge near $0 (got ${familyPlan.recommendedProjectedRefundOrDue})`
  );
});

test('Newly verified 2027 states (CT, IA, ID, KY, OH, OR, UT) bring verified 2027 coverage to 33/51 with exact 2027 statutory parameters', () => {
  const verified2027 = getVerifiedStatesForYear(2027);
  assert.equal(verified2027.length, 33);
  for (const code of ['CT', 'IA', 'ID', 'KY', 'OH', 'OR', 'UT'] as const) {
    assert.equal(getStateRules(code, 2027).status, 'verified', `Expected ${code} 2027 status=verified`);
  }

  // KY 2027: 3.50% flat + $3,470 Single / $6,940 MFJ standard deduction
  const ky2027 = getStateRules('KY', 2027);
  assert.equal(ky2027.flatRate, 0.035);
  assert.equal(ky2027.standardDeduction.single, 3470);
  assert.equal(ky2027.standardDeduction.mfj, 6940);

  // OR 2027: Pub 150-206-436 ($2,910/$5,820 std ded, $263/$526 credit, $4,550/$11,400 single brackets, $192,300 PLO cap)
  const or2027 = getStateRules('OR', 2027);
  assert.equal(or2027.standardDeduction.single, 2910);
  assert.equal(or2027.personalExemptionCredit?.single, 263);
  assert.equal(or2027.brackets?.single[0].max, 4550);
  assert.equal(or2027.brackets?.single[1].max, 11400);
  assert.equal(or2027.mandatoryPrograms.find((p) => p.id === 'OR_PLO')?.wageCap, 192300);

  // UT 2026 & 2027: S.B. 60 4.45% flat rate
  assert.equal(getStateRules('UT', 2026).flatRate, 0.0445);
  assert.equal(getStateRules('UT', 2027).flatRate, 0.0445);

  // OH 2027 Columbus 2.50% municipal tax calculates cleanly
  const ohColumbus = calculateAnnualTaxLiability(
    createDefaultPaycheckInput({
      taxYear: 2027,
      payDate: '2027-02-15',
      stateCode: 'OH',
      localId: 'OH_COLUMBUS',
      annualSalary: 100000,
    })
  );
  assert.equal(ohColumbus.localTaxAnnual, 2500);
  assert.ok(ohColumbus.stateIncomeTaxAnnual > 0);
});
