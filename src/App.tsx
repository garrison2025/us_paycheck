import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import {
  RuleManifestBanner,
  RuleManifestProvider,
  useRuleManifestGuard,
} from './lib/maintenance/manifestGuard';
import { applyDocumentSeo, parseRoute, type AppRoute } from './lib/router';

export interface AppProps {
  initialPath?: string;
}

type AnyComponent = React.ComponentType<any>;

interface LoadedPages {
  home?: AnyComponent;
  hourly?: AnyComponent;
  reverse?: AnyComponent;
  paystub?: AnyComponent;
  contractor?: AnyComponent;
  state?: AnyComponent;
  overtime?: AnyComponent;
  tips?: AnyComponent;
  bonus?: AnyComponent;
  compare?: AnyComponent;
  methodology?: AnyComponent;
  about?: AnyComponent;
  privacy?: AnyComponent;
  terms?: AnyComponent;
  contact?: AnyComponent;
  'not-found'?: AnyComponent;
}

const loadedPages: LoadedPages = {};

const loadHome = () =>
  import('./pages/HomePage').then((m) => {
    loadedPages.home = m.HomePage;
    return { default: m.HomePage };
  });
const loadState = () =>
  import('./pages/StatePage').then((m) => {
    loadedPages.state = m.StatePage;
    return { default: m.StatePage };
  });
const loadBonus = () =>
  import('./pages/BonusTaxPage').then((m) => {
    loadedPages.bonus = m.BonusTaxPage;
    return { default: m.BonusTaxPage };
  });
const loadCompare = () =>
  import('./pages/ComparePage').then((m) => {
    loadedPages.compare = m.ComparePage;
    return { default: m.ComparePage };
  });
const loadContractor = () =>
  import('./pages/ContractorPage').then((m) => {
    loadedPages.contractor = m.ContractorPage;
    return { default: m.ContractorPage };
  });
const loadIntentPages = () =>
  import('./pages/IntentLandingPages').then((m) => {
    loadedPages.hourly = m.HourlyPaycheckPage;
    loadedPages.reverse = m.NetToGrossPage;
    loadedPages.paystub = m.PayStubCalculatorPage;
    return m;
  });
const loadOvertimeTips = () =>
  import('./pages/OvertimeTipsPages').then((m) => {
    loadedPages.overtime = m.OvertimeTaxPage;
    loadedPages.tips = m.TipTaxPage;
    return m;
  });
const loadTrustPages = () =>
  import('./pages/TrustPages').then((m) => {
    loadedPages.methodology = m.MethodologyPage;
    loadedPages.about = m.AboutPage;
    loadedPages.privacy = m.PrivacyPage;
    loadedPages.terms = m.TermsPage;
    loadedPages.contact = m.ContactPage;
    loadedPages['not-found'] = m.NotFoundPage;
    return m;
  });

const LazyHomePage = lazy(loadHome);
const LazyStatePage = lazy(loadState);
const LazyBonusTaxPage = lazy(loadBonus);
const LazyComparePage = lazy(loadCompare);
const LazyContractorPage = lazy(loadContractor);
const LazyHourlyPaycheckPage = lazy(() =>
  loadIntentPages().then((m) => ({ default: m.HourlyPaycheckPage }))
);
const LazyNetToGrossPage = lazy(() =>
  loadIntentPages().then((m) => ({ default: m.NetToGrossPage }))
);
const LazyPayStubCalculatorPage = lazy(() =>
  loadIntentPages().then((m) => ({ default: m.PayStubCalculatorPage }))
);
const LazyOvertimeTaxPage = lazy(() =>
  loadOvertimeTips().then((m) => ({ default: m.OvertimeTaxPage }))
);
const LazyTipTaxPage = lazy(() =>
  loadOvertimeTips().then((m) => ({ default: m.TipTaxPage }))
);
const LazyMethodologyPage = lazy(() =>
  loadTrustPages().then((m) => ({ default: m.MethodologyPage }))
);
const LazyAboutPage = lazy(() =>
  loadTrustPages().then((m) => ({ default: m.AboutPage }))
);
const LazyPrivacyPage = lazy(() =>
  loadTrustPages().then((m) => ({ default: m.PrivacyPage }))
);
const LazyTermsPage = lazy(() =>
  loadTrustPages().then((m) => ({ default: m.TermsPage }))
);
const LazyContactPage = lazy(() =>
  loadTrustPages().then((m) => ({ default: m.ContactPage }))
);
const LazyNotFoundPage = lazy(() =>
  loadTrustPages().then((m) => ({ default: m.NotFoundPage }))
);

