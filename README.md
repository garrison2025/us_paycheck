# US Paycheck Studio (V1.4)

Local-first US paycheck, federal/state/local withholding, and annual tax analysis workbench built with **React 19 + Vite 8 + Tailwind CSS 4 + TypeScript** and pre-rendered to static HTML for **Cloudflare Pages** (zero backend, zero database, zero paid APIs, zero salary telemetry).

## Quick Start

```bash
npm install
npm run dev
```

## Build, Test & Verification Gates

```bash
npm run lint              # TypeScript strict typecheck
npm test                  # Full calculation, matrix, editorial & V1.4 maintenance suites
npm run test:maintenance  # V1.4 Section 15 decide() + Section 16 M01-M16 acceptance tests
npm run manifest:build    # Generate public/rule-manifest.json with digests & 14-day freshness window
npm run build             # Generate manifest, Vite bundle, and prerender all static HTML routes
npm run audit:gate        # Verify tax schemas, privacy redline, rule-manifest, sitemap & prerendered HTML
npm run patrol:sources -- --dry-run
```

## Configuration

Set `SITE_ORIGIN` before building if deploying to a custom domain other than `https://uspaycheckstudio.com`:

```bash
SITE_ORIGIN=https://your-domain.com npm run build
```

## Automated Maintenance (V1.4 Sections 10-16)

- `sources/registry.json`: Authoritative federal, 18-core-state, local, and mandatory program source registry with trusted domain allowlists.
- `public/rule-manifest.json`: Same-origin runtime manifest served with `Cache-Control: no-store, no-cache, must-revalidate, max-age=0` to enforce 14-day freshness checks and automatic degradation when rules expire or are disabled.
- `.github/workflows/`: Split into `monitor.yml` (read-only patrol), `verify.yml` (reusable test & build gate), `release.yml` (protected release with `AUTO_PUBLISH` switch), and `incidents.yml` (deduplicated issue lifecycle).
