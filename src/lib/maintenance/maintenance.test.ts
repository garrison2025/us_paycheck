import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  CORE_18_STATES,
  ENGINE_VERSION,
  UNAVAILABLE_TAKE_HOME_MESSAGE,
  buildIncidentKey,
  decide,
  evaluateRuntimeRuleAccess,
  type DecisionInput,
  type RuleManifest,
} from './decision';

const LIVE_KEYS: ReadonlyArray<keyof DecisionInput> = [
  'approved',
  'inPeriod',
  'fresh',
  'complete',
  'consistent',
  'noEffectiveConflict',
  'compatible',
];

const CHECK_KEYS: ReadonlyArray<keyof DecisionInput> = [
  'schemaOK',
  'scopeOK',
  'contextOK',
  'allowlisted',
  'finalNotice',
  'twoEvidence',
  'unitsOK',
  'datesOK',
  'boundsOK',
  'noRetroactive',
  'noTextChange',
  'onlyData',
  'goldensOK',
  'regressionOK',
  'previewOK',
  'headUnchanged',
  'autoEnabled',
];

function createPassingDecisionInput(): DecisionInput {
  const base: Record<string, unknown> = { source: 'ok', diff: 'scalar' };
  for (const k of [...LIVE_KEYS, ...CHECK_KEYS]) {
    base[k] = true;
  }
  return base as DecisionInput;
}

function createValidManifest(overrides: Partial<RuleManifest> = {}): RuleManifest {
  return {
    schemaVersion: '1.4.0',
    releaseId: '2026.12.31-v1.4.0',
    engineVersion: ENGINE_VERSION,
    generatedAt: '2026-12-31T00:00:00Z',
    verifiedAt: '2026-12-31T00:00:00Z',
    freshUntil: '2027-01-14T00:00:00Z',
    maxFreshnessDays: 14,
    autoPublishEnabled: false,
    supportedTaxYears: [2026, 2027],
    core18States: [...CORE_18_STATES],
    disabledScopes: [],
    ruleDigests: { federal: 'abc', states: 'def', locals: 'ghi', conformity: 'jkl' },
    ...overrides,
  };
}

test('V1.4 Section 15: decide() passes all 56 canonical assertions', () => {
  const x = createPassingDecisionInput();
  let count = 0;
  const check = (
    patch: Partial<DecisionInput>,
    key: 'serve' | 'next',
    want: string
  ) => {
    assert.equal(decide({ ...x, ...patch })[key], want);
    count++;
  };

  check({}, 'next', 'ELIGIBLE');
  check({}, 'serve', 'SERVE');

  for (const k of LIVE_KEYS) {
    for (const v of [false, undefined] as const) {
      check({ [k]: v }, 'serve', 'BLOCK');
    }
  }
  for (const k of CHECK_KEYS) {
    for (const v of [false, undefined] as const) {
      check({ [k]: v }, 'next', 'REVIEW');
    }
  }

  check({ source: 'offline' }, 'next', 'RETRY');
  check({ source: 'offline', fresh: false }, 'serve', 'BLOCK');
  check({ diff: 'none', baselineMatches: true }, 'next', 'CHECKED');
  check({ diff: 'none' }, 'next', 'REVIEW');
  check({ diff: 'formula' }, 'next', 'REVIEW');
  check({ source: undefined }, 'next', 'REVIEW');

  assert.equal(count, 56);
});

test('V1.4 Section 16 M01-M06: source drift, PDF change, bad scrape, auto-publish, conflict, retroactive', () => {
  const base = createPassingDecisionInput();

  // M01: Footer/nav only change -> no rule diff, baseline matches -> CHECKED
  assert.equal(decide({ ...base, diff: 'none', baselineMatches: true }).next, 'CHECKED');

  // M02: Linked PDF replaced -> scalar or formula diff triggers re-evaluation
  assert.equal(decide({ ...base, diff: 'scalar', twoEvidence: false }).next, 'REVIEW');

  // M03: 200 login page / scanned PDF / bad headers / unit mismatch -> schemaOK/unitsOK false -> REVIEW
  assert.equal(decide({ ...base, schemaOK: false }).next, 'REVIEW');
  assert.equal(decide({ ...base, unitsOK: false }).next, 'REVIEW');

  // M04: Allowlisted scalar with dual evidence & all tests passing -> ELIGIBLE
  assert.equal(decide(base).next, 'ELIGIBLE');

  // M05: Conflicting sources or single evidence -> REVIEW (no prod change)
  assert.equal(decide({ ...base, twoEvidence: false }).next, 'REVIEW');

  // M06: Footnote, rounding, eligibility, or retroactive change -> REVIEW
  assert.equal(decide({ ...base, noTextChange: false }).next, 'REVIEW');
  assert.equal(decide({ ...base, noRetroactive: false }).next, 'REVIEW');
});

