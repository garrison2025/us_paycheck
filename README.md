# US Paycheck Studio (V1.4)

Local-first US paycheck, federal/state/local withholding, and annual tax analysis workbench built with **Astro 7 + React 19 Islands + Tailwind CSS 4 + TypeScript** and pre-rendered to static HTML for **Cloudflare Pages** (zero backend, zero database, zero paid APIs, zero salary telemetry).

## Quick Start

```bash
npm install
npm run dev
```

## Build, Test & Verification Gates

```bash
npm run lint              # Astro sync + TypeScript strict typecheck
npm test                  # Full calculation, matrix, editorial & V1.4 maintenance suites
npm run test:maintenance  # V1.4 Section 15 decide() + Section 16 M01-M16 acceptance tests
npm run manifest:build    # Generate public/rule-manifest.json with digests & 14-day freshness window
npm run build             # Generate dossier meta, rule artifacts & manifest, Astro static HTML build, and postbuild artifacts
npm run audit:gate        # Verify tax schemas, privacy redline, rule-manifest, sitemap & prerendered HTML
npm run patrol:sources -- --dry-run
```

## Configuration

Set `SITE_ORIGIN` before building if deploying to a custom domain other than `https://uspaycheckstudio.com`:

```bash
SITE_ORIGIN=https://your-domain.com npm run build
```

Optional public environment variables (all disabled by default when unset; zero salary or tax inputs are ever transmitted):

- `PUBLIC_GSC_VERIFICATION`: Google Search Console HTML meta verification token.
- `PUBLIC_CF_ANALYTICS_TOKEN`: Cloudflare Web Analytics beacon token (aggregate pageviews only).
- `PUBLIC_ADSENSE_CLIENT`: AdSense client ID (pair with optional slot IDs such as `PUBLIC_ADSENSE_SLOT_HOME`).
- `PUBLIC_CONTACT_EMAIL`: Optional contact email displayed on `/about/` and `/contact/`.

## Automated Maintenance (V1.4 Sections 10-16)

- **2027 Verification Coverage**: **26/51 jurisdictions verified for 2027** (all **18/18 Core States** plus 8 verified Phase-2 states: `AK`, `MI`, `MS`, `NE`, `NH`, `SD`, `TN`, `WY`); the remaining 25 carryover states stay fail-closed for 2027 until official tables are audited.
- `sources/registry.json`: Authoritative federal, 18-core-state, local, and mandatory program source registry with trusted domain allowlists.
- `public/rule-manifest.json`: Same-origin runtime manifest served with `Cache-Control: no-store, no-cache, must-revalidate, max-age=0` to enforce 14-day freshness checks and automatic degradation when rules expire or are disabled.
- `.github/workflows/`: Split into `monitor.yml` (read-only patrol; commits `scripts/source-hashes.json` when dispatched with `update_baseline=true` on `main`, and guards automatic manifest commits behind `AUTO_PUBLISH == 'true'`), `verify.yml` (reusable test & build gate), `release.yml` (protected release with `AUTO_PUBLISH` switch), and `incidents.yml` (deduplicated issue lifecycle).
