# UI-RELEASE-EVIDENCE.md — US Paycheck Studio

Date: 2027-01-01 (Asia/Shanghai)  
Release ID: `2027.01.01-v1.4.0-eef45ae9`  
Design Spec: [DESIGN.md](DESIGN.md)

## Verification Summary (Truthful Status Separation)

| Gate | Command / Evidence | Status | Observed Output |
|---|---|---|---|
| TypeScript Strict Mode & Astro Types | `npm.cmd run lint` (`astro sync && tsc --noEmit`) | **PASS** | Exit 0, 0 errors |
| Unit / Golden / Matrix / Editorial / Maintenance Tests | `npm.cmd test` | **PASS** | **1,226 / 1,226 passed** (0 failed, 0 skipped) |
| Recovery Preview URL Guard Unit Tests | `node --test scripts/recovery.test.mjs` | **PASS** | **3 / 3 passed** (0 failed, 0 skipped) |
| Golden Case Contract (`validate_calculation_cases.py`) | `npm.cmd run golden:export` + `validate_calculation_cases.py` → `test-artifacts/calculation-validation.json` | **PASS** | 24 cases checked (`normal`/`boundary`/`invalid` across 8 tools), `errors: []`, `formula_source_review: DOCUMENTED` |
| Static Build & Astro Pre-rendering | `npm.cmd run build` | **PASS** | **66 page(s) built in 3.63s** (**65 canonical HTML routes** + `404.html` + `build-info.json` (`framework=astro`) + `sitemap.xml` + `robots.txt` + `_redirects` + `llms.txt`) |
| Rules & Evidence Artifacts | `npm.cmd run rules:check` | **PASS** | All `rules/*.json` and `evidence/rules-evidence.json` match engine sources |
| Rule Manifest & Build Stamp Parity | `npm.cmd run manifest:check` | **PASS** | `public/rule-manifest.json`, `buildStamp.ts`, and `sources/verified-state.json` match (`verifiedAt 2027-01-01T04:00:00.000Z`, `freshUntil 2027-01-15T04:00:00.000Z`, `2027 verified=26/51`) |
| State Dossier Metadata | `npm.cmd run meta:check` | **PASS** | `src/lib/tax/stateDossierMeta.ts` matches `stateDossiersA/B` |
| Audit, Privacy & Anti-Template Gate | `npm.cmd run audit:gate` | **PASS** | 51 states scanned, max 5-gram Jaccard `0.117` (`AK/TX`, limit `< 0.25`), privacy redline clean, trust pages zero `<astro-island>` |
| Source Registry Dry-Run | `npm.cmd run patrol:sources -- --dry-run` | **PASS** | 78 sources covering `US` + all 51 jurisdictions (`53 document`, `25 portal-needs-deep-link`) |
| Post-Fix Real-Browser Preview QA (2027-01-01 Build) | Local/live browser re-check on rebuilt 2027-01-01 artifact | **NOT RUN** | Pre-fix live preview audit on `https://us-paycheck-2qj.pages.dev/` was executed on 2027-01-01 and prior 2026-12-31 local preview QA passed; re-verify after pushing & deploying |
| Lighthouse / Field Core Web Vitals | Not executed in this session | **NOT RUN** | Run after Cloudflare Pages deploy |
| Live Cloudflare Headers & `*.pages.dev` `X-Robots-Tag: noindex` | Not re-deployed with 2027-01-01 build | **NOT RUN** | Push & verify live HTTP headers post-deploy |
| Live Production GitHub Actions Patrol (`monitor.yml`) | `monitor.yml` updated (`update_baseline=true` hash persistence + `AUTO_PUBLISH` guard) | **NOT RUN** | Run manual `workflow_dispatch` on GitHub after pushing |

## Key Fixes Verified in This Release (2027-01-01 Remediation)
- **P0 Statutory Tax Accuracy**: Fixed 2027 IRS Rev. Proc. 2026-35 `32%→35%` bracket boundary (`$264,550`), updated § 199A QBI to OBBBA permanent expanded phase-in (`$75K/$150K`) and 2026/2027 IRS thresholds, retained `MO` 2027 `4.70%` top rate with `$1,392` steps, and updated `MI` (`$5,900`/`$6,100`) and `NE` 2027 Circular EN tables.
- **P0 Core-18 2027 Verification (`18/51` → `26/51`)**: Audited and verified `AZ`, `CA`, `CO`, `GA`, `MA`, `MD`, `NJ`, and `NY` for 2027 (completing **18/18 Core States**), including `CO` Amendment 87 progressive brackets + `0.43%` FAMLI, `NY` `NYS-50-T-NYS (1/27)` + `0.452%` PFL, `NJ` 2026/2027 FLI/TDI/UI rates, `MD` 2027 upper brackets + `0.45%` FAMLI, `MA` `mass.gov` Ch. 101 `0.28%` Family / `0.18%` Medical split + `$1,143,700` surtax threshold, `CA` `1.40%` uncapped SDI & `27methb.pdf`, and `GA` `4.99%` guide.
- **P0 UI Soft-Locks, Dates & Presets**: Fixed `PA` 2027 default local ID (`PA_PHILA_RES`), kept `/compare/` offer cards interactive while gating net-pay outputs during verification holds, aligned default `payDate` to `2027-02-15` (and 401(k) presets to `$25,500`), fixed 3-decimal rate formatting in `PaycheckWorkbench`, and updated `BonusTaxPage` / `IntentLandingPages` / `StateDirectoryIsland` labels.
- **P1 SSR Loading UX, SEO, Privacy & Optional Integrations**: Added neutral `RuleVerifyingPanel` (`role="status"`, `min-h-[260px]`) and fixed-height `h-[46px]` SSR table rows to eliminate false-alarm error flashes and CLS during manifest verification; tightened both fail-closed missing-manifest branches in `manifestGuard.ts` (`blocked: true`); removed `"Rules Under Review"`/`"paused"` metadata across 25 pending states; converted overtime/tips links to `#` fragments; restored YoY `$184,500 in 2026` context alongside `$192,300 in 2027` on `/`; and wired optional env-gated `PUBLIC_GSC_VERIFICATION`, `PUBLIC_CF_ANALYTICS_TOKEN`, and `PUBLIC_ADSENSE_CLIENT` with matching CSP headers in `public/_headers`.
- **P2 Maintenance, Registry & Recovery**: Repaired shell-corrupted `$` values and 2027 URLs in `sources/registry.json`, refreshed `sources/verified-state.json` (`localFreshUntil` parity asserted by `manifest:check`), hardened `scripts/recovery.mjs` preview URL validation (`projectInfo.subdomain`), and gated automatic `monitor.yml` manifest pushes behind `AUTO_PUBLISH == 'true'`.
