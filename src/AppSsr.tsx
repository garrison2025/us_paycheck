import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import {
  RuleManifestBanner,
  RuleManifestProvider,
  useRuleManifestGuard,
} from './lib/maintenance/manifestGuard';
import { applyDocumentSeo, parseRoute, type AppRoute } from './lib/router';
import { BonusTaxPage } from './pages/BonusTaxPage';
import { ComparePage } from './pages/ComparePage';
import { ContractorPage } from './pages/ContractorPage';
import { HomePage } from './pages/HomePage';
import {
  HourlyPaycheckPage,
  NetToGrossPage,
  PayStubCalculatorPage,
} from './pages/IntentLandingPages';
import { OvertimeTaxPage, TipTaxPage } from './pages/OvertimeTipsPages';
import { StatePage } from './pages/StatePage';
import {
  AboutPage,
  ContactPage,
  MethodologyPage,
  NotFoundPage,
  PrivacyPage,
  TermsPage,
} from './pages/TrustPages';

export interface AppProps {
  initialPath?: string;
}

/**
 * Synchronous SSR entry used exclusively by `scripts/prerender.tsx` so `renderToString`
 * emits 100% complete HTML for all canonical routes without Suspense fallbacks.
 */
export default function AppSsr({ initialPath }: AppProps = {}) {
  const [route, setRoute] = useState<AppRoute>(() => {
    if (initialPath !== undefined) {
      const [pathname, search = ''] = initialPath.split('?');
      return parseRoute(pathname, search ? `?${search}` : '');
    }
    return parseRoute('/', '');
  });

  const [navNonce, setNavNonce] = useState(0);

  useEffect(() => {
    applyDocumentSeo(route);
  }, [route]);

  const navigate = useCallback((path: string) => {
    setRoute(parseRoute(path, ''));
    setNavNonce((n) => n + 1);
  }, []);

  const noopModeSync = useCallback((_mode: 'stub' | 'verify' | 'reverse', _nextSearch?: string) => {}, []);

  const manifestJurisdiction = route.page === 'state' ? route.stateCode : undefined;
  const manifestGuard = useRuleManifestGuard(manifestJurisdiction);

  return (
    <RuleManifestProvider guard={manifestGuard}>
      <Layout route={route} onNavigate={navigate}>
        <RuleManifestBanner guard={manifestGuard} />
        <Suspense
          fallback={
            <div className="max-w-7xl mx-auto px-4 py-12 font-mono text-xs text-[#54585A]">
              Loading calculator module…
            </div>
          }
        >
        {route.page === 'home' && (
          <HomePage
            initialMode={route.initialMode}
            urlSearch={route.search ?? ''}
            modeSyncNonce={navNonce}
            onModeSync={noopModeSync}
            onNavigate={navigate}
          />
        )}
        {route.page === 'hourly' && (
          <HourlyPaycheckPage
            urlSearch={route.search ?? ''}
            modeSyncNonce={navNonce}
            onNavigate={navigate}
          />
        )}
        {route.page === 'reverse' && (
          <NetToGrossPage
            urlSearch={route.search ?? ''}
            modeSyncNonce={navNonce}
            onNavigate={navigate}
          />
        )}
        {route.page === 'paystub' && (
          <PayStubCalculatorPage
            urlSearch={route.search ?? ''}
            modeSyncNonce={navNonce}
            onNavigate={navigate}
          />
        )}
        {route.page === 'contractor' && <ContractorPage onNavigate={navigate} />}
        {route.page === 'state' && (
          <StatePage
            key={route.stateCode}
            stateCode={route.stateCode}
            initialMode={route.initialMode}
            urlSearch={route.search ?? ''}
            navSyncNonce={navNonce}
            onModeSync={noopModeSync}
            onNavigate={navigate}
          />
        )}
        {route.page === 'overtime' && (
          <OvertimeTaxPage
            searchQuery={route.search ?? ''}
            navSyncNonce={navNonce}
            onNavigate={navigate}
          />
        )}
        {route.page === 'tips' && (
          <TipTaxPage
            searchQuery={route.search ?? ''}
            navSyncNonce={navNonce}
            onNavigate={navigate}
          />
        )}
        {route.page === 'bonus' && (
          <BonusTaxPage
            searchQuery={route.search ?? ''}
            navSyncNonce={navNonce}
            onNavigate={navigate}
          />
        )}
        {route.page === 'compare' && (
          <ComparePage
            searchQuery={route.search ?? ''}
            navSyncNonce={navNonce}
            onNavigate={navigate}
          />
        )}
        {route.page === 'methodology' && <MethodologyPage onNavigate={navigate} />}
        {route.page === 'about' && <AboutPage onNavigate={navigate} />}
        {route.page === 'privacy' && <PrivacyPage onNavigate={navigate} />}
        {route.page === 'terms' && <TermsPage onNavigate={navigate} />}
        {route.page === 'contact' && <ContactPage onNavigate={navigate} />}
        {route.page === 'not-found' && <NotFoundPage path={route.path} onNavigate={navigate} />}
        </Suspense>
      </Layout>
    </RuleManifestProvider>
  );
}
