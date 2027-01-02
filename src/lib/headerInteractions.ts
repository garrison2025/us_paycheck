import type { StudioSearchEntry } from './searchIndex';

export function resolveSearchEntryHref(entry: { path: string; localId?: string }): string {
  if (!entry.localId) return entry.path;
  if (entry.path.includes('loc=')) return entry.path;
  const sep = entry.path.includes('?') ? '&' : '?';
  return `${entry.path}${sep}loc=${encodeURIComponent(entry.localId)}`;
}

let searchIndexModulePromise: Promise<typeof import('./searchIndex')> | null = null;
let cachedCatalog: StudioSearchEntry[] | null = null;

function loadSearchIndex(): Promise<typeof import('./searchIndex')> {
  if (!searchIndexModulePromise) {
    searchIndexModulePromise = import('./searchIndex');
  }
  return searchIndexModulePromise;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function initHeaderInteractions(): void {
  const header = document.getElementById('studio-header');
  const progressBar = document.getElementById('scroll-progress-bar');

  // Scroll progress hairline & header shadow
  let rafId: number | null = null;
  const updateScroll = () => {
    rafId = null;
    const y = window.scrollY;
    if (header) {
      if (y > 12) {
        header.classList.add('border-[#C9C9C0]', 'shadow-[0_8px_24px_-16px_rgba(11,13,14,0.22)]');
        header.classList.remove('border-[#DCDCD5]');
      } else {
        header.classList.remove('border-[#C9C9C0]', 'shadow-[0_8px_24px_-16px_rgba(11,13,14,0.22)]');
        header.classList.add('border-[#DCDCD5]');
      }
    }
    if (progressBar) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
      progressBar.style.transform = `scaleX(${pct})`;
    }
  };
  const onScroll = () => {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(updateScroll);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  updateScroll();

  // Desktop states mega-dropdown
  const statesWrapper = document.getElementById('states-dropdown-wrapper');
  const statesToggle = document.getElementById('states-dropdown-toggle');
  const statesPanel = document.getElementById('states-dropdown-panel');
  const statesChevron = document.getElementById('states-dropdown-chevron');
  const statesFilterInput = document.getElementById('states-nav-filter') as HTMLInputElement | null;
  const statesFilterClear = document.getElementById('states-nav-filter-clear');

  const setStatesMenuOpen = (open: boolean) => {
    if (!statesPanel || !statesToggle) return;
    statesPanel.classList.toggle('hidden', !open);
    statesToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    statesChevron?.classList.toggle('rotate-180', open);
    if (open) {
      statesFilterInput?.focus();
      requestAnimationFrame(() => statesFilterInput?.focus());
    }
  };

  statesToggle?.addEventListener('click', () => {
    const isHidden = statesPanel?.classList.contains('hidden') ?? true;
    setStatesMenuOpen(isHidden);
  });

  // Mobile menu drawer & states accordion
  const mobileToggle = document.getElementById('mobile-menu-toggle');
  const mobileDrawer = document.getElementById('mobile-menu-drawer');
  const mobileIconOpen = document.getElementById('mobile-icon-open');
  const mobileIconClose = document.getElementById('mobile-icon-close');
  const mobileStatesToggle = document.getElementById('mobile-states-toggle');
  const mobileStatesPanel = document.getElementById('mobile-states-panel');
  const mobileStatesChevron = document.getElementById('mobile-states-chevron');
  const mobileFilterInput = document.getElementById('mobile-states-filter') as HTMLInputElement | null;

  const setMobileMenuOpen = (open: boolean) => {
    if (!mobileDrawer || !mobileToggle) return;
    mobileDrawer.classList.toggle('hidden', !open);
    mobileToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    mobileToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    mobileIconOpen?.classList.toggle('hidden', open);
    mobileIconClose?.classList.toggle('hidden', !open);
  };

  mobileToggle?.addEventListener('click', () => {
    const isHidden = mobileDrawer?.classList.contains('hidden') ?? true;
    setMobileMenuOpen(isHidden);
  });

  mobileStatesToggle?.addEventListener('click', () => {
    if (!mobileStatesPanel || !mobileStatesToggle) return;
    const willOpen = mobileStatesPanel.classList.contains('hidden');
    mobileStatesPanel.classList.toggle('hidden', !willOpen);
    mobileStatesToggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    mobileStatesChevron?.classList.toggle('rotate-180', willOpen);
  });

  // Live state filtering using matchesStateDirectoryQuery (dynamically imported)
  const applyStateFilter = async (query: string, scopeEl: ParentNode, isDesktop: boolean) => {
    const items = Array.from(scopeEl.querySelectorAll<HTMLElement>('[data-nav-state-code]'));
    const trimmed = query.trim();
    if (!trimmed) {
      for (const el of items) el.classList.remove('hidden');
      if (isDesktop) {
        updateDesktopTierCounts(scopeEl);
      }
      return;
    }

    const [{ matchesStateDirectoryQuery }, { getAllStates }] = await Promise.all([
      loadSearchIndex(),
      import('./tax/states'),
    ]);
    const stateMap = new Map(getAllStates(2027).map((s) => [s.code, s]));
    for (const el of items) {
      const code = el.dataset.navStateCode;
      const st = code ? stateMap.get(code as typeof stateMap extends Map<infer K, unknown> ? K : never) : undefined;
      const hit = st ? matchesStateDirectoryQuery(st, trimmed, 2027) : false;
      el.classList.toggle('hidden', !hit);
    }
    if (isDesktop) {
      updateDesktopTierCounts(scopeEl);
    }
  };

  const updateDesktopTierCounts = (scopeEl: ParentNode) => {
    const groups = scopeEl.querySelectorAll<HTMLElement>('[data-nav-tier-group]');
    for (const group of groups) {
      const visible = group.querySelectorAll<HTMLElement>('[data-nav-state-code]:not(.hidden)').length;
      const countEl = group.querySelector<HTMLElement>('[data-nav-tier-count]');
      const emptyEl = group.querySelector<HTMLElement>('[data-nav-tier-empty]');
      if (countEl) {
        const prefix = countEl.dataset.labelPrefix || '';
        countEl.textContent = `${prefix} (${visible})`;
      }
      if (emptyEl) {
        emptyEl.classList.toggle('hidden', visible > 0);
      }
    }
  };

  statesFilterInput?.addEventListener('input', () => {
    const val = statesFilterInput.value;
    statesFilterClear?.classList.toggle('hidden', !val);
    if (statesPanel) void applyStateFilter(val, statesPanel, true);
  });

  statesFilterClear?.addEventListener('click', () => {
    if (!statesFilterInput) return;
    statesFilterInput.value = '';
    statesFilterClear.classList.add('hidden');
    if (statesPanel) void applyStateFilter('', statesPanel, true);
    statesFilterInput.focus();
  });

  mobileFilterInput?.addEventListener('input', () => {
    if (mobileStatesPanel) void applyStateFilter(mobileFilterInput.value, mobileStatesPanel, false);
  });

  // Global Quick Search Modal (⌘K / /)
  const modal = document.getElementById('quick-search-modal');
  const openBtn = document.getElementById('quick-search-open');
  const closeBtn = document.getElementById('quick-search-close');
  const input = document.getElementById('quick-search-input') as HTMLInputElement | null;
  const clearBtn = document.getElementById('quick-search-clear');
  const resultsEl = document.getElementById('quick-search-results');

  let currentResults: StudioSearchEntry[] = [];
  let activeIndex = 0;
  let suppressNextSlashInput = false;
  let slashSuppressTimer: number | null = null;
  const clearSlashSuppression = () => {
    suppressNextSlashInput = false;
    if (slashSuppressTimer !== null) {
      window.clearTimeout(slashSuppressTimer);
      slashSuppressTimer = null;
    }
  };

  const renderResults = () => {
    if (!resultsEl) return;
    if (currentResults.length === 0) {
      const q = input?.value ?? '';
      resultsEl.innerHTML = `<li class="px-4 py-8 text-center font-mono text-xs text-[#54585A]">No calculators or tax rules match &ldquo;${escapeHtml(q)}&rdquo;.</li>`;
      return;
    }
    resultsEl.innerHTML = currentResults
      .map((entry, idx) => {
        const href = resolveSearchEntryHref(entry);
        const bg = idx === activeIndex ? 'bg-[#F3F3EE]' : 'bg-white hover:bg-[#F7F7F3]';
        return `<li><a href="${escapeHtml(href)}" data-qs-index="${idx}" class="flex items-center justify-between gap-3 px-4 py-3 transition-colors ${bg}"><div class="min-w-0"><p class="text-sm font-semibold text-[#0B0D0E] truncate">${escapeHtml(entry.title)}</p><p class="text-xs text-[#54585A] truncate">${escapeHtml(entry.subtitle)}</p></div><span class="font-mono text-[10px] uppercase tracking-wider text-[#54585A] shrink-0">${escapeHtml(entry.category)}</span></a></li>`;
      })
      .join('');

    for (const anchor of resultsEl.querySelectorAll<HTMLAnchorElement>('a[data-qs-index]')) {
      anchor.addEventListener('click', () => setQuickSearchOpen(false));
      anchor.addEventListener('mouseenter', () => {
        const idx = Number(anchor.dataset.qsIndex);
        if (Number.isFinite(idx) && idx !== activeIndex) {
          activeIndex = idx;
          for (const a of resultsEl.querySelectorAll<HTMLAnchorElement>('a[data-qs-index]')) {
            const isActive = Number(a.dataset.qsIndex) === activeIndex;
            a.classList.toggle('bg-[#F3F3EE]', isActive);
            a.classList.toggle('bg-white', !isActive);
          }
        }
      });
    }
  };

  const runQuickSearch = async () => {
    const query = input?.value ?? '';
    clearBtn?.classList.toggle('hidden', !query);
    const mod = await loadSearchIndex();
    if (!cachedCatalog) {
      cachedCatalog = mod.buildStudioSearchCatalog();
    }
    currentResults = mod.searchStudioCatalog(query, cachedCatalog, 8);
    activeIndex = 0;
    renderResults();
  };

  const setQuickSearchOpen = (open: boolean) => {
    if (!modal) return;
    const wasHidden = modal.classList.contains('hidden');
    modal.classList.toggle('hidden', !open);
    modal.classList.toggle('flex', open);
    if (open) {
      setStatesMenuOpen(false);
      setMobileMenuOpen(false);
      if (wasHidden && input) {
        input.value = '';
      }
      input?.focus();
      activeIndex = 0;
      void runQuickSearch();
      requestAnimationFrame(() => input?.focus());
    } else {
      clearSlashSuppression();
      if (input) {
        input.value = '';
        clearBtn?.classList.add('hidden');
      }
    }
  };

  openBtn?.addEventListener('click', () => setQuickSearchOpen(true));
  closeBtn?.addEventListener('click', () => setQuickSearchOpen(false));
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) setQuickSearchOpen(false);
  });
  input?.addEventListener('beforeinput', (e) => {
    if (suppressNextSlashInput && e.data === '/') {
      e.preventDefault();
      clearSlashSuppression();
    }
  });
  input?.addEventListener('input', () => {
    if (suppressNextSlashInput && input.value === '/') {
      input.value = '';
      clearSlashSuppression();
    }
    void runQuickSearch();
  });
  clearBtn?.addEventListener('click', () => {
    if (!input) return;
    input.value = '';
    void runQuickSearch();
    input.focus();
  });
  input?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (currentResults.length > 0) {
        activeIndex = (activeIndex + 1) % currentResults.length;
        renderResults();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (currentResults.length > 0) {
        activeIndex = (activeIndex - 1 + currentResults.length) % currentResults.length;
        renderResults();
      }
    } else if (e.key === 'Enter' && currentResults[activeIndex]) {
      e.preventDefault();
      const href = resolveSearchEntryHref(currentResults[activeIndex]);
      setQuickSearchOpen(false);
      window.location.assign(href);
    }
  });

  // Global mouse outside-click & keyboard shortcuts
  window.addEventListener('mousedown', (e) => {
    if (statesWrapper && !statesWrapper.contains(e.target as Node)) {
      setStatesMenuOpen(false);
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === '/') {
      clearSlashSuppression();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setStatesMenuOpen(false);
      setMobileMenuOpen(false);
      setQuickSearchOpen(false);
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const isHidden = modal?.classList.contains('hidden') ?? true;
      setQuickSearchOpen(isHidden);
      return;
    }
    if (
      e.key === '/' &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      !(e.target instanceof HTMLInputElement) &&
      !(e.target instanceof HTMLTextAreaElement) &&
      !(e.target instanceof HTMLSelectElement) &&
      !(e.target instanceof HTMLElement && e.target.isContentEditable)
    ) {
      e.preventDefault();
      clearSlashSuppression();
      suppressNextSlashInput = true;
      slashSuppressTimer = window.setTimeout(clearSlashSuppression, 80);
      setQuickSearchOpen(true);
    }
  });
}
