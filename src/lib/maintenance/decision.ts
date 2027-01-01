/**
 * V1.4 Section 15 Publish Decision Gate & Section 13 Runtime Freshness Guard
 *
 * All boolean flags MUST be computed by trusted CI/verification jobs.
 * Missing or undefined flags default to deny (BLOCK / REVIEW).
 */

export interface DecisionInput {
  source?: 'ok' | 'offline' | string;
  diff?: 'none' | 'scalar' | 'formula' | string;
  baselineMatches?: boolean;
  // Live serving gates
  approved?: boolean;
  inPeriod?: boolean;
  fresh?: boolean;
  complete?: boolean;
  consistent?: boolean;
  noEffectiveConflict?: boolean;
  compatible?: boolean;
  // Auto-publish candidate gates
  schemaOK?: boolean;
  scopeOK?: boolean;
  contextOK?: boolean;
  allowlisted?: boolean;
  finalNotice?: boolean;
  twoEvidence?: boolean;
  unitsOK?: boolean;
  datesOK?: boolean;
  boundsOK?: boolean;
  noRetroactive?: boolean;
  noTextChange?: boolean;
  onlyData?: boolean;
  goldensOK?: boolean;
  regressionOK?: boolean;
  previewOK?: boolean;
  headUnchanged?: boolean;
  autoEnabled?: boolean;
}

export interface DecisionResult {
  serve: 'SERVE' | 'BLOCK';
  next: 'RETRY' | 'CHECKED' | 'ELIGIBLE' | 'REVIEW';
}

export const UNAVAILABLE_TAKE_HOME_MESSAGE =
  "We’re verifying the rules for this location and pay date. Take-home pay is temporarily unavailable.";

export const ENGINE_VERSION = '1.4.0';

export const CORE_18_STATES = [
  'TX',
  'CA',
  'NY',
  'FL',
  'IL',
  'GA',
  'NC',
  'NJ',
  'PA',
  'VA',
  'WA',
  'IN',
  'CO',
  'MD',
  'AZ',
  'MA',
  'MO',
  'NV',
] as const;

export interface DisabledScope {
  jurisdiction: string; // e.g. 'US', 'IN', 'PA'
  localId?: string;
  taxYear?: number;
  effectiveFrom?: string;
  effectiveToExclusive?: string;
  reason: string;
}

export interface RuleManifest {
  schemaVersion: string;
  releaseId: string;
  engineVersion: string;
  generatedAt: string;
  verifiedAt: string;
  freshUntil: string;
  maxFreshnessDays: number;
  autoPublishEnabled: boolean;
  supportedTaxYears: number[];
  core18States: string[];
  localFreshUntil?: Record<string,string>;
  verifiedStatesByYear?: Record<string, string[]>;
  disabledScopes: DisabledScope[];
  ruleDigests: Record<string, string>;
}

/**
 * Exact V1.4 Section 15 decision function.
 * `serve` decides whether the current live bundle may output full net pay.
 * `next` independently decides the next action for a detected candidate.
 */
export function decide(x: DecisionInput): DecisionResult {
  const all = (keys: ReadonlyArray<keyof DecisionInput>): boolean =>
    keys.every((k) => x[k] === true);

  const serve: 'SERVE' | 'BLOCK' = all([
    'approved',
    'inPeriod',
    'fresh',
    'complete',
    'consistent',
    'noEffectiveConflict',
    'compatible',
  ])
    ? 'SERVE'
    : 'BLOCK';

  let next: DecisionResult['next'] = 'REVIEW';
  if (x.source === 'offline') {
    next = 'RETRY';
  }
  if (x.source === 'ok' && all(['schemaOK', 'scopeOK', 'contextOK'])) {
    if (x.diff === 'none' && x.baselineMatches === true) {
      next = 'CHECKED';
    }
    if (
      x.diff === 'scalar' &&
      all([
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
      ])
    ) {
      next = 'ELIGIBLE';
    }
  }

  return { serve, next };
}

export interface RuntimeAccessCheckInput {
  manifest: RuleManifest | null;
  expectedEngineVersion?: string;
  nowMs?: number;
  jurisdiction?: string;
  localId?: string;
  taxYear?: number;
  payDate?: string;
  dependencyMissing?: boolean;
  expectedReleaseId?: string | null;
  expectedRuleDigests?: Record<string, string> | null;
}

export interface RuntimeAccessCheckResult {
  serve: 'SERVE' | 'BLOCK';
  reasons: string[];
  message: string | null;
}

function isDateInHalfOpenRange(
  dateIso: string,
  fromIso?: string,
  toExclusiveIso?: string
): boolean {
  if (fromIso && dateIso < fromIso) return false;
  if (toExclusiveIso && dateIso >= toExclusiveIso) return false;
  return true;
}

/**
 * Evaluates whether the browser runtime may serve full net-pay calculations
 * under V1.4 Section 13 (14-day freshness, clock sanity, version match, disabled scopes).
 */