test('V1.4 Section 16 M07-M16: runtime scope isolation, freshness expiry, cache conflict, and incident dedup', () => {
  const nowValid = Date.parse('2027-01-05T12:00:00Z');
  const nowExpired = Date.parse('2027-01-15T00:00:01Z');
  const nowClockSkew = Date.parse('2026-12-20T00:00:00Z');

  // M07: Disabled scope isolated to specific IN county & date range
  const inDisabledManifest = createValidManifest({
    disabledScopes: [
      {
        jurisdiction: 'IN',
        localId: 'IN_MARION',
        effectiveFrom: '2027-01-01',
        effectiveToExclusive: '2027-10-01',
        reason: 'Pending updated county table',
      },
    ],
  });
  assert.equal(
    evaluateRuntimeRuleAccess({
      manifest: inDisabledManifest,
      nowMs: nowValid,
      jurisdiction: 'IN',
      localId: 'IN_MARION',
      taxYear: 2027,
      payDate: '2027-01-01',
    }).serve,
    'BLOCK'
  );
  assert.equal(
    evaluateRuntimeRuleAccess({
      manifest: inDisabledManifest,
      nowMs: nowValid,
      jurisdiction: 'IN',
      localId: 'IN_MARION',
      taxYear: 2026,
      payDate: '2026-12-31',
    }).serve,
    'SERVE'
  );
  assert.equal(
    evaluateRuntimeRuleAccess({
      manifest: inDisabledManifest,
      nowMs: nowValid,
      jurisdiction: 'IN',
      localId: 'IN_HAMILTON',
      taxYear: 2027,
      payDate: '2027-01-01',
    }).serve,
    'SERVE'
  );

  // M08: Missing WA employee ratio or unsupported PA locality -> BLOCK (never zero-fill)
  const missingDep = evaluateRuntimeRuleAccess({
    manifest: createValidManifest(),
    nowMs: nowValid,
    jurisdiction: 'WA',
    dependencyMissing: true,
  });
  assert.equal(missingDep.serve, 'BLOCK');
  assert.equal(missingDep.message, UNAVAILABLE_TAKE_HOME_MESSAGE);

  // M09: Unsupported new year (2028) -> BLOCK while 2026 remains SERVE
  assert.equal(
    evaluateRuntimeRuleAccess({
      manifest: createValidManifest(),
      nowMs: nowValid,
      jurisdiction: 'TX',
      taxYear: 2028,
    }).serve,
    'BLOCK'
  );
  assert.equal(
    evaluateRuntimeRuleAccess({
      manifest: createValidManifest(),
      nowMs: nowValid,
      jurisdiction: 'TX',
      taxYear: 2026,
    }).serve,
    'SERVE'
  );

  // M10: Expired manifest, clock skew, or cached release mismatch -> BLOCK
  assert.equal(
    evaluateRuntimeRuleAccess({ manifest: createValidManifest(), nowMs: nowExpired }).serve,
    'BLOCK'
  );
  assert.equal(
    evaluateRuntimeRuleAccess({ manifest: createValidManifest(), nowMs: nowClockSkew }).serve,
    'BLOCK'
  );
  assert.equal(
    evaluateRuntimeRuleAccess({
      manifest: createValidManifest({ releaseId: '2027.01.02-v1.4.1' }),
      nowMs: nowValid,
      expectedReleaseId: '2026.12.31-v1.4.0',
    }).serve,
    'BLOCK'
  );

  // M11: Stable incident key for alert deduplication
  assert.equal(buildIncidentKey('in', 'Local-Counties', '2027-01-01'), 'IN:local-counties:2027-01-01');

  // M12: Concurrent commit, unauthorized test edit, or AUTO_PUBLISH=false -> REVIEW
  const base = createPassingDecisionInput();
  assert.equal(decide({ ...base, headUnchanged: false }).next, 'REVIEW');
  assert.equal(decide({ ...base, onlyData: false }).next, 'REVIEW');
  assert.equal(decide({ ...base, autoEnabled: false }).next, 'REVIEW');

  // M13/M14: Live blocked while eligible candidate exists (degraded/rollback flow)
  const blockedWithCandidate = decide({ ...base, fresh: false });
  assert.equal(blockedWithCandidate.serve, 'BLOCK');
  assert.equal(blockedWithCandidate.next, 'ELIGIBLE');

  // M16: Every core 18 state passes when valid and blocks when dependency missing
  assert.equal(CORE_18_STATES.length, 18);
  for (const state of CORE_18_STATES) {
    assert.equal(
      evaluateRuntimeRuleAccess({
        manifest: createValidManifest(),
        nowMs: nowValid,
        jurisdiction: state,
        taxYear: 2026,
      }).serve,
      'SERVE'
    );
    assert.equal(
      evaluateRuntimeRuleAccess({
        manifest: createValidManifest(),
        nowMs: nowValid,
        jurisdiction: state,
        taxYear: 2026,
        dependencyMissing: true,
      }).serve,
      'BLOCK'
    );
  }

  // M10 digest conflict: stale bundle rule digest talking to newer manifest -> BLOCK
  const digestConflict = evaluateRuntimeRuleAccess({
    manifest: createValidManifest({ ruleDigests: { federal: 'new-hash', states: 'def' } }),
    nowMs: nowValid,
    expectedRuleDigests: { federal: 'old-hash', states: 'def' },
  });
  assert.equal(digestConflict.serve, 'BLOCK');
  assert.ok(digestConflict.reasons.includes('rule_digest_conflict:federal'));

  // 2027 carryover state isolation via verifiedStatesByYear:
  // CA 2027 (carryover) -> BLOCK; CA 2026 -> SERVE; TX/WA/IN 2027 -> SERVE
  const verifiedManifest = createValidManifest({
    verifiedStatesByYear: {
      '2026': [...CORE_18_STATES],
      '2027': ['TX', 'FL', 'NV', 'WA', 'IL', 'IN', 'MA', 'MO'],
    },
  });
  assert.equal(
    evaluateRuntimeRuleAccess({
      manifest: verifiedManifest,
      nowMs: nowValid,
      jurisdiction: 'CA',
      taxYear: 2027,
    }).serve,
    'BLOCK'
  );
  assert.equal(
    evaluateRuntimeRuleAccess({
      manifest: verifiedManifest,
      nowMs: nowValid,
      jurisdiction: 'CA',
      taxYear: 2026,
    }).serve,
    'SERVE'
  );
  for (const yr27Code of ['TX', 'WA', 'IN'] as const) {
    assert.equal(
      evaluateRuntimeRuleAccess({
        manifest: verifiedManifest,
        nowMs: nowValid,
        jurisdiction: yr27Code,
        localId: yr27Code === 'IN' ? 'IN_MARION' : undefined,
        taxYear: 2027,
      }).serve,
      'SERVE'
    );
  }
});