/**
 * Preloads only the active route chunk before React hydration in `src/main.tsx`
 * so `hydrateRoot` renders synchronously with zero hydration mismatch or flash.
 */
export async function preloadRoute(pathname: string, search = ''): Promise<void> {
  const route = parseRoute(pathname, search);
  switch (route.page) {
    case 'home':
      await loadHome();
      return;
    case 'state':
      await loadState();
      return;
    case 'bonus':
      await loadBonus();
      return;
    case 'compare':
      await loadCompare();
      return;
    case 'contractor':
      await loadContractor();
      return;
    case 'hourly':
    case 'reverse':
    case 'paystub':
      await loadIntentPages();
      return;
    case 'overtime':
    case 'tips':
      await loadOvertimeTips();
      return;
    case 'methodology':
    case 'about':
    case 'privacy':
    case 'terms':
    case 'contact':
    case 'not-found':
      await loadTrustPages();
      return;
  }
}

export default function App({ initialPath }: AppProps = {}) {
  const [route, setRoute] = useState<AppRoute>(() => {
    if (initialPath !== undefined) {
      const [pathname, search = ''] = initialPath.split('?');
      return parseRoute(pathname, search ? `?${search}` : '');
    }
    if (typeof window !== 'undefined') {
      return parseRoute(window.location.pathname, window.location.search);
    }
    return parseRoute('/', '');
  });

  const [navNonce, setNavNonce] = useState(0);

  useEffect(() => {
    applyDocumentSeo(route);
  }, [route]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRoute(window.location.pathname, window.location.search));
      setNavNonce((n) => n + 1);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    const url = new URL(path, window.location.origin);
    window.history.pushState({}, '', `${url.pathname}${url.search}`);
    setRoute(parseRoute(url.pathname, url.search));
    setNavNonce((n) => n + 1);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleHomeModeSync = useCallback(
    (mode: 'stub' | 'verify' | 'reverse', nextSearch?: string) => {
      if (typeof window !== 'undefined') {
        let resolvedSearch: string;
        if (nextSearch !== undefined) {
          resolvedSearch = nextSearch;
        } else {
          const params = new URLSearchParams(window.location.search);
          if (mode === 'stub') {
            params.delete('mode');
          } else {
            params.set('mode', mode);
          }
          const qs = params.toString();
          resolvedSearch = qs ? `?${qs}` : '';
        }
        const nextPath = resolvedSearch ? `/${resolvedSearch}` : '/';
        if (`${window.location.pathname}${window.location.search}` !== nextPath) {
          window.history.replaceState({}, '', nextPath);
        }
      }
      setRoute((prev) =>
        prev.page === 'home'
          ? {
              page: 'home',
              initialMode: mode === 'stub' ? undefined : mode,
              search: typeof window !== 'undefined' ? window.location.search : prev.search,
            }
          : prev
      );
    },
    []
  );

  const handleStateModeSync = useCallback(
    (mode: 'stub' | 'verify' | 'reverse', nextSearch?: string) => {
      if (typeof window !== 'undefined') {
        let resolvedSearch: string;
        if (nextSearch !== undefined) {
          resolvedSearch = nextSearch;
        } else {
          const params = new URLSearchParams(window.location.search);
          if (mode === 'stub') {
            params.delete('mode');
          } else {
            params.set('mode', mode);
          }
          const qs = params.toString();
          resolvedSearch = qs ? `?${qs}` : '';
        }
        const nextUrl = `${window.location.pathname}${resolvedSearch}`;
        if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
          window.history.replaceState({}, '', nextUrl);
        }
      }
      setRoute((prev) =>
        prev.page === 'state'
          ? {
              ...prev,
              initialMode: mode === 'stub' ? undefined : mode,
              search: typeof window !== 'undefined' ? window.location.search : prev.search,
            }
          : prev
      );
    },
    []
  );

  const manifestJurisdiction = route.page === 'state' ? route.stateCode : undefined;
  const manifestGuard = useRuleManifestGuard(manifestJurisdiction);

  const HomeComp = loadedPages.home ?? LazyHomePage;
  const HourlyComp = loadedPages.hourly ?? LazyHourlyPaycheckPage;
  const ReverseComp = loadedPages.reverse ?? LazyNetToGrossPage;
  const PayStubComp = loadedPages.paystub ?? LazyPayStubCalculatorPage;
  const ContractorComp = loadedPages.contractor ?? LazyContractorPage;
  const StateComp = loadedPages.state ?? LazyStatePage;
  const OvertimeComp = loadedPages.overtime ?? LazyOvertimeTaxPage;
  const TipComp = loadedPages.tips ?? LazyTipTaxPage;
  const BonusComp = loadedPages.bonus ?? LazyBonusTaxPage;
  const CompareComp = loadedPages.compare ?? LazyComparePage;
  const MethodologyComp = loadedPages.methodology ?? LazyMethodologyPage;
  const AboutComp = loadedPages.about ?? LazyAboutPage;
  const PrivacyComp = loadedPages.privacy ?? LazyPrivacyPage;
  const TermsComp = loadedPages.terms ?? LazyTermsPage;
  const ContactComp = loadedPages.contact ?? LazyContactPage;
  const NotFoundComp = loadedPages['not-found'] ?? LazyNotFoundPage;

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
            <HomeComp
              initialMode={route.initialMode}
              urlSearch={route.search ?? ''}
              modeSyncNonce={navNonce}
              onModeSync={handleHomeModeSync}
              onNavigate={navigate}
            />
          )}
          {route.page === 'hourly' && (
            <HourlyComp
              urlSearch={route.search ?? ''}
              modeSyncNonce={navNonce}
              onNavigate={navigate}
            />
          )}
          {route.page === 'reverse' && (
            <ReverseComp
              urlSearch={route.search ?? ''}
              modeSyncNonce={navNonce}
              onNavigate={navigate}
            />
          )}
          {route.page === 'paystub' && (
            <PayStubComp
              urlSearch={route.search ?? ''}
              modeSyncNonce={navNonce}
              onNavigate={navigate}
            />
          )}
          {route.page === 'contractor' && <ContractorComp onNavigate={navigate} />}
          {route.page === 'state' && (
            <StateComp
              key={route.stateCode}
              stateCode={route.stateCode}
              initialMode={route.initialMode}
              urlSearch={route.search ?? ''}
              navSyncNonce={navNonce}
              onModeSync={handleStateModeSync}
              onNavigate={navigate}
            />
          )}
          {route.page === 'overtime' && (
            <OvertimeComp
              searchQuery={route.search ?? ''}
              navSyncNonce={navNonce}
              onNavigate={navigate}
            />
          )}
          {route.page === 'tips' && (
            <TipComp
              searchQuery={route.search ?? ''}
              navSyncNonce={navNonce}
              onNavigate={navigate}
            />
          )}
          {route.page === 'bonus' && (
            <BonusComp
              searchQuery={route.search ?? ''}
              navSyncNonce={navNonce}
              onNavigate={navigate}
            />
          )}
          {route.page === 'compare' && (
            <CompareComp
              searchQuery={route.search ?? ''}
              navSyncNonce={navNonce}
              onNavigate={navigate}
            />
          )}
          {route.page === 'methodology' && <MethodologyComp onNavigate={navigate} />}
          {route.page === 'about' && <AboutComp onNavigate={navigate} />}
          {route.page === 'privacy' && <PrivacyComp onNavigate={navigate} />}
          {route.page === 'terms' && <TermsComp onNavigate={navigate} />}
          {route.page === 'contact' && <ContactComp onNavigate={navigate} />}
          {route.page === 'not-found' && <NotFoundComp path={route.path} onNavigate={navigate} />}
        </Suspense>
      </Layout>
    </RuleManifestProvider>
  );
}