export function evaluateRuntimeRuleAccess(
  params: RuntimeAccessCheckInput
): RuntimeAccessCheckResult {
  const {
    manifest,
    expectedEngineVersion = ENGINE_VERSION,
    nowMs = Date.now(),
    jurisdiction,
    localId,
    taxYear,
    payDate,
    dependencyMissing = false,
    expectedReleaseId = null,
    expectedRuleDigests = null,
  } = params;

  const reasons: string[] = [];

  if (!manifest) {
    reasons.push('manifest_unavailable');
  } else {
    if (manifest.engineVersion !== expectedEngineVersion) {
      reasons.push('engine_version_mismatch');
    }
    if (expectedReleaseId && manifest.releaseId !== expectedReleaseId) {
      reasons.push('release_version_conflict');
    }
    if (expectedRuleDigests) {
      for (const [key, expectedDigest] of Object.entries(expectedRuleDigests)) {
        if (manifest.ruleDigests?.[key] !== expectedDigest) {
          reasons.push(`rule_digest_conflict:${key}`);
        }
      }
    }

    const verifiedMs = Date.parse(manifest.verifiedAt);
    const freshUntilMs = Date.parse(manifest.freshUntil);
    const maxWindowMs = (manifest.maxFreshnessDays || 14) * 24 * 60 * 60 * 1000;

    if (!Number.isFinite(verifiedMs) || !Number.isFinite(freshUntilMs)) {
      reasons.push('invalid_manifest_timestamps');
    } else {
      // Guard against device clock skewed far behind verifiedAt (> 24h) or past freshUntil
      if (nowMs < verifiedMs - 24 * 60 * 60 * 1000) {
        reasons.push('device_clock_skew');
      }
      if (nowMs >= freshUntilMs || nowMs - verifiedMs > maxWindowMs) {
        reasons.push('manifest_expired');
      }
    }

    if (taxYear !== undefined && !manifest.supportedTaxYears.includes(taxYear)) {
      reasons.push('unsupported_tax_year');
    }

    if (
      manifest.verifiedStatesByYear &&
      taxYear !== undefined &&
      jurisdiction !== undefined &&
      jurisdiction !== 'US' &&
      jurisdiction !== '*'
    ) {
      const yearList = manifest.verifiedStatesByYear[String(taxYear)];
      if (!Array.isArray(yearList) || !yearList.includes(jurisdiction)) {
        reasons.push(`unverified_scope:${jurisdiction}:${taxYear}`);
      }
    }

    if (taxYear === 2027 && jurisdiction && jurisdiction !== 'US' && jurisdiction !== '*' && manifest.localFreshUntil) {
      const deadline = Date.parse(manifest.localFreshUntil[jurisdiction]);
      if (!Number.isFinite(deadline) || nowMs >= deadline) reasons.push('local_expired');
    }
    if (taxYear === 2027 && jurisdiction === 'PA' &&
        (!localId || !['PA_PHILA_RES', 'PA_PHILA_NONRES'].includes(localId) ||
        !payDate || payDate >= '2027-07-01')) reasons.push('pa_local_review');
    if (taxYear === 2027 && jurisdiction === 'IN' && (!localId || localId === 'IN_NONE'))
      reasons.push('county_required');
    if (manifest.disabledScopes && manifest.disabledScopes.length > 0) {
      for (const scope of manifest.disabledScopes) {
        const matchesJurisdiction =
          scope.jurisdiction === 'US' ||
          scope.jurisdiction === '*' ||
          (jurisdiction !== undefined && scope.jurisdiction === jurisdiction);
        const matchesLocal = !scope.localId || scope.localId === localId;
        const matchesYear = scope.taxYear === undefined || scope.taxYear === taxYear;
        const matchesDate =
          !payDate ||
          isDateInHalfOpenRange(payDate, scope.effectiveFrom, scope.effectiveToExclusive);

        if (matchesJurisdiction && matchesLocal && matchesYear && matchesDate) {
          reasons.push(`disabled_scope:${scope.jurisdiction}`);
        }
      }
    }
  }

  if (dependencyMissing) {
    reasons.push('missing_required_dependency');
  }

  const serve = decide({
    approved:
      manifest !== null &&
      !reasons.some((r) => r.startsWith('disabled_scope:')) &&
      !reasons.some((r) => r.startsWith('unverified_scope:')),
    inPeriod: !reasons.includes('unsupported_tax_year'),
    fresh:
      !reasons.includes('manifest_expired') &&
      !reasons.includes('invalid_manifest_timestamps') &&
      !reasons.includes('device_clock_skew'),
    complete: !dependencyMissing && manifest !== null && reasons.length === 0,
    consistent:
      !reasons.includes('release_version_conflict') &&
      !reasons.some((r) => r.startsWith('rule_digest_conflict:')),
    noEffectiveConflict: !reasons.some((r) => r.startsWith('disabled_scope:')),
    compatible: !reasons.includes('engine_version_mismatch'),
  }).serve;

  return {
    serve,
    reasons,
    message: serve === 'BLOCK' ? UNAVAILABLE_TAKE_HOME_MESSAGE : null,
  };
}

/**
 * Generates a stable deduplication key for GitHub Incident Issues (V1.4 Section 13).
 */
export function buildIncidentKey(
  jurisdiction: string,
  ruleGroup: string,
  effectiveFrom: string
): string {
  return `${jurisdiction.toUpperCase()}:${ruleGroup.toLowerCase()}:${effectiveFrom}`;
}
