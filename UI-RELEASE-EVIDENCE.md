# UI-RELEASE-EVIDENCE.md — US Paycheck Studio

Date: 2026-12-31 (Asia/Shanghai)  
Release ID: `2026.12.31-v1.4.0-86d0ac7e`  
Design Spec: [DESIGN.md](DESIGN.md)

## Verification Summary (Truthful Status Separation)

| Gate | Command / Evidence | Status | Observed Output |
|---|---|---|---|
| TypeScript Strict Mode | `npm.cmd run lint` (`strict: true`, `types: ["vite/client", "node"]`) | **PASS** | Exit 0, 0 errors |
| Unit / Golden / Matrix / Editorial / Maintenance Tests | `npm.cmd test` | **PASS** | **1,219 / 1,219 passed** (0 failed, 0 skipped) |
| Golden Case Contract (`validate_calculation_cases.py`) | `npm.cmd run golden:export` + `validate_calculation_cases.py` → `test-artifacts/calculation-validation.json` | **PASS** | 24 cases checked (`normal`/`boundary`/`invalid` across 8 tools), `errors: []`, `formula_source_review: DOCUMENTED` |
| Static Build & SSR Prerender | `npm.cmd run build` | **PASS** | Built in `996ms`, **65 canonical HTML routes** + `404.html` + `build-info.json` + `sitemap.xml` + `robots.txt` + `llms.txt` |
| Rules & Evidence Artifacts | `npm.cmd run rules:check` | **PASS** | All `rules/*.json` and `evidence/rules-evidence.json` match engine sources |
| Rule Manifest & Build Stamp Parity | `npm.cmd run manifest:check` | **PASS** | `public/rule-manifest.json`, `buildStamp.ts`, and `sources/verified-state.json` match (`2027 verified=16/51`) |
| State Dossier Metadata | `npm.cmd run meta:check` | **PASS** | `src/lib/tax/stateDossierMeta.ts` matches `stateDossiersA/B` |
| Audit, Privacy & Anti-Template Gate | `npm.cmd run audit:gate` | **PASS** | 51 states scanned, 0 duplicate editorial H2/H3, max 5-gram Jaccard `0.099` (`AK/TX`, limit `< 0.25`) |
| Source Registry Dry-Run | `npm.cmd run patrol:sources -- --dry-run` | **PASS** | 72 sources covering `US` + all 51 jurisdictions (`50 document`, `22 portal-needs-deep-link`) |
| Real-Browser Visual, Responsive, Console & Functional QA (`390×844`, `768×1024`, `1024×768`, `1440×900`) | Local `vite preview` (`http://127.0.0.1:4173/`) via browser QA subagent | **PASS** | Initial pass caught & fixed 2 real issues (`768px` header overflow + SSR React `#418`). Re-verification passed with **0 console errors**, **0 failed requests**, **0 horizontal overflow** across `390×844` (`375/390`), `768×1024` (`753/768` + hamburger menu), `1024×768` (`1009/1024`), and `1440×900` (`1425/1440`), plus live salary updates, Quick Search (`DE 4` → CA, `NYC` → `/paycheck-calculator/new-york/?loc=NY_NYC`), CA 2027 V1.4 verification hold (`rule-manifest-blocked-panel`, CSV/Print hidden), 1099 § 199A inputs, and 6 spot-checked routes (`/hourly-paycheck-calculator/`, `/net-to-gross-calculator/`, `/bonus-tax-calculator/`, `/overtime-tax-calculator/`, `/terms/`, `/contact/`). |
| Lighthouse / Field Core Web Vitals | Not executed in this session | **NOT RUN** | Run after Cloudflare Pages preview deploy |
| Live Cloudflare Headers & `*.pages.dev` `X-Robots-Tag: noindex` | Not yet deployed | **NOT RUN** | Configure Transform Rule & verify live HTTP headers post-deploy |
| Live Production GitHub Actions Patrol (`monitor.yml`) | `monitor.yml` third-party Actions now pinned to full commit SHAs (`actions/cache@0057852bfaa89a56745cba8c7296529d2fc39830`, `actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02`) | **NOT RUN** | Run manual `workflow_dispatch` on GitHub after initial push |

## Key Fixes Verified in This Release
- Fixed compile error & runtime crash in `src/pages/IntentLandingPages.tsx` (`RuleUnavailablePanel` props).
- Enabled `"strict": true` and `"node"` types in `tsconfig.json`.
- Consolidated 12 cloned city landing pages into parent state routes with `?loc=` deep links (eliminating duplicate content and `NYC`/`NY` cannibalization).
- Added `/terms/` and `/contact/` trust/legal pages and removed hardcoded route counts.
- Fixed OBBBA MAGI phase-out rounding (`Math.floor` → `Math.ceil` in `obbba.ts` and `engines.ts`).
- Fixed 1099 contractor § 199A W-2/UBIA limit above threshold + PA conformity / `$12,000` LST exemption (`contractor.ts` & `ContractorPage.tsx`).
- Fixed high-income Check #1 (`YTD = $0`) phantom FICA variance in Verify Stub (`singleCheckFicaMode`).
- Reconciled CA SDI 2027 copy with `states.ts` (`1.30%` verified 2026; 2027 pending EDD notice).
- Guarded `Copy Stub`, `CSV`, and `Print` controls during verification holds (`isScopeBlocked`).
- Closed M10 mixed-version cache gap via `buildStamp.ts` digest validation, separated `sources/verified-state.json` freshness from routine builds, and enforced `verifiedStatesByYear` hard-BLOCK for 35 pending 2027 carryover states (`16/51` verified in 2027).
- Fixed quick-search exact-phrase ranking (`DE 4` returns California top-5).
- Added optional CLS=0 `AdSlot` component (disabled by default until `VITE_ADSENSE_CLIENT` and `slotId` are provided).
- Fixed tablet (`768px`) header horizontal overflow by moving desktop nav breakpoint from `md:` to `lg:` (`1024px`) with tighter spacing in `src/components/Layout.tsx`.
- Fixed React `#418` hydration mismatch on all prerendered routes by adding matching `<Suspense>` boundary in `src/AppSsr.tsx`.
