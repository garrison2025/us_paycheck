import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useRef,
} from 'react';
import {
  BUILD_ENGINE_VERSION,
  BUILD_RELEASE_ID,
  BUILD_RULE_DIGESTS,
} from './buildStamp';
import {
  UNAVAILABLE_TAKE_HOME_MESSAGE,
  evaluateRuntimeRuleAccess,
  type RuleManifest,
} from './decision';

export interface ManifestGuardState {
  status: 'loading' | 'verified' | 'blocked';
  manifest: RuleManifest | null;
  initialReleaseId: string | null;
  reasons: string[];
  message: string | null;
  lastCheckedAt: string | null;
  revalidate: (targets?: RuntimeScopeQuery[]) => Promise<boolean>;
}

export interface RuntimeScopeQuery {
  jurisdiction?: string;
  localId?: string;
  taxYear?: number;
  payDate?: string;
  dependencyMissing?: boolean;
}

export interface RuntimeScopeAccess {
  blocked: boolean;
  loading: boolean;
  message: string | null;
  reasons: string[];
  revalidate: (targets?: RuntimeScopeQuery[]) => Promise<boolean>;
}

const MANIFEST_URL = '/rule-manifest.json';
const FETCH_TIMEOUT_MS = 6000;

let sharedManifestFetch: Promise<RuleManifest> | null = null;

