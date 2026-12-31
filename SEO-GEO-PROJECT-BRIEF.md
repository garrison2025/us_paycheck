# SEO-GEO-PROJECT-BRIEF.md — US Paycheck Studio

## 1. Project Identity & Canonical Architecture
- **Brand**: `US Paycheck Studio`
- **Production Origin**: `https://uspaycheckstudio.com`
- **Stack**: React 19 + Vite 8 + Tailwind CSS 4 + TypeScript (`strict: true`), static SSR prerendered (`scripts/prerender.tsx`) for Cloudflare Pages (`USD 0` recurring infra cost).
- **Canonical Route Inventory**: **65 canonical routes** (strictly 1:1 with `ALL_CANONICAL_PATHS`, `public/sitemap.xml`, `dist/sitemap.xml`, and `tests/seo-policy.json`):
  - `/` (Home dual-engine W-2 calculator)
  - 51 state + DC calculators (`/paycheck-calculator/<state-slug>/`)
  - 4 high-intent tools (`/hourly-paycheck-calculator/`, `/net-to-gross-calculator/`, `/pay-stub-calculator/`, `/1099-vs-w2-calculator/`)
  - 4 policy & comparison tools (`/overtime-tax-calculator/`, `/tip-tax-calculator/`, `/bonus-tax-calculator/`, `/compare/`)
  - 5 trust & legal pages (`/methodology/`, `/about/`, `/privacy/`, `/terms/`, `/contact/`)

## 2. Anti-Templatization & Keyword Cannibalization Governance
- **Hard Rule (2026-12-29)**: Zero cloned city landing pages or keyword-swapped articles. The 12 former standalone city pages (`/paycheck-calculator/nyc/`, `philadelphia`, etc.) were consolidated into parent state pages via `?loc=<localId>` deep links (preserving user search shortcuts and eliminating `NYC`/`NY` cannibalization per V1.4 §1.2).
- **Automated Gate**: `scripts/audit-gate.ts` enforces:
  - 0 duplicate editorial H2/H3 headings across all 51 built state HTML pages
  - Pairwise 5-word shingle Jaccard similarity `< 0.25` across all 51 state editorial dossiers & Q&As
  - Unique 45–60 char `<title>` and unique 120–162 char `<meta name="description">` on every canonical route
  - Zero deprecated `FAQPage` JSON-LD (semantic HTML Q&A only; `WebApplication` + `BreadcrumbList` JSON-LD)

## 3. GEO (Generative Engine Optimization) Standards
- All 65 canonical routes ship **full prerendered HTML** inside `<div id="root">` (no empty SPA shell).
- Every core tool and state page surfaces answer-first tax parameters, explicit 2026/2027 source citations (`IRS Rev. Proc. 2025-32 / 2026-35`, `Notice 2026-66`, `Notice 2025-69`, `SSA`), formula scope & limitations, and a machine-readable index at `/llms.txt` + `/rule-manifest.json`.
- Verification contract lives in `tests/geo-contract.json` and is checked offline by `tools/geo_audit.py`.

## 4. Cloudflare Pages Host, Preview & Analytics Policy
- Production domain (`uspaycheckstudio.com`) is indexable; `*.pages.dev` preview deployments MUST serve `X-Robots-Tag: noindex` (configured via Cloudflare Pages Transform Rule / preview headers; live verification required post-deploy).
- `public/_headers` enforces `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, CSP, HTML `max-age=0, must-revalidate`, immutable `/assets/*`, and `no-store` for `/rule-manifest.json` & `/build-info.json`.
- **Zero Financial PII Telemetry**: salary, hourly wage, withholding, W-4, YTD, and deduction values NEVER leave the browser. Only zero-PII aggregate analytics (Cloudflare Web Analytics via `static.cloudflareinsights.com` and optional env-configured GA4 pageviews) are permitted post-launch.
- **Monetization**: Google AdSense-first (after content & traffic readiness), using optional CLS=0 below-the-fold `AdSlot` containers disabled by default until approved.
