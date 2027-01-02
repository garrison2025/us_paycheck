# SEO-GEO-PROJECT-BRIEF.md — US Paycheck Studio

## 1. Project Identity & Canonical Architecture
- **Brand**: `US Paycheck Studio`
- **Production Origin**: `https://uspaycheckstudio.com` (placeholder until custom domain is connected; override with `SITE_ORIGIN`)
- **Stack**: Astro 7 static output (`output: 'static'`, `trailingSlash: 'always'`) + React 19 split per-route islands (`src/views/islands/`) + Tailwind CSS 4 + TypeScript (`strict: true`), deployed on Cloudflare Pages (`USD 0` recurring infra cost).
- **Canonical Route Inventory**: **66 canonical routes** (strictly 1:1 with `ALL_CANONICAL_PATHS`, `public/sitemap.xml`, `dist/sitemap.xml`, and `tests/seo-policy.json`):
  - `/` (Home dual-engine W-2 calculator)
  - 51 state + DC calculators (`/paycheck-calculator/<state-slug>/`; 51/51 verified for 2026, 33/51 verified for 2027 including all 18 core states plus CT, IA, ID, KY, MI, MS, NE, OH, OR, UT and all 9 zero-tax states)
  - 5 high-intent tools (`/hourly-paycheck-calculator/`, `/net-to-gross-calculator/`, `/pay-stub-calculator/`, `/w4-calculator/`, `/1099-vs-w2-calculator/`)
  - 4 policy & comparison tools (`/overtime-tax-calculator/`, `/tip-tax-calculator/`, `/bonus-tax-calculator/`, `/compare/`)
  - 5 trust & legal pages (`/methodology/`, `/about/`, `/privacy/`, `/terms/`, `/contact/`)

## 2. Anti-Templatization & Keyword Cannibalization Governance
- **Hard Rule (2026-12-29)**: Zero cloned city landing pages or keyword-swapped articles. The 12 former standalone city pages (`/paycheck-calculator/nyc/`, `philadelphia`, `columbus`, `portland`, `louisville`, etc.) were consolidated into parent state pages via 301 redirects (`public/_redirects`) and `?loc=<localId>` deep links. All 12 footer city presets now resolve to 2027-verified parent state pages.
- **Portfolio Deduplication**: Standalone `/raise-calculator/` was intentionally NOT added because the owner's portfolio already operates `w033` (`payraisecalculator.org` / `garrison2025/Pay-Raise-Calculator`); after-tax raise simulation remains a supporting workbench widget only.
- **Automated Gate**: `scripts/audit-gate.ts` enforces:
  - 0 duplicate editorial H2/H3 headings across all 51 built state HTML pages
  - Pairwise 5-word shingle Jaccard similarity `< 0.25` across all 51 state editorial dossiers & Q&As
  - Unique 45–60 char `<title>` and unique 120–160 char `<meta name="description">` on every canonical route
  - Zero deprecated `FAQPage` JSON-LD (semantic HTML Q&A only; `WebApplication` + `BreadcrumbList` JSON-LD)

## 3. GEO (Generative Engine Optimization) Standards
- All 66 canonical routes ship **full static Astro HTML** with zero empty SPA shells.
- Every core tool and state page surfaces answer-first tax parameters, explicit 2026/2027 source citations (`IRS Rev. Proc. 2025-32 / 2026-35`, `Notice 2026-66`, `Notice 2025-69`, `SSA`), formula scope & limitations, and machine-readable discovery at `/llms.txt` (covering all 10 tools + all 18 core states + 4 major verified metro states) and `/rule-manifest.json`.
- Verification contract lives in `tests/geo-contract.json` and is checked offline by `tools/geo_audit.py`.

## 4. Cloudflare Pages Host, Preview & Analytics Policy
- Production domain (`uspaycheckstudio.com`) is indexable; `*.pages.dev` preview deployments serve `X-Robots-Tag: noindex` via `public/_headers`.
- `public/_headers` enforces `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, CSP, HTML `max-age=0, must-revalidate`, immutable `/assets/*`, and `no-store` for `/rule-manifest.json` & `/build-info.json`.
- **Zero Financial PII Telemetry**: salary, hourly wage, withholding, W-4, YTD, and deduction values NEVER leave the browser. Only zero-PII aggregate analytics (Cloudflare Web Analytics via `static.cloudflareinsights.com`) are permitted post-launch.
- **Monetization**: Google AdSense-first (after content & traffic readiness), using env-gated CLS=0 below-the-fold ad containers (`AstroAdSlot.astro` across all 9 dedicated tool pages plus `index.astro` and `[slug].astro`), completely disabled with zero DOM/network overhead until approved.