function fetchLiveManifest(): Promise<RuleManifest> {
  if (!sharedManifestFetch) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    sharedManifestFetch = fetch(MANIFEST_URL, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Manifest HTTP ${response.status}`);
        }
        return (await response.json()) as RuleManifest;
      })
      .finally(() => {
        window.clearTimeout(timer);
        sharedManifestFetch = null;
      });
  }
  return sharedManifestFetch;
}

const DEFAULT_GUARD_STATE: ManifestGuardState = {
  status: 'loading',
  manifest: null,
  initialReleaseId: null,
  reasons: [],
  message: null,
  lastCheckedAt: null,
  revalidate: async () => false,
};

const RuleManifestContext = createContext<ManifestGuardState>(DEFAULT_GUARD_STATE);

export function RuleManifestProvider({
  guard,
  children,
}: {
  guard: ManifestGuardState;
  children: React.ReactNode;
}): React.ReactElement {
  return React.createElement(RuleManifestContext.Provider, { value: guard }, children);
}

/**
 * Fetches same-origin `/rule-manifest.json` with `no-store` and verifies
 * freshness (<= 14 days), version consistency, and disabled scopes on mount
 * and whenever the user returns to the tab (V1.4 Section 13).
 */
export function useRuleManifestGuard(jurisdiction?: string): ManifestGuardState {
  const [status, setStatus] = useState<'loading' | 'verified' | 'blocked'>('loading');
  const [manifest, setManifest] = useState<RuleManifest | null>(null);
  const [reasons, setReasons] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);

  const requestId = useRef(0);
  const inFlightRef = useRef(false);
  const lastTriggerMsRef = useRef(0);
  const revalidate = useCallback(async (targets: RuntimeScopeQuery[] = []) => {
    const id = ++requestId.current;
    if (typeof window === 'undefined' || typeof fetch === 'undefined') {
      return false;
    }

    inFlightRef.current = true;
    lastTriggerMsRef.current = Date.now();

    try {
      const data = await fetchLiveManifest();

      const evaluation = evaluateRuntimeRuleAccess({
        manifest: data,
        expectedEngineVersion: BUILD_ENGINE_VERSION,
        jurisdiction,
        expectedReleaseId: BUILD_RELEASE_ID,
        expectedRuleDigests: BUILD_RULE_DIGESTS,
      });

      if (id !== requestId.current) return false;
      setManifest(data);
      setReasons(evaluation.reasons);
      setMessage(evaluation.message);
      setStatus(evaluation.serve === 'SERVE' ? 'verified' : 'blocked');
      setLastCheckedAt(new Date().toISOString());
      return evaluation.serve === 'SERVE' && targets.every(target =>
        evaluateRuntimeRuleAccess({ ...target, manifest: data,
          expectedEngineVersion: BUILD_ENGINE_VERSION, expectedReleaseId: BUILD_RELEASE_ID,
          expectedRuleDigests: BUILD_RULE_DIGESTS }).serve === 'SERVE');
    } catch {
      if (id !== requestId.current) return false;
      setManifest(null);
      setStatus('blocked');
      setReasons(['manifest_fetch_failed']);
      setMessage(UNAVAILABLE_TAKE_HOME_MESSAGE);
      setLastCheckedAt(new Date().toISOString());
      return false;
    } finally {
      if (id === requestId.current) {
        inFlightRef.current = false;
      }
    }
  }, [jurisdiction]);

  useEffect(() => {
    void revalidate();

    const maybeAutoRevalidate = () => {
      if (inFlightRef.current || Date.now() - lastTriggerMsRef.current < 500) {
        return;
      }
      void revalidate();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        maybeAutoRevalidate();
      }
    };
    const onFocus = () => {
      maybeAutoRevalidate();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onFocus);
    };
  }, [revalidate]);

  useEffect(() => {
    if (!manifest || status !== 'verified') return;
    const expiry = Date.parse(manifest.freshUntil) - Date.now();
    const timer = window.setTimeout(() => {
      if (Date.now() >= Date.parse(manifest.freshUntil)) setStatus('blocked');
      void revalidate();
    }, Math.max(0, Math.min(expiry, 300_000)));
    return () => window.clearTimeout(timer);
  }, [manifest, status, revalidate]);

  return {
    status,
    manifest,
    initialReleaseId: BUILD_RELEASE_ID,
    reasons,
    message,
    lastCheckedAt,
    revalidate,
  };
}

/**
 * Evaluates whether a specific calculator scope (jurisdiction, localId, taxYear, payDate)
 * may display net-pay results, reverse gross-up results, or exports (V1.4 Section 13 / M07-M10).
 * Net amounts stay hidden during SSR and until the live manifest is validated.
 */
export function useRuleManifestScope(scope: RuntimeScopeQuery): RuntimeScopeAccess {
  const guard = useContext(RuleManifestContext);

  return useMemo(() => {
    if (typeof window === 'undefined' || guard.status === 'loading') {
      return {
        blocked: true,
        loading: true,
        message: null,
        reasons: [],
        revalidate: () => guard.revalidate([scope]),
      };
    }

    if (!guard.manifest || guard.status === 'blocked') {
      return {
        blocked: true,
        loading: false,
        message: guard.message ?? UNAVAILABLE_TAKE_HOME_MESSAGE,
        reasons: guard.reasons,
        revalidate: () => guard.revalidate([scope]),
      };
    }

    const evaluation = evaluateRuntimeRuleAccess({
      manifest: guard.manifest,
      expectedEngineVersion: BUILD_ENGINE_VERSION,
      jurisdiction: scope.jurisdiction,
      localId: scope.localId,
      taxYear: scope.taxYear,
      payDate: scope.payDate,
      dependencyMissing: scope.dependencyMissing,
      expectedReleaseId: BUILD_RELEASE_ID,
      expectedRuleDigests: BUILD_RULE_DIGESTS,
    });

    return {
      blocked: evaluation.serve !== 'SERVE',
      loading: false,
      message: evaluation.message,
      reasons: evaluation.reasons,
      revalidate: () => guard.revalidate([scope]),
    };
  }, [
    guard.initialReleaseId,
    guard.manifest,
    guard.message,
    guard.reasons,
    guard.revalidate,
    guard.status,
    scope.dependencyMissing,
    scope.jurisdiction,
    scope.localId,
    scope.payDate,
    scope.taxYear,
  ]);
}

/**
 * Evaluates multiple calculator scopes (e.g., multi-offer state comparisons) in a single
 * hook call and blocks if any active scope fails V1.4 runtime verification.
 */
export function useRuleManifestScopes(scopes: RuntimeScopeQuery[]): RuntimeScopeAccess {
  const guard = useContext(RuleManifestContext);
  const scopeKey = JSON.stringify(scopes);

  return useMemo(() => {
    if (typeof window === 'undefined' || guard.status === 'loading') {
      return {
        blocked: true,
        loading: true,
        message: null,
        reasons: [],
        revalidate: () => guard.revalidate(scopes),
      };
    }

    if (!guard.manifest || guard.status === 'blocked') {
      return {
        blocked: true,
        loading: false,
        message: guard.message ?? UNAVAILABLE_TAKE_HOME_MESSAGE,
        reasons: guard.reasons,
        revalidate: () => guard.revalidate(scopes),
      };
    }

    const targets = scopes.length > 0 ? scopes : [{}];
    const combinedReasons = new Set<string>();
    let firstMessage: string | null = null;
    let anyBlocked = false;

    for (const scope of targets) {
      const evaluation = evaluateRuntimeRuleAccess({
        manifest: guard.manifest,
        expectedEngineVersion: BUILD_ENGINE_VERSION,
        jurisdiction: scope.jurisdiction,
        localId: scope.localId,
        taxYear: scope.taxYear,
        payDate: scope.payDate,
        dependencyMissing: scope.dependencyMissing,
        expectedReleaseId: BUILD_RELEASE_ID,
        expectedRuleDigests: BUILD_RULE_DIGESTS,
      });
      if (evaluation.serve !== 'SERVE') {
        anyBlocked = true;
        if (!firstMessage && evaluation.message) {
          firstMessage = evaluation.message;
        }
        for (const r of evaluation.reasons) {
          combinedReasons.add(r);
        }
      }
    }

    return {
      blocked: anyBlocked,
      loading: false,
      message: anyBlocked ? (firstMessage ?? UNAVAILABLE_TAKE_HOME_MESSAGE) : null,
      reasons: Array.from(combinedReasons),
      revalidate: () => guard.revalidate(scopes),
    };
  }, [
    guard.initialReleaseId,
    guard.manifest,
    guard.message,
    guard.reasons,
    guard.revalidate,
    guard.status,
    scopeKey,
  ]);
}

export function RuleManifestBanner({
  guard,
}: {
  guard: ManifestGuardState;
}): React.ReactElement | null {
  if (guard.status !== 'blocked') {
    return null;
  }

  return React.createElement(
    'div',
    {
      role: 'alert',
      'data-testid': 'rule-manifest-blocked-banner',
      className:
        'bg-[#1B1D1E] text-[#FCFCFA] border-b border-[#C4F82A]/50 px-4 py-3 text-sm',
    },
    React.createElement(
      'div',
      {
        className:
          'max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3',
      },
      React.createElement(
        'p',
        { className: 'font-medium' },
        guard.message ?? UNAVAILABLE_TAKE_HOME_MESSAGE
      ),
      React.createElement(
        'button',
        {
          type: 'button',
          onClick: () => {
            void guard.revalidate();
          },
          className:
            'px-3 py-1 rounded-[4px] bg-[#C4F82A] text-[#0B0D0E] font-mono text-xs font-semibold hover:opacity-90 cursor-pointer',
        },
        'Re-verify Rules'
      )
    )
  );
}

/**
 * Calm neutral placeholder shown during SSR and brief manifest validation
 * so verified pages never flash a false-alarm `role="alert"` error banner
 * or shift layout height while `/rule-manifest.json` loads.
 */
export function RuleVerifyingPanel({
  scopeLabel,
}: {
  scopeLabel?: string;
}): React.ReactElement {
  return React.createElement(
    'div',
    {
      role: 'status',
      'aria-live': 'polite',
      'data-testid': 'rule-manifest-loading-panel',
      className:
        'bg-[#F7F7F3] text-[#0B0D0E] rounded-[4px] border border-[#D4D4CC] p-6 min-h-[260px] flex flex-col justify-center space-y-3',
    },
    React.createElement(
      'p',
      { className: 'font-mono text-[11px] uppercase tracking-[0.14em] text-[#54585A]' },
      scopeLabel ? `[ verifying rules · ${scopeLabel} ]` : '[ verifying tax rules ]'
    ),
    React.createElement(
      'p',
      { className: 'text-base font-semibold text-[#0B0D0E] leading-relaxed' },
      'Verifying 2027 tax rules…'
    ),
    React.createElement(
      'p',
      { className: 'text-xs text-[#4D5154] leading-relaxed max-w-xl' },
      'Checking the live local rule manifest before displaying take-home pay estimates, reverse gross-up results, or exports.'
    )
  );
}

/**
 * Hard-blocking replacement card rendered in place of take-home pay readouts,
 * reverse net-to-gross results, and CSV/Print exports whenever the active scope
 * fails V1.4 runtime verification.
 */
export function RuleUnavailablePanel({
  access,
  scopeLabel,
  onSwitchTo2026,
  switch2026Label,
}: {
  access: RuntimeScopeAccess;
  scopeLabel?: string;
  onSwitchTo2026?: () => void;
  switch2026Label?: string;
}): React.ReactElement {
  if (access.loading) {
    return React.createElement(RuleVerifyingPanel, { scopeLabel });
  }

  const canSwitchTo2026 =
    Boolean(onSwitchTo2026) &&
    access.reasons.some(
      (r) =>
        r.endsWith(':2027') ||
        r === 'local_expired' ||
        r === 'pa_local_review' ||
        r === 'county_required'
    ) &&
    !access.reasons.includes('manifest_expired') &&
    !access.reasons.includes('manifest_fetch_failed');

  return React.createElement(
    'div',
    {
      role: 'alert',
      'data-testid': 'rule-manifest-blocked-panel',
      className:
        'bg-[#0B0D0E] text-[#FCFCFA] rounded-[4px] border border-[#C4F82A]/60 p-6 space-y-4',
    },
    React.createElement(
      'div',
      { className: 'space-y-1.5' },
      React.createElement(
        'p',
        { className: 'font-mono text-[11px] uppercase tracking-[0.14em] text-[#C4F82A]' },
        scopeLabel ? `[ rule verification hold · ${scopeLabel} ]` : '[ rule verification hold ]'
      ),
      React.createElement(
        'p',
        { className: 'text-base font-semibold text-white leading-relaxed' },
        access.message ?? UNAVAILABLE_TAKE_HOME_MESSAGE
      ),
      React.createElement(
        'p',
        { className: 'text-xs text-[#A2A8AC] leading-relaxed' },
        'Net-pay figures, reverse gross-up results, and CSV/print exports are hidden for this scope until verified tax rules are confirmed. You may switch to another verified state or pay date, or retry verification below.'
      )
    ),
    React.createElement(
      'div',
      { className: 'flex flex-wrap items-center gap-3 pt-1' },
      canSwitchTo2026
        ? React.createElement(
            'button',
            {
              type: 'button',
              'data-testid': 'switch-to-2026-btn',
              onClick: onSwitchTo2026,
              className:
                'px-4 py-2 rounded-[3px] bg-[#C4F82A] text-[#0B0D0E] font-mono text-xs font-semibold hover:opacity-90 cursor-pointer',
            },
            switch2026Label ?? 'Switch to Verified 2026'
          )
        : null,
      React.createElement(
        'button',
        {
          type: 'button',
          onClick: () => {
            void access.revalidate();
          },
          className: canSwitchTo2026
            ? 'px-4 py-2 rounded-[3px] border border-white/30 bg-transparent text-white font-mono text-xs font-medium hover:bg-white/10 cursor-pointer'
            : 'px-4 py-2 rounded-[3px] bg-[#C4F82A] text-[#0B0D0E] font-mono text-xs font-semibold hover:opacity-90 cursor-pointer',
        },
        'Re-verify Rules'
      )
    )
  );
}
