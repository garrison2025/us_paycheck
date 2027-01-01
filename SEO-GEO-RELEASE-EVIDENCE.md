# SEO-GEO-RELEASE-EVIDENCE.md — US Paycheck Studio

Date: 2027-01-01 (Asia/Shanghai)  
Base URL: `https://uspaycheckstudio.com`  
Brief: [SEO-GEO-PROJECT-BRIEF.md](SEO-GEO-PROJECT-BRIEF.md)

## Offline Built-HTML Verification

| Validator | Artifact | Status | Observed Summary |
|---|---|---|---|
| `tools/seo_audit.py` (`--policy-json tests/seo-policy.json --route-layout literal`) | `test-artifacts/seo-audit.json` | **PASS** | `66` pages scanned (`65` canonical + `404.html`); **`error: 0`**, **`0 warnings` on all 65 canonical pages** (3 expected warnings + 1 info strictly on `/404.html`: `CANONICAL_COUNT`, `NOINDEX`, `ORPHAN_PAGE`, `SITEMAP_PAGE_NOT_LISTED`) |
| `tools/geo_audit.py` (`--contract tests/geo-contract.json`) | `test-artifacts/geo-audit.json` | **PASS** | Exit 0; **`50 / 50` checks PASS** (0 failures), including `/` (`$192,300 in 2027` & `$184,500 in 2026`), CA (`1.40%` SDI), NY (`2026–2027` verified metadata), `robots.txt`, `llms.txt`, and `llms-links` |
| `tools/validate_keyword_coverage.py` | `test-artifacts/keyword-coverage.json` | **PASS** | `approved_count: 28`, `mapped_count: 28`, `errors: []`, 0 `INTENT_SPLIT` collisions (`research/approved-keywords.json` SHA-256: `4e1e9a0125c1c71806449613f8c7cfedf10fb3d4b81734a1b793baba53169b0d`) |
| `scripts/audit-gate.ts` Anti-Template Gate | stdout | **PASS** | 51 state HTML pages scanned; zero `"Rules Under Review"` / `"paused"` metadata on pending states; max 5-gram Jaccard **`0.117`** (`AK/TX`, threshold `< 0.25`) |
| Sitemap / Robots / `llms.txt` Parity | `public/sitemap.xml`, `dist/sitemap.xml`, `dist/robots.txt`, `dist/llms.txt` | **PASS** | Exact 65 `<loc>` entries matching `ALL_CANONICAL_PATHS` and `tests/seo-policy.json` |

## Pending Live / Post-Deploy Checks (`NOT RUN`)
- Live domain DNS, TLS/HTTPS redirect, and canonical `www`/trailing-slash HTTP 301 checks: **NOT RUN** (custom domain not yet purchased/deployed).
- Post-fix preview `*.pages.dev` `X-Robots-Tag: noindex` HTTP header check: **NOT RUN**.
- Google Search Console property verification (`PUBLIC_GSC_VERIFICATION`) & `sitemap.xml` submission: **NOT RUN**.
- Bing Webmaster Tools / IndexNow submission: **NOT RUN**.
- Zero-PII Cloudflare Web Analytics beacon verification (`PUBLIC_CF_ANALYTICS_TOKEN`, confirming zero salary/tax parameters leave browser): **NOT RUN**.
- Live HTTP check of the **24** `portal-needs-deep-link` entries in `sources/registry.json` to upgrade them to deep PDF/table URLs during initial GitHub patrol: **NOT RUN**.
