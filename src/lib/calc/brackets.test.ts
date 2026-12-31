import assert from 'node:assert/strict';
import test from 'node:test';
import { computeFederalBracketSlices } from './brackets';
import { buildStudioSearchCatalog, searchStudioCatalog } from '../searchIndex';
import { getLocalOptionsForState } from '../tax/locals';

test('2026 Single $150,000 taxable income reaches 24% marginal bracket and sums accurately', () => {
  const summary = computeFederalBracketSlices(2026, 'single', 150000);
  assert.equal(summary.marginalRate, 0.24);
  assert.equal(summary.slices.length, 7);

  // Expected exact progressive sum for 2026 Single $150,000 taxable:
  // 10% of 12,400 = 1,240
  // 12% of (50,400 - 12,400 = 38,000) = 4,560
  // 22% of (105,700 - 50,400 = 55,300) = 12,166
  // 24% of (150,000 - 105,700 = 44,300) = 10,632
  // Total = 28,598
  assert.equal(Math.round(summary.totalFederalTaxFromBrackets), 28598);
  assert.equal(summary.slices[0].fillRatio, 1);
  assert.equal(summary.slices[3].isMarginal, true);
  assert.equal(summary.slices[4].taxableInBracket, 0);
});

test('2027 MFJ $0 taxable income stays safely in 10% bracket with zero tax', () => {
  const summary = computeFederalBracketSlices(2027, 'mfj', 0);
  assert.equal(summary.marginalRate, 0.10);
  assert.equal(summary.standardDeduction, 33200);
  assert.equal(summary.totalFederalTaxFromBrackets, 0);
  assert.equal(summary.slices[0].isMarginal, true);
  assert.equal(summary.slices[0].fillRatio, 0);
});

test('Studio search catalog matches NYC, Philly, Bonus, and Texas cleanly with valid canonical localIds', () => {
  const catalog = buildStudioSearchCatalog();
  for (const entry of catalog) {
    if (entry.localId) {
      assert.ok(entry.stateCode, `${entry.id} with localId must declare stateCode`);
      const validLocals = getLocalOptionsForState(entry.stateCode);
      assert.ok(
        validLocals.some((opt) => opt.id === entry.localId),
        `${entry.id} localId "${entry.localId}" not found in ${entry.stateCode} local options`
      );
    }
  }

  const nycMatches = searchStudioCatalog('NYC');
  assert.ok(nycMatches.some((item) => item.id === 'local-nyc' && item.localId === 'NY_NYC'));

  const phillyMatches = searchStudioCatalog('philly');
  assert.ok(phillyMatches.some((item) => item.id === 'local-philly' && item.localId === 'PA_PHILA_RES'));

  const bonusMatches = searchStudioCatalog('bonus');
  assert.ok(bonusMatches.some((item) => item.id === 'tool-bonus'));

  const txMatches = searchStudioCatalog('texas');
  assert.ok(txMatches.some((item) => item.stateCode === 'TX'));
});
