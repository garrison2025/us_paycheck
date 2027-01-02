# UI-RELEASE-EVIDENCE.md — US Paycheck Studio

Date: 2027-01-02 (Asia/Shanghai)  
Release ID: `2027.01.01-v1.4.0-41edebc0`  
Design Spec: [DESIGN.md](DESIGN.md)

## Verification Summary (Truthful Status Separation)

| Gate | Command / Evidence | Status | Observed Output |
|---|---|---|---|
| TypeScript Strict Mode & Astro Types | `npm.cmd run lint` (`astro sync && tsc --noEmit`) | **PASS** | Exit 0, 0 errors |
| Unit / Golden / Matrix / Editorial / Maintenance Tests | `npm.cmd test` | **PASS** | **1,237 / 1,237 passed** (0 failed, 0 skipped) |
| Golden Case Contract (`validate_calculation_cases.py`) | `npm.cmd run golden:export` + `validate_calculation_cases.py` → `test-artifacts/calculation-validation.json` | **PASS** | 24 cases checked (`normal`/`boundary`/`invalid` across 8 tools), `errors: []`, `formula_source_review: DOCUMENTED` |
| Static Build & Astro Pre-rendering | `npm.cmd run build` | **PASS** | **67 page(s) built** (**66 canonical HTML routes** + `404.html` + 4 `.woff2` fonts + `build-info.json` (`framework=astro`) + `sitemap.xml` + `robots.txt` + `_redirects` + `llms.txt`) |
| Rules & Evidence Artifacts | `npm.cmd run rules:check` | **PASS** | All `rules/*.json` and `evidence/rules-evidence.json` match engine sources |
| Rule Manifest & Build Stamp Parity | `npm.cmd run manifest:check` | **PASS** | `public/rule-manifest.json`, `buildStamp.ts`, and `sources/verified-state.json` match (`verifiedAt 2027-01-01T04:00:00.000Z`, `freshUntil 2027-01-15T04:00:00.000Z`, **`2027 verified=33/51`**) |
| State Dossier Metadata | `npm.cmd run meta:check` | **PASS** | `src/lib/tax/stateDossierMeta.ts` matches `stateDossiersA/B` |
| Audit, Privacy & Anti-Template Gate | `npm.cmd run audit:gate` | **PASS** | 51 states scanned, max 5-gram Jaccard `0.117` (`AK/TX`, limit `< 0.25`), privacy redline clean, 66-route prerender clean |
| SEO / GEO / Keyword Validators | `seo_audit.py` + `geo_audit.py` + `validate_keyword_coverage.py` | **PASS** | 66 canonical routes `0 error / 0 warning`; GEO `50 / 50 PASS`; Keyword coverage `29 / 29 MAPPED` |
| Live GitHub Actions Patrol (`monitor.yml`) | Baseline + normal patrol (`53247234165` / `53247388938`) | **PASS** | 78 sources (`71` OK, `7` known WAF-403 `manualVerificationFallback`, `Changed: 0`, `unexpected: 0`, `0` open issues) |
| Live Cloudflare Preview & Real-Browser QA | `https://us-paycheck-2qj.pages.dev/` + `preview.yml` | **PENDING RE-RUN** | Re-verifying after pushing `release 2027.01.01-v1.4.0-41edebc0` |

## 2027-01-02 Full Functional & Keyword Remediation Summary
- **2027 Verified State Expansion (`26/51` → `33/51`)**: Audited and verified **CT, IA, ID, KY, OH, OR, and UT** for 2027 against official `.gov` sources — including KY `$3,470/$6,940` 2027 standard deduction, OR 2027 Pub 150-206-436 brackets (`$4,550/$11,400`), `$2,910/$5,820` std deduction, `$263` exemption credit, `$192,300` Paid Leave cap, and Multnomah PFA 0.8% delay to 2028, OH HB 96 2.75% + Columbus/Cleveland/Cincinnati, CT Paid Leave `$192,300` cap, IA 3.80%, ID 5.30%, and UT S.B. 60 **4.45%** flat rate. All **12/12 footer city presets** now calculate live in 2027 without verification holds.
- **New Standalone High-Intent Tool (`/w4-calculator/`)**: Added deterministic `src/lib/calc/w4.ts` Form W-4 Withholding & Refund Planner reconciling IRS Pub 15-T payroll withholding against Form 1040 annual liability (`Step 2(c)`, `Step 3` including 2027 `$2,300` CTC phase-out, `Step 4(a)/(b)/(c)`, bonus 22% shortfall, mid-year paycheck countdown, `#scenario=` share link, CSV export). Standalone `/raise-calculator/` was intentionally NOT added to avoid keyword cannibalization with portfolio site `w033` (`payraisecalculator.org`).
- **Complete AdSense CLS=0 Slot Coverage**: Added zero-JS conditional `src/components/AstroAdSlot.astro` across all 9 dedicated tool pages (matching `index.astro` and `[slug].astro`), rendering zero DOM or network requests until `PUBLIC_ADSENSE_CLIENT` and slot IDs are configured.
- **Overtime & Tips CSV Export**: Added manifest-guarded CSV export to both `OvertimeTaxPage` and `TipTaxPage`.
- **Full Keyword & GEO Coverage**: Expanded `/llms.txt` from 6 states to all 18 core states + 4 major verified metro states + `/w4-calculator/`; naturally integrated high-intent search modifiers (weekly/biweekly/semi-monthly/monthly, salary-to-hourly, take-home/gross-to-net, FICA/401(k)/HSA, SECURE 2.0 Roth catch-up, RSU/commission/severance/PTO payout, freelance/self-employment/quarterly tax, federal tax brackets & standard deduction 2027, NC/NJ/PA full names, NY/GA anchor phrases, Baltimore & Indianapolis headings/descriptions) while preserving anti-template Jaccard `0.117`.
