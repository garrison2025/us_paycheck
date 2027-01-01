import { scenarioFragment, readScenario } from '../lib/privateLink';
import React, { useEffect, useState } from 'react';
import {
  RuleManifestBanner,
  RuleManifestProvider,
  useRuleManifestGuard,
} from '../lib/maintenance/manifestGuard';

export interface IslandManifestContextValue {
  clientSearch: string;
  syncNonce: number;
}

interface IslandManifestShellProps {
  jurisdiction?: string;
  children: (ctx: IslandManifestContextValue) => React.ReactNode;
}

/**
 * Wraps each hydrated Astro React island in V1.4's same-origin RuleManifestProvider
 * and safely synchronizes `readScenario()` only after hydration so query-string
 * URLs (e.g., `?loc=NY_NYC`, `?mode=verify`, `?a=CA`) never cause React #418 mismatches.
 */
export function IslandManifestShell({
  jurisdiction,
  children,
}: IslandManifestShellProps): React.ReactElement {
  const guard = useRuleManifestGuard(jurisdiction);
  const [clientSearch, setClientSearch] = useState<string>('');
  const [syncNonce, setSyncNonce] = useState<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (readScenario()) {
      setClientSearch(readScenario());
      setSyncNonce((n) => n + 1);
    }
    const onPopState = () => {
      setClientSearch(readScenario());
      setSyncNonce((n) => n + 1);
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  return (
    <RuleManifestProvider guard={guard}>
      <RuleManifestBanner guard={guard} />
      {children({ clientSearch, syncNonce })}
    </RuleManifestProvider>
  );
}

export function navigateMpa(path: string): void {
  if (typeof window === 'undefined') return;
  window.location.assign(path);
}

export function syncModeQueryInPlace(
  mode: 'stub' | 'verify' | 'reverse',
  nextSearch?: string
): void {
  if (typeof window === 'undefined') return;
  let resolvedSearch: string;
  if (nextSearch !== undefined) {
    resolvedSearch = nextSearch;
  } else {
    const params = new URLSearchParams(readScenario());
    if (mode === 'stub') {
      params.delete('mode');
    } else {
      params.set('mode', mode);
    }
    const qs = params.toString();
    resolvedSearch = qs ? `?${qs}` : '';
  }
  const nextUrl = `${window.location.pathname}${scenarioFragment(resolvedSearch)}`;
  if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== nextUrl) {
    window.history.replaceState({}, '', nextUrl);
  }
}
