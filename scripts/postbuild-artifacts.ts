import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { BUILD_ENGINE_VERSION, BUILD_RELEASE_ID } from '../src/lib/maintenance/buildStamp';
import { ALL_CANONICAL_PATHS } from '../src/lib/router';
import { CITY_LANDING_PAGES } from '../src/lib/tax/cityPages';
import { getAllStates } from '../src/lib/tax/states';

const SITE_ORIGIN = (process.env.SITE_ORIGIN || 'https://uspaycheckstudio.com').replace(/\/+$/, '');
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');

function getSitemapEntryMeta(routePath: string): { changefreq: string; priority: string } {
  if (routePath === '/') {
    return { changefreq: 'weekly', priority: '1.0' };
  }
  if (routePath === '/methodology/') {
    return { changefreq: 'monthly', priority: '0.7' };
  }
  if (
    routePath === '/about/' ||
    routePath === '/privacy/' ||
    routePath === '/terms/' ||
    routePath === '/contact/'
  ) {
    return { changefreq: 'yearly', priority: '0.5' };
  }
  return { changefreq: 'monthly', priority: '0.9' };
}

function writePostbuildArtifacts(): void {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error(`Missing Astro build output at ${DIST_DIR}. Run "astro build" first.`);
  }

  fs.mkdirSync(PUBLIC_DIR, { recursive: true });

  // 1. sitemap.xml (65 canonical routes)
  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = ALL_CANONICAL_PATHS.map((routePath) => {
    const { changefreq, priority } = getSitemapEntryMeta(routePath);
    return [
      '  <url>',
      `    <loc>${SITE_ORIGIN}${routePath}</loc>`,
      `    <lastmod>${lastmod}</lastmod>`,
      `    <changefreq>${changefreq}</changefreq>`,
      `    <priority>${priority}</priority>`,
      '  </url>',
    ].join('\n');
  }).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), xml, 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), xml, 'utf8');

  // 2. robots.txt
  const robotsTxt = `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
  fs.writeFileSync(path.join(PUBLIC_DIR, 'robots.txt'), robotsTxt, 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robotsTxt, 'utf8');

  // 3. _redirects (301 legacy city slugs -> parent state with ?loc=localId)
  const allStates = getAllStates(2027);
  const redirectLines: string[] = [
    '# Legacy city slug 301 redirects -> canonical parent state route with ?loc= preset',
  ];
  for (const city of CITY_LANDING_PAGES) {
    const parent = allStates.find((st) => st.code === city.stateCode);
    if (!parent) continue;
    const target = `/paycheck-calculator/${parent.slug}/?loc=${encodeURIComponent(city.localId)}`;
    redirectLines.push(`/paycheck-calculator/${city.slug}/ ${target} 301`);
    redirectLines.push(`/paycheck-calculator/${city.slug} ${target} 301`);
  }
  const redirectsContent = redirectLines.join('\n') + '\n';
  fs.writeFileSync(path.join(PUBLIC_DIR, '_redirects'), redirectsContent, 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, '_redirects'), redirectsContent, 'utf8');

  // 4. llms.txt generated with SITE_ORIGIN so custom domains never emit mismatched URLs
  const llmsTxt = [
    '# US Paycheck Studio',
    '> Browser-local 2027 US paycheck, salary, hourly, reverse net-to-gross, bonus, overtime, tip, and 1099 vs. W-2 tax calculators covering Federal IRS Pub 15-T, Annual Tax Liability, and state guides. Net pay depends on the current rule manifest.',
    '',
    '## Core Calculators',
    `- [US Paycheck Calculator](${SITE_ORIGIN}/): Dual-engine W-2 take-home pay calculator (IRS Pub 15-T withholding & Annual Tax Liability) for 2027.`,
    `- [Hourly Paycheck Calculator](${SITE_ORIGIN}/hourly-paycheck-calculator/): Hourly wage to biweekly net pay with 1.5x and 2.0x overtime calculations.`,
    `- [Net-to-Gross Salary Calculator](${SITE_ORIGIN}/net-to-gross-calculator/): Monotonic binary-search reverse solver (< $0.05 round-trip error).`,
    `- [Pay Stub Calculator & Verifier](${SITE_ORIGIN}/pay-stub-calculator/): Line-by-line withholding diagnostics (W-4, FICA caps, HSA add-backs, cross-state reciprocity).`,
    `- [1099 vs. W-2 Tax Calculator](${SITE_ORIGIN}/1099-vs-w2-calculator/): Schedule SE 15.3%, § 199A QBI (with W-2/UBIA and SSTB limits), Solo 401(k), and break-even rate solver.`,
    `- [Overtime Tax Calculator (OBBBA)](${SITE_ORIGIN}/overtime-tax-calculator/): Notice 2025-69 qualified 0.5x FLSA overtime premium and Schedule 1-A phase-out.`,
    `- [No Tax on Tips Calculator](${SITE_ORIGIN}/tip-tax-calculator/): $25,000 cap, qualified voluntary tips rules, MAGI phase-out, and FICA continuation.`,
    `- [Bonus Tax Calculator](${SITE_ORIGIN}/bonus-tax-calculator/): IRS Pub 15 22% Flat vs. Aggregate method comparison and 37% over-$1M tier for bonuses, RSUs, commissions, and severance.`,
    `- [W-4 Withholding Calculator](${SITE_ORIGIN}/w4-calculator/): 2027 IRS Form W-4 Step 2(c), Step 3, and Step 4(a)/(b)/(c) planner to forecast April refunds or balance due.`,
    `- [Job Offer & Relocation Comparison](${SITE_ORIGIN}/compare/): Side-by-side comparison of up to 3 offers for supported jurisdictions.`,
    '',
    '## Core 18 State Guides (2027 Verified)',
    `- [Texas Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/texas/)`,
    `- [California Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/california/)`,
    `- [New York & NYC Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/new-york/)`,
    `- [Florida Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/florida/)`,
    `- [Illinois Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/illinois/)`,
    `- [Georgia Paycheck Estimator](${SITE_ORIGIN}/paycheck-calculator/georgia/)`,
    `- [North Carolina Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/north-carolina/)`,
    `- [New Jersey Paycheck & Pay Stub Calculator](${SITE_ORIGIN}/paycheck-calculator/new-jersey/)`,
    `- [Pennsylvania & Philadelphia Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/pennsylvania/)`,
    `- [Virginia Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/virginia/)`,
    `- [Washington Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/washington/)`,
    `- [Indiana & Indianapolis Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/indiana/)`,
    `- [Colorado Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/colorado/)`,
    `- [Maryland & Baltimore Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/maryland/)`,
    `- [Arizona Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/arizona/)`,
    `- [Massachusetts Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/massachusetts/)`,
    `- [Missouri (KC & St. Louis) Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/missouri/)`,
    `- [Nevada Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/nevada/)`,
    '',
    '## Additional Major Metro Guides (2027 Verified)',
    `- [Ohio (Columbus, Cleveland, Cincinnati) Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/ohio/)`,
    `- [Oregon & Portland Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/oregon/)`,
    `- [Kentucky & Louisville Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/kentucky/)`,
    `- [Michigan & Detroit Paycheck Calculator](${SITE_ORIGIN}/paycheck-calculator/michigan/)`,
    '',
    '## Methodology, Verification & Trust',
    `- [IRS Tax Tables & Methodology](${SITE_ORIGIN}/methodology/): 2027 IRS Rev. Proc. 2026-35 brackets, SSA wage base, retirement/HSA limits, and reciprocity registry.`,
    `- [About](${SITE_ORIGIN}/about/)`,
    `- [Privacy Policy](${SITE_ORIGIN}/privacy/)`,
    `- [Terms of Use](${SITE_ORIGIN}/terms/)`,
    `- [Contact & Corrections](${SITE_ORIGIN}/contact/)`,
    `- [Rule Manifest JSON](${SITE_ORIGIN}/rule-manifest.json): Machine-readable release freshness, rule digests, and verified 2027 state matrix.`,
    '',
  ].join('\n');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'llms.txt'), llmsTxt, 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'llms.txt'), llmsTxt, 'utf8');

  // 5. build-info.json
  const buildInfo = {
    commit: process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA || 'local-uncommitted',
    releaseId: BUILD_RELEASE_ID,
    engineVersion: BUILD_ENGINE_VERSION,
    builtAt: new Date().toISOString(),
    canonicalRoutesCount: ALL_CANONICAL_PATHS.length,
    framework: 'astro',
  };
  fs.writeFileSync(path.join(DIST_DIR, 'build-info.json'), JSON.stringify(buildInfo, null, 2) + '\n', 'utf8');

  console.log(
    `[postbuild] Generated sitemap.xml (${ALL_CANONICAL_PATHS.length} routes), robots.txt, _redirects (${CITY_LANDING_PAGES.length} city presets), llms.txt & build-info.json (framework=astro).`
  );
}

writePostbuildArtifacts();
