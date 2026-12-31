import { ArrowUpRight, ChevronDown, Menu, Search, X } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_CANONICAL_PATHS, type AppRoute } from '../lib/router';
import {
  buildStudioSearchCatalog,
  matchesStateDirectoryQuery,
  searchStudioCatalog,
} from '../lib/searchIndex';
import { CITY_LANDING_PAGES } from '../lib/tax/cityPages';
import { getAllStates } from '../lib/tax/states';

interface LayoutProps {
  route: AppRoute;
  onNavigate: (path: string) => void;
  children: React.ReactNode;
}

export function Layout({ route, onNavigate, children }: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileStatesOpen, setMobileStatesOpen] = useState(false);
  const [statesMenuOpen, setStatesMenuOpen] = useState(false);
  const [statesSearch, setStatesSearch] = useState('');
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [quickSearchQuery, setQuickSearchQuery] = useState('');
  const [quickSearchIndex, setQuickSearchIndex] = useState(0);
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const statesDropdownRef = useRef<HTMLDivElement | null>(null);
  const quickSearchInputRef = useRef<HTMLInputElement | null>(null);
  const allStates = getAllStates(2026);
  const searchCatalog = useMemo(() => buildStudioSearchCatalog(), []);
  const quickSearchResults = useMemo(
    () => searchStudioCatalog(quickSearchQuery, searchCatalog, 8),
    [quickSearchQuery, searchCatalog]
  );
  const filteredNavStates = statesSearch.trim()
    ? allStates.filter((s) => matchesStateDirectoryQuery(s, statesSearch, 2026))
    : allStates;
  const tierA = filteredNavStates.filter((s) => s.tier === 'A');
  const tierB = filteredNavStates.filter((s) => s.tier === 'B');
  const tierC = filteredNavStates.filter((s) => s.tier === 'C');

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (statesDropdownRef.current && !statesDropdownRef.current.contains(e.target as Node)) {
        setStatesMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStatesMenuOpen(false);
        setMobileMenuOpen(false);
        setQuickSearchOpen(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setStatesMenuOpen(false);
        setMobileMenuOpen(false);
        setQuickSearchOpen((v) => !v);
        return;
      }
      if (
        e.key === '/' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        !(e.target instanceof HTMLSelectElement)
      ) {
        e.preventDefault();
        setStatesMenuOpen(false);
        setMobileMenuOpen(false);
        setQuickSearchOpen(true);
      }
    };
    let rafId: number | null = null;
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        const y = window.scrollY;
        setHeaderScrolled(y > 12);
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        setScrollProgress(docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0);
      });
    };

    window.addEventListener('mousedown', onOutsideClick);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('mousedown', onOutsideClick);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    if (quickSearchOpen) {
      setQuickSearchIndex(0);
      requestAnimationFrame(() => quickSearchInputRef.current?.focus());
    }
  }, [quickSearchOpen]);

  useEffect(() => {
    setQuickSearchIndex(0);
  }, [quickSearchQuery]);

  useEffect(() => {
    setHeaderScrolled(false);
    setScrollProgress(0);
  }, [route]);

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setMobileMenuOpen(false);
    setMobileStatesOpen(false);
    setStatesMenuOpen(false);
    setStatesSearch('');
    setQuickSearchOpen(false);
    setQuickSearchQuery('');
    onNavigate(path);
  };

  const resolveSearchEntryHref = (entry: { path: string; localId?: string }): string => {
    if (!entry.localId) return entry.path;
    if (entry.path.includes('loc=')) return entry.path;
    const sep = entry.path.includes('?') ? '&' : '?';
    return `${entry.path}${sep}loc=${encodeURIComponent(entry.localId)}`;
  };

  const navigateFromSearch = (path: string) => {
    setQuickSearchOpen(false);
    setQuickSearchQuery('');
    onNavigate(path);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FCFCFA] bg-warp-columns text-[#0B0D0E]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#0B0D0E] focus:text-[#C4F82A] focus:font-mono focus:text-xs focus:rounded-[3px] focus:outline-none focus:ring-2 focus:ring-[#C4F82A]"
      >
        Skip to main content
      </a>
      {/* Warp Precision Blueprint 3-Zone Header */}
      <header
        className={`sticky top-0 z-30 border-b bg-[#FCFCFA]/95 backdrop-blur-sm transition-[box-shadow,border-color] duration-200 ${
          headerScrolled
            ? 'border-[#C9C9C0] shadow-[0_8px_24px_-16px_rgba(11,13,14,0.22)]'
            : 'border-[#DCDCD5]'
        }`}
      >
        <div className="max-w-[1260px] mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 lg:gap-6 xl:gap-8">
          {/* Zone 1: Crisp Geometric Wordmark */}
          <a
            href="/"
            onClick={(e) => handleLink(e, '/')}
            className="font-blueprint text-lg font-bold tracking-tight text-[#0B0D0E] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D0E] rounded-[2px]"
          >
            PAYCHECK STUDIO
          </a>

          {/* Zone 2: Clean Single-Line Navigation with 18-State Mega Dropdown */}
          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-5 xl:gap-7">
            <a
              href="/"
              onClick={(e) => handleLink(e, '/')}
              aria-current={route.page === 'home' && route.initialMode !== 'verify' ? 'page' : undefined}
              className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 ${
                route.page === 'home' && route.initialMode !== 'verify'
                  ? 'text-[#0B0D0E] underline decoration-[#C4F82A] decoration-2 underline-offset-8'
                  : 'text-[#4D5154] hover:text-[#0B0D0E]'
              }`}
            >
              Calculator
            </a>

            <div className="relative" ref={statesDropdownRef}>
              <button
                type="button"
                onClick={() => setStatesMenuOpen((v) => !v)}
                aria-expanded={statesMenuOpen}
                className={`inline-flex items-center gap-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer ${
                  route.page === 'state'
                    ? 'text-[#0B0D0E] underline decoration-[#C4F82A] decoration-2 underline-offset-8'
                    : 'text-[#4D5154] hover:text-[#0B0D0E]'
                }`}
              >
                <span>States (50+DC)</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    statesMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {statesMenuOpen && (
                <div className="warp-dropdown-enter absolute left-1/2 -translate-x-1/2 top-full mt-3 w-[680px] bg-white border border-[#0B0D0E] rounded-[4px] shadow-[0_20px_48px_-16px_rgba(11,13,14,0.22)] overflow-hidden z-40">
                  <div className="px-5 py-2.5 bg-[#0B0D0E] text-[#FCFCFA] flex items-center justify-between gap-3 font-mono text-[11px]">
                    <span>[ all 50 states + dc · verified engines ]</span>
                    <span className="text-[#C4F82A]">2026 &amp; 2027</span>
                  </div>
                  <div className="px-4 py-2.5 bg-[#F7F7F3] border-b border-[#E5E5DF] flex items-center gap-2">
                    <Search className="w-3.5 h-3.5 text-[#6B7073] shrink-0" aria-hidden="true" />
                    <input
                      type="text"
                      value={statesSearch}
                      onChange={(e) => setStatesSearch(e.target.value)}
                      placeholder="Filter states, cities, programs, or forms (e.g. NYC, CASDI, DE 4, TX)..."
                      aria-label="Filter state calculators in menu"
                      className="w-full bg-transparent font-mono text-xs text-[#0B0D0E] placeholder:text-[#7A7F82] focus:outline-none"
                    />
                    {statesSearch && (
                      <button
                        type="button"
                        onClick={() => setStatesSearch('')}
                        aria-label="Clear menu state filter"
                        className="text-[#6B7073] hover:text-[#0B0D0E] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="p-4 grid grid-cols-3 gap-4 max-h-[360px] overflow-y-auto">
                    {[
                      { title: `0% Tax (${tierA.length})`, items: tierA },
                      { title: `Flat Tax (${tierB.length})`, items: tierB },
                      { title: `Progressive & DC (${tierC.length})`, items: tierC },
                    ].map((group) => (
                      <div key={group.title} className="space-y-1.5">
                        <p className="font-mono text-[11px] font-semibold text-[#54585A] sticky top-0 bg-white pb-1 border-b border-[#ECECE6]">
                          {group.title}
                        </p>
                        {group.items.length === 0 ? (
                          <p className="font-mono text-[11px] text-[#8A8F93] px-2 py-1">No matches</p>
                        ) : (
                          <ul className="space-y-0.5">
                            {group.items.map((st) => (
                              <li key={st.code}>
                                <a
                                  href={`/paycheck-calculator/${st.slug}/`}
                                  title={`${st.primaryKeyword} (2026 & 2027)`}
                                  onClick={(e) => handleLink(e, `/paycheck-calculator/${st.slug}/`)}
                                  className="group flex items-center justify-between px-2 py-1 rounded-[2px] text-xs text-[#25282A] hover:bg-[#F3F3EE] hover:text-[#0B0D0E] transition-colors"
                                >
                                  <span className="font-medium truncate group-hover:translate-x-0.5 transition-transform duration-150">
                                    {st.name}
                                  </span>
                                  <span className="font-mono text-[11px] text-[#6B7073] group-hover:text-[#0B0D0E] ml-1 shrink-0 transition-colors">
                                    {st.code}
                                  </span>
                                </a>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <a
              href="/overtime-tax-calculator/"
              onClick={(e) => handleLink(e, '/overtime-tax-calculator/')}
              aria-current={route.page === 'overtime' || route.page === 'tips' ? 'page' : undefined}
              className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 ${
                route.page === 'overtime' || route.page === 'tips'
                  ? 'text-[#0B0D0E] underline decoration-[#C4F82A] decoration-2 underline-offset-8'
                  : 'text-[#4D5154] hover:text-[#0B0D0E]'
              }`}
            >
              Overtime &amp; Tips
            </a>

            <a
              href="/bonus-tax-calculator/"
              onClick={(e) => handleLink(e, '/bonus-tax-calculator/')}
              aria-current={route.page === 'bonus' ? 'page' : undefined}
              className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 ${
                route.page === 'bonus'
                  ? 'text-[#0B0D0E] underline decoration-[#C4F82A] decoration-2 underline-offset-8'
                  : 'text-[#4D5154] hover:text-[#0B0D0E]'
              }`}
            >
              Bonus Tax
            </a>

            <a
              href="/compare/"
              onClick={(e) => handleLink(e, '/compare/')}
              aria-current={route.page === 'compare' ? 'page' : undefined}
              className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 ${
                route.page === 'compare'
                  ? 'text-[#0B0D0E] underline decoration-[#C4F82A] decoration-2 underline-offset-8'
                  : 'text-[#4D5154] hover:text-[#0B0D0E]'
              }`}
            >
              Compare
            </a>

            <a
              href="/methodology/"
              onClick={(e) => handleLink(e, '/methodology/')}
              aria-current={route.page === 'methodology' ? 'page' : undefined}
              className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 ${
                route.page === 'methodology'
                  ? 'text-[#0B0D0E] underline decoration-[#C4F82A] decoration-2 underline-offset-8'
                  : 'text-[#4D5154] hover:text-[#0B0D0E]'
              }`}
            >
              IRS Tables
            </a>
          </nav>

          {/* Zone 3: Quick Search + Warp Obsidian Action Button */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setQuickSearchOpen(true)}
              aria-label="Open quick search (Command K)"
              className="warp-btn-press inline-flex items-center gap-2 px-2.5 py-2 rounded-[3px] border border-[#D4D4CC] bg-white hover:border-[#0B0D0E] text-xs font-mono text-[#4D5154] hover:text-[#0B0D0E] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D0E]"
            >
              <Search className="w-3.5 h-3.5 text-[#54585A]" aria-hidden="true" />
              <span className="hidden xl:inline">Search</span>
              <kbd className="hidden xl:inline-block px-1 py-0.5 text-[10px] bg-[#F2F2EC] border border-[#DCDCD5] rounded-[2px] text-[#54585A]">
                ⌘K
              </kbd>
            </button>
            <a
              href="/pay-stub-calculator/"
              onClick={(e) => handleLink(e, '/pay-stub-calculator/')}
              aria-current={
                route.page === 'paystub' || (route.page === 'home' && route.initialMode === 'verify')
                  ? 'page'
                  : undefined
              }
              className={`group warp-btn-press hidden sm:inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-mono font-medium rounded-[3px] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0B0D0E] ${
                route.page === 'paystub' || (route.page === 'home' && route.initialMode === 'verify')
                  ? 'bg-[#0B0D0E] text-[#C4F82A] ring-1 ring-[#C4F82A]'
                  : 'bg-[#0B0D0E] text-[#FCFCFA] hover:bg-[#1E2224]'
              }`}
            >
              Verify Stub
              <ArrowUpRight className="w-3.5 h-3.5 text-[#C4F82A] transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="warp-btn-press lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-[3px] text-[#0B0D0E] hover:bg-[#EFEFE9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B0D0E]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="warp-panel-enter lg:hidden bg-white border-b border-[#DCDCD5] px-4 py-4 space-y-1 shadow-md"
          >
            <a
              href="/"
              onClick={(e) => handleLink(e, '/')}
              className="block px-3 py-2.5 rounded-[3px] text-sm font-medium text-[#0B0D0E] hover:bg-[#F3F3EE] transition-colors"
            >
              Paycheck Calculator
            </a>
            <div>
              <button
                type="button"
                onClick={() => setMobileStatesOpen((v) => !v)}
                aria-expanded={mobileStatesOpen}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-[3px] text-sm font-medium text-[#0B0D0E] hover:bg-[#F3F3EE] transition-colors cursor-pointer"
              >
                <span>State Calculators (50 States + DC)</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#54585A] transition-transform duration-200 ${
                    mobileStatesOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {mobileStatesOpen && (
                <div className="mt-1 mb-2 p-2 bg-[#F7F7F3] border border-[#E5E5DF] rounded-[3px] space-y-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#6B7073] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={statesSearch}
                      onChange={(e) => setStatesSearch(e.target.value)}
                      placeholder="Filter states, cities, or forms (e.g. NYC, CASDI, TX)..."
                      aria-label="Filter mobile state calculators"
                      className="w-full pl-7 pr-2 py-1.5 bg-white border border-[#D4D4CC] rounded-[2px] font-mono text-xs text-[#0B0D0E] focus:outline-none focus:border-[#0B0D0E]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1 max-h-60 overflow-y-auto">
                    {filteredNavStates.map((st) => (
                      <a
                        key={st.code}
                        href={`/paycheck-calculator/${st.slug}/`}
                        onClick={(e) => handleLink(e, `/paycheck-calculator/${st.slug}/`)}
                        className="flex items-center justify-between px-2 py-1.5 rounded-[2px] text-xs text-[#25282A] hover:bg-white hover:text-[#0B0D0E]"
                      >
                        <span className="truncate">{st.name}</span>
                        <span className="font-mono text-[10px] text-[#6B7073] ml-1">{st.code}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {[
              { label: 'Hourly Paycheck Calculator', path: '/hourly-paycheck-calculator/' },
              { label: 'Net-to-Gross Salary Calculator', path: '/net-to-gross-calculator/' },
              { label: '1099 vs. W-2 Tax Calculator', path: '/1099-vs-w2-calculator/' },
              { label: 'OBBBA Overtime Tax', path: '/overtime-tax-calculator/' },
              { label: 'No Tax on Tips', path: '/tip-tax-calculator/' },
              { label: 'Bonus Tax (22% vs. Aggregate)', path: '/bonus-tax-calculator/' },
              { label: 'Compare Job Offers', path: '/compare/' },
              { label: 'IRS Methodology & Tables', path: '/methodology/' },
            ].map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLink(e, item.path)}
                className="block px-3 py-2.5 rounded-[3px] text-sm font-medium text-[#0B0D0E] hover:bg-[#F3F3EE] transition-colors"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-3 border-t border-[#ECECE6]">
              <a
                href="/pay-stub-calculator/"
                onClick={(e) => handleLink(e, '/pay-stub-calculator/')}
                className="warp-btn-press block w-full text-center px-4 py-2.5 text-xs font-mono font-semibold text-[#C4F82A] bg-[#0B0D0E] rounded-[3px]"
              >
                Verify Real Paycheck
              </a>
            </div>
          </nav>
        )}
        {/* Minimal GPU-composited scroll progress hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden"
        >
          <div
            style={{
              transform: `scaleX(${scrollProgress})`,
              transformOrigin: 'left',
            }}
            className="h-full w-full bg-[#C4F82A] will-change-transform"
          />
        </div>
      </header>

      {/* Main Content */}
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 w-full max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-9 focus:outline-none"
      >
        <div
          key={`${route.page}-${route.page === 'state' ? route.stateCode : ''}`}
          className="warp-page-enter"
        >
          {children}
        </div>
      </main>

      {/* Warp Blueprint Rule Matrix + Clean Footer */}
      <footer className="bg-white border-t border-[#D4D4CC] mt-20">
        <div className="border-b border-[#E5E5DF] bg-[#F7F7F3]">
          <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono">
            <div className="flex items-center justify-between lg:justify-start lg:gap-3 lg:border-r lg:border-[#DCDCD5] lg:pr-4">
              <span className="text-[#54585A]">FEDERAL RULES</span>
              <span className="font-semibold text-[#0B0D0E]">2026 / 2027</span>
            </div>
            <div className="flex items-center justify-between lg:justify-start lg:gap-3 lg:border-r lg:border-[#DCDCD5] lg:pr-4">
              <span className="text-[#54585A]">SS WAGE CAP</span>
              <span className="font-semibold text-[#0B0D0E]">$184.5K / $192.3K</span>
            </div>
            <div className="flex items-center justify-between lg:justify-start lg:gap-3 lg:border-r lg:border-[#DCDCD5] lg:pr-4">
              <span className="text-[#54585A]">COVERAGE</span>
              <span className="font-semibold text-[#0B0D0E]">50 STATES + DC</span>
            </div>
            <div className="flex items-center justify-between lg:justify-start lg:gap-3">
              <span className="text-[#54585A]">EXECUTION</span>
              <span className="font-semibold text-[#0B0D0E] underline decoration-[#C4F82A] decoration-2 underline-offset-4">
                BROWSER LOCAL
              </span>
            </div>
          </div>
        </div>

        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-4 space-y-3">
              <p className="font-blueprint text-lg font-bold tracking-tight text-[#0B0D0E]">
                PAYCHECK STUDIO
              </p>
              <p className="text-sm text-[#4D5154] leading-relaxed max-w-sm">
                Independent 2026 &amp; 2027 federal, state, and local paycheck analysis workbench. All calculations execute deterministically in your browser with zero server storage.
              </p>
              <p className="text-xs font-mono text-[#6B7073]">
                IRS Rev. Proc. 2025-32 · Rev. Proc. 2026-35 · Notice 2026-66
              </p>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h2 className="font-mono text-xs font-semibold text-[#54585A]">
                [ calculators &amp; modules ]
              </h2>
              <ul className="space-y-2 text-sm text-[#4D5154]">
                <li>
                  <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-[#0B0D0E]">
                    US Paycheck Calculator
                  </a>
                </li>
                <li>
                  <a
                    href="/hourly-paycheck-calculator/"
                    onClick={(e) => handleLink(e, '/hourly-paycheck-calculator/')}
                    className="hover:text-[#0B0D0E]"
                  >
                    Hourly Paycheck Calculator
                  </a>
                </li>
                <li>
                  <a
                    href="/net-to-gross-calculator/"
                    onClick={(e) => handleLink(e, '/net-to-gross-calculator/')}
                    className="hover:text-[#0B0D0E]"
                  >
                    Net-to-Gross Salary Calculator
                  </a>
                </li>
                <li>
                  <a
                    href="/pay-stub-calculator/"
                    onClick={(e) => handleLink(e, '/pay-stub-calculator/')}
                    className="hover:text-[#0B0D0E]"
                  >
                    Pay Stub Calculator &amp; Verifier
                  </a>
                </li>
                <li>
                  <a
                    href="/1099-vs-w2-calculator/"
                    onClick={(e) => handleLink(e, '/1099-vs-w2-calculator/')}
                    className="hover:text-[#0B0D0E]"
                  >
                    1099 vs. W-2 Tax Calculator
                  </a>
                </li>
                <li>
                  <a
                    href="/overtime-tax-calculator/"
                    onClick={(e) => handleLink(e, '/overtime-tax-calculator/')}
                    className="hover:text-[#0B0D0E]"
                  >
                    Overtime Tax Calculator (No Tax on Overtime)
                  </a>
                </li>
                <li>
                  <a
                    href="/tip-tax-calculator/"
                    onClick={(e) => handleLink(e, '/tip-tax-calculator/')}
                    className="hover:text-[#0B0D0E]"
                  >
                    No Tax on Tips Calculator
                  </a>
                </li>
                <li>
                  <a
                    href="/bonus-tax-calculator/"
                    onClick={(e) => handleLink(e, '/bonus-tax-calculator/')}
                    className="hover:text-[#0B0D0E]"
                  >
                    Bonus Tax Calculator (22% vs. Aggregate)
                  </a>
                </li>
                <li>
                  <a
                    href="/compare/"
                    onClick={(e) => handleLink(e, '/compare/')}
                    className="hover:text-[#0B0D0E]"
                  >
                    Job Offer &amp; Relocation Salary Calculator
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-5 space-y-3">
              <h2 className="font-mono text-xs font-semibold text-[#54585A]">
                [ all 50 states + dc calculators ]
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-3 gap-y-1 text-xs text-[#4D5154]">
                {allStates.map((st) => (
                  <a
                    key={st.code}
                    href={`/paycheck-calculator/${st.slug}/`}
                    title={`${st.primaryKeyword} (2026 & 2027)`}
                    onClick={(e) => handleLink(e, `/paycheck-calculator/${st.slug}/`)}
                    className="hover:text-[#0B0D0E] truncate transition-colors py-0.5"
                  >
                    {st.name} ({st.code})
                  </a>
                ))}
              </div>
              <div className="pt-4 border-t border-[#ECECE6] space-y-2">
                <h3 className="font-mono text-[11px] font-semibold text-[#54585A]">
                  [ major city local tax presets ]
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1 text-xs text-[#4D5154]">
                  {CITY_LANDING_PAGES.map((city) => {
                    const parentState = allStates.find((st) => st.code === city.stateCode);
                    const href = parentState
                      ? `/paycheck-calculator/${parentState.slug}/?loc=${encodeURIComponent(city.localId)}`
                      : `/paycheck-calculator/${city.stateCode.toLowerCase()}/?loc=${encodeURIComponent(city.localId)}`;
                    return (
                      <a
                        key={city.slug}
                        href={href}
                        title={`${city.primaryKeyword} (2026 & 2027)`}
                        onClick={(e) => handleLink(e, href)}
                        className="hover:text-[#0B0D0E] truncate transition-colors py-0.5"
                      >
                        {city.shortName}
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-[#E5E5DF] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#6B7073]">
            <p>
              For educational estimation only — not legal or CPA tax advice. Verify final figures against your W-2 and IRS filings.
            </p>
            <div className="flex flex-wrap items-center gap-5 shrink-0 font-mono font-medium">
              <a
                href="/methodology/"
                onClick={(e) => handleLink(e, '/methodology/')}
                className="hover:text-[#0B0D0E]"
              >
                Methodology
              </a>
              <a
                href="/about/"
                onClick={(e) => handleLink(e, '/about/')}
                className="hover:text-[#0B0D0E]"
              >
                About
              </a>
              <a
                href="/privacy/"
                onClick={(e) => handleLink(e, '/privacy/')}
                className="hover:text-[#0B0D0E]"
              >
                Privacy Policy
              </a>
              <a
                href="/terms/"
                onClick={(e) => handleLink(e, '/terms/')}
                className="hover:text-[#0B0D0E]"
              >
                Terms
              </a>
              <a
                href="/contact/"
                onClick={(e) => handleLink(e, '/contact/')}
                className="hover:text-[#0B0D0E]"
              >
                Contact
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Global Quick Search Modal (⌘K / /) */}
      {quickSearchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick search calculators, states, and tax rules"
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#0B0D0E]/55 backdrop-blur-[2px] px-4 pt-[10vh]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setQuickSearchOpen(false);
          }}
        >
          <div className="w-full max-w-xl bg-white border border-[#0B0D0E] rounded-[4px] shadow-[0_24px_64px_-16px_rgba(11,13,14,0.45)] overflow-hidden">
            <div className="px-4 py-3 bg-[#0B0D0E] text-white flex items-center justify-between font-mono text-[11px]">
              <span>[ quick search · {ALL_CANONICAL_PATHS.length} pages, 50 states + dc, 12 city presets &amp; irs forms ]</span>
              <button
                type="button"
                onClick={() => setQuickSearchOpen(false)}
                aria-label="Close quick search"
                className="text-[#9FA4A8] hover:text-[#C4F82A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-4 py-3 border-b border-[#E5E5DF] flex items-center gap-2.5 bg-[#FCFCFA]">
              <Search className="w-4 h-4 text-[#54585A] shrink-0" aria-hidden="true" />
              <input
                ref={quickSearchInputRef}
                type="text"
                value={quickSearchQuery}
                onChange={(e) => setQuickSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setQuickSearchIndex((idx) =>
                      quickSearchResults.length > 0 ? (idx + 1) % quickSearchResults.length : 0
                    );
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setQuickSearchIndex((idx) =>
                      quickSearchResults.length > 0
                        ? (idx - 1 + quickSearchResults.length) % quickSearchResults.length
                        : 0
                    );
                  } else if (e.key === 'Enter' && quickSearchResults[quickSearchIndex]) {
                    e.preventDefault();
                    navigateFromSearch(resolveSearchEntryHref(quickSearchResults[quickSearchIndex]));
                  }
                }}
                placeholder="Search 1099, hourly, net to gross, NYC, CASDI, DE 4, HSA, Texas..."
                aria-label="Search all calculators and states"
                className="w-full bg-transparent text-sm text-[#0B0D0E] placeholder:text-[#7A7F82] focus:outline-none"
              />
              {quickSearchQuery && (
                <button
                  type="button"
                  onClick={() => setQuickSearchQuery('')}
                  aria-label="Clear search text"
                  className="text-[#6B7073] hover:text-[#0B0D0E] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <ul className="max-h-[360px] overflow-y-auto divide-y divide-[#ECECE6]">
              {quickSearchResults.length === 0 ? (
                <li className="px-4 py-8 text-center font-mono text-xs text-[#54585A]">
                  No calculators or tax rules match &ldquo;{quickSearchQuery}&rdquo;.
                </li>
              ) : (
                quickSearchResults.map((entry, idx) => {
                  const entryHref = resolveSearchEntryHref(entry);
                  return (
                  <li key={entry.id}>
                    <a
                      href={entryHref}
                      onClick={(e) => handleLink(e, entryHref)}
                      onMouseEnter={() => setQuickSearchIndex(idx)}
                      className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors ${
                        idx === quickSearchIndex ? 'bg-[#F3F3EE]' : 'bg-white hover:bg-[#F7F7F3]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0B0D0E] truncate">{entry.title}</p>
                        <p className="text-xs text-[#54585A] truncate">{entry.subtitle}</p>
                      </div>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#54585A] shrink-0">
                        {entry.category}
                      </span>
                    </a>
                  </li>
                  );
                })
              )}
            </ul>
            <div className="px-4 py-2 bg-[#F7F7F3] border-t border-[#E5E5DF] flex items-center justify-between font-mono text-[10px] text-[#6B7073]">
              <span>↑↓ Navigate · Enter Open · Esc Close</span>
              <span>100% Local Search</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