test('2027 locality restrictions apply even when state has a rule table', () => {
  const manifest = createValidManifest({ verifiedStatesByYear: { '2027': ['IN','PA'] } });
  const canServe = (jurisdiction: string, localId: string, payDate: string) =>
    evaluateRuntimeRuleAccess({ manifest, jurisdiction, localId, taxYear: 2027,
      payDate, nowMs: Date.parse(manifest.verifiedAt) + 1000 }).serve;
  assert.equal(canServe('PA', 'PA_NONE', '2027-01-01'), 'BLOCK');
  assert.equal(canServe('PA', 'PA_PHILA_RES', '2027-06-30'), 'SERVE');
  assert.equal(canServe('PA', 'PA_PHILA_RES', '2027-07-01'), 'BLOCK');
  assert.equal(canServe('IN', 'IN_NONE', '2027-01-01'), 'BLOCK');
});

test('manifestGuard distinguishes loading vs blocked states without flashing role="alert" on SSR', () => {
  const guardSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/lib/maintenance/manifestGuard.ts'),
    'utf8'
  );
  assert.ok(guardSrc.includes('loading: boolean;'));
  assert.ok(guardSrc.includes('RuleVerifyingPanel'));
  assert.ok(guardSrc.includes('if (access.loading) {'));
  assert.ok(guardSrc.includes("role: 'status'"));
  assert.ok(guardSrc.includes("const MANIFEST_URL = '/rule-manifest.json'"));
});
