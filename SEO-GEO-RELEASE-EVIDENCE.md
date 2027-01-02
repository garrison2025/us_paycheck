# SEO-GEO-RELEASE-EVIDENCE.md — US Paycheck Studio

Date: 2027-01-02 (Asia/Shanghai)  
Base URL: `https://uspaycheckstudio.com`  
Brief: [SEO-GEO-PROJECT-BRIEF.md](SEO-GEO-PROJECT-BRIEF.md)

## Offline Built-HTML Verification

| Validator | Artifact | Status | Observed Summary |
|---|---|---|---|
| `tools/seo_audit.py` (`--policy-json tests/seo-policy.json --route-layout literal`) | `test-artifacts/seo-audit.json` | **PASS** | `67` pages scanned (`66` canonical + `404.html`); **`error: 0`**, **`0 warnings` on all 66 canonical pages** (3 expected warnings + 1 info strictly on `/404.html`: `CANONICAL_COUNT`, `NOINDEX`, `ORPHAN_PAGE`, `SITEMAP_PAGE_NOT_LISTED`) |
| `tools/geo_audit.py` (`--contract tests/geo-contract.json`) | `test-artifacts/geo-audit.json` | **PASS** | Exit 0; **`50 / 50` checks PASS** (0 failures), including `/` (`$192,300 in 2027` & `$184,500 in 2026`), CA (`1.40%` SDI), NY (`2026–2027` verified metadata), `robots.txt`, `llms.txt` (all 10 tools + all 18 core states + 4 major verified metro states), and `llms-links` |
| `tools/validate_keyword_coverage.py` | `test-artifacts/keyword-coverage.json` | **PASS** | `approved_count: 29`, `mapped_count: 29`, `errors: []`, 0 `INTENT_SPLIT` collisions (`research/approved-keywords.json` SHA-256: `32acfa7b7d2e5c9426fd8ac13dae82a3d1aae2e4cd588713e3b427f33b14df16`) |
| `scripts/audit-gate.ts` Anti-Template Gate | stdout | **PASS** | 51 state HTML pages scanned; zero `"Rules Under Review"` / `"paused"` metadata on pending states; max 5-gram Jaccard **`0.117`** (`AK/TX`, threshold `< 0.25`) |
| Sitemap / Robots / `llms.txt` Parity | `public/sitemap.xml`, `dist/sitemap.xml`, `dist/robots.txt`, `dist/llms.txt` | **PASS** | Exact 66 `<loc>` entries matching `ALL_CANONICAL_PATHS` and `tests/seo-policy.json` |

## Live Preview Checks (`https://us-paycheck-2qj.pages.dev/`)
- `*.pages.dev` `X-Robots-Tag: noindex` HTTP header check: **PASS** (verified in CI `preview.yml` and live browser).
- Unknown route 404 + `<meta name="robots" content="noindex, nofollow">`: **PASS**.
- Legacy city slug 301 redirect (`/paycheck-calculator/nyc/` → `/paycheck-calculator/new-york/?loc=NY_NYC`): **PASS**.

## Pending Post-Domain-Purchase Checks (`NOT RUN`)
- Live custom domain DNS, TLS/HTTPS redirect, and canonical `www`/trailing-slash HTTP 301 checks: **NOT RUN** (custom domain not yet purchased/deployed).
- Google Search Console property verification (`PUBLIC_GSC_VERIFICATION`) & `sitemap.xml` submission: **NOT RUN**.
- Bing Webmaster Tools / IndexNow submission: **NOT RUN**.
- Zero-PII Cloudflare Web Analytics beacon verification (`PUBLIC_CF_ANALYTICS_TOKEN`): **NOT RUN**.
- Live upgrade of the remaining `23` `portal-needs-deep-link` entries in `sources/registry.json` to direct PDF/table URLs: **PENDING**.
