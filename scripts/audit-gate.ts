import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { ALL_CANONICAL_PATHS, getSeoMetaForRoute, parseRoute } from '../src/lib/router';
import { formatCurrencyWhole } from '../src/lib/calc/helpers';
import { getFederalRules } from '../src/lib/tax/federal';
import { getLocalOptionsForState } from '../src/lib/tax/locals';
import { getStateDossier } from '../src/lib/tax/stateDossiers';
import { ALL_STATE_CODES, getAllStates } from '../src/lib/tax/states';
import type { SupportedTaxYear } from '../src/lib/tax/types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HTTPS_URL_RE = /^https:\/\/[^\s]+$/;
const SITE_ORIGIN = (process.env.SITE_ORIGIN || 'https://uspaycheckstudio.com').replace(/\/+$/, '');

const errors: string[] = [];

function check(condition: boolean, message: string): void {
  if (!condition) {
    errors.push(message);
  }
}

function walkFiles(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

function runTaxSchemaGate(): void {
  const years: SupportedTaxYear[] = [2026, 2027];
  for (const year of years) {
    const fed = getFederalRules(year);
    check(ISO_DATE_RE.test(fed.effective_date), `Federal ${year}: invalid effective_date "${fed.effective_date}"`);
    check(HTTPS_URL_RE.test(fed.source_url), `Federal ${year}: invalid source_url "${fed.source_url}"`);
    check(fed.status === 'verified' || fed.status === 'pending', `Federal ${year}: invalid status "${fed.status}"`);

    const states = getAllStates(year);
    check(states.length === 51, `Expected 51 jurisdictions (50 states + DC) for ${year}, found ${states.length}`);

    for (const st of states) {
      check(ISO_DATE_RE.test(st.effective_date), `State ${st.code} ${year}: invalid effective_date`);
      check(HTTPS_URL_RE.test(st.source_url), `State ${st.code} ${year}: invalid source_url`);
      check(st.status === 'verified' || st.status === 'pending', `State ${st.code} ${year}: invalid status`);

      for (const prog of st.mandatoryPrograms) {
        check(
          ISO_DATE_RE.test(prog.effective_date),
          `Program ${prog.id} (${st.code} ${year}): invalid effective_date`
        );
        check(
          HTTPS_URL_RE.test(prog.source_url),
          `Program ${prog.id} (${st.code} ${year}): invalid source_url`
        );
      }

      if (year === 2026) {
        for (const loc of getLocalOptionsForState(st.code)) {
          check(ISO_DATE_RE.test(loc.effective_date), `Local ${loc.id}: invalid effective_date`);
          check(HTTPS_URL_RE.test(loc.source_url), `Local ${loc.id}: invalid source_url`);
          check(loc.status === 'verified' || loc.status === 'pending', `Local ${loc.id}: invalid status`);
        }
      }
    }
  }

  // Ensure unsupported tax years never silently fall back
  for (const unsupported of [2025, 2028]) {
    let threw = false;
    try {
      getFederalRules(unsupported);
    } catch {
      threw = true;
    }
    check(threw, `Federal rules must throw on unsupported year ${unsupported} (no silent fallback)`);
  }
}

function runPrivacyRedlineGate(): void {
  const forbiddenPatterns: Array<{ label: string; regex: RegExp }> = [
    { label: 'Google Analytics gtag()', regex: /\bgtag\s*\(/ },
    { label: 'GA4 dataLayer.push', regex: /\bdataLayer\.push\s*\(/ },
    { label: 'Google Analytics domain', regex: /google-analytics\.com|googletagmanager\.com/i },
    { label: 'navigator.sendBeacon', regex: /\bnavigator\.sendBeacon\s*\(/ },
    { label: 'Runtime fetch()', regex: /\bfetch\s*\(/ },
    { label: 'XMLHttpRequest', regex: /\bnew\s+XMLHttpRequest\b/ },
    { label: 'Third-party analytics SDK', regex: /\b(mixpanel|amplitude|posthog|segment)\b/i },
  ];

  const srcFiles = walkFiles(path.resolve(process.cwd(), 'src'), ['.ts', '.tsx', '.astro']).filter(
    (f) => !f.endsWith('.test.ts')
  );
  const filesToScan = [...srcFiles];

  for (const filePath of filesToScan) {
    const content = fs.readFileSync(filePath, 'utf8');
    const rel = path.relative(process.cwd(), filePath).replace(/\\/g, '/');
    const isSameOriginManifestGuard = rel === 'src/lib/maintenance/manifestGuard.ts';
    for (const rule of forbiddenPatterns) {
      if (isSameOriginManifestGuard && rule.label === 'Runtime fetch()') {
        check(
          content.includes("const MANIFEST_URL = '/rule-manifest.json'") &&
            !content.includes('https://'),
          `Privacy redline violation: manifestGuard.ts may only fetch same-origin /rule-manifest.json`
        );
        continue;
      }
      check(!rule.regex.test(content), `Privacy redline violation (${rule.label}) in ${rel}`);
    }
  }
}

function runRuleManifestAndRegistryGate(): void {
  const registryPath = path.resolve(process.cwd(), 'sources/registry.json');
  check(fs.existsSync(registryPath), 'Missing V1.4 sources/registry.json');
  if (fs.existsSync(registryPath)) {
    const reg = JSON.parse(fs.readFileSync(registryPath, 'utf8')) as {
      core18States?: string[];
      sources?: Array<{ sourceId: string; jurisdiction: string; allowedDomains?: string[]; documentUrl?: string }>;
    };
    check(
      Array.isArray(reg.core18States) && reg.core18States.length === 18,
      'sources/registry.json must list exactly 18 core states'
    );
    check(
      Array.isArray(reg.sources) && reg.sources.length >= 52,
      'sources/registry.json must register federal and all 51 jurisdiction official sources'
    );
    const covered = new Set((reg.sources ?? []).map((s) => s.jurisdiction));
    check(covered.has('US'), 'sources/registry.json missing US federal source');
    for (const code of ALL_STATE_CODES) {
      check(covered.has(code), `sources/registry.json missing jurisdiction ${code}`);
    }
  }

  check(
    fs.existsSync(path.resolve(process.cwd(), 'rules/manifest-index.json')),
    'Missing rules/manifest-index.json (run npm run rules:export)'
  );
  check(
    fs.existsSync(path.resolve(process.cwd(), 'evidence/rules-evidence.json')),
    'Missing evidence/rules-evidence.json (run npm run rules:export)'
  );
  check(
    fs.existsSync(path.resolve(process.cwd(), 'sources/verified-state.json')),
    'Missing sources/verified-state.json'
  );

  const manifestPath = path.resolve(process.cwd(), 'public/rule-manifest.json');
  check(fs.existsSync(manifestPath), 'Missing V1.4 public/rule-manifest.json');
  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
      releaseId?: string;
      engineVersion?: string;
      verifiedAt?: string;
      freshUntil?: string;
      maxFreshnessDays?: number;
      verifiedStatesByYear?: Record<string, string[]>;
      disabledScopes?: unknown[];
    };
    check(Boolean(manifest.releaseId), 'public/rule-manifest.json missing releaseId');
    check(Boolean(manifest.engineVersion), 'public/rule-manifest.json missing engineVersion');
    check(
      Number.isFinite(Date.parse(manifest.verifiedAt ?? '')),
      'public/rule-manifest.json has invalid verifiedAt'
    );
    check(
      Number.isFinite(Date.parse(manifest.freshUntil ?? '')),
      'public/rule-manifest.json has invalid freshUntil'
    );
    check(
      (manifest.maxFreshnessDays ?? 99) <= 14,
      'public/rule-manifest.json maxFreshnessDays must not exceed 14 days (V1.4 Section 13)'
    );
    check(
      Array.isArray(manifest.disabledScopes),
      'public/rule-manifest.json must include disabledScopes array'
    );
    check(
      Array.isArray(manifest.verifiedStatesByYear?.['2026']) &&
        manifest.verifiedStatesByYear['2026'].length === 51,
      'public/rule-manifest.json verifiedStatesByYear["2026"] must cover all 51 jurisdictions'
    );
    check(
      Array.isArray(manifest.verifiedStatesByYear?.['2027']) &&
        manifest.verifiedStatesByYear['2027'].length > 0 &&
        manifest.verifiedStatesByYear['2027'].length < 51,
      'public/rule-manifest.json verifiedStatesByYear["2027"] must distinguish verified vs pending carryover states'
    );
  }
}

function stripTagsToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&apos;|&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildWordShingles(text: string, size = 5): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const shingles = new Set<string>();
  for (let i = 0; i <= words.length - size; i++) {
    shingles.add(words.slice(i, i + size).join(' '));
  }
  return shingles;
}

function runAntiTemplateGate(distDir: string): void {
  const seenEditorialHeadings = new Map<string, string>();
  const stateShingles: Array<{ code: string; shingles: Set<string> }> = [];
  const SHARED_UI_HEADINGS = new Set<string>([
    'payroll breakdown',
    'pay stub preview',
    'annual paycheck schedule',
    'federal bracket visualization',
    'related paycheck tools',
  ]);

  for (const st of getAllStates(2026)) {
    const htmlFile = path.join(distDir, 'paycheck-calculator', st.slug, 'index.html');
    if (!fs.existsSync(htmlFile)) continue;
    const html = fs.readFileSync(htmlFile, 'utf8');

    // Inspect editorial dossier + Q&A sections for duplicate headings & high shingle overlap
    const dossierMatch = html.match(/id="state-qa-section"[\s\S]*?<\/section>/i);
    const articleSections = html.match(/<article\b[\s\S]*?<\/article>/gi) ?? [];
    const editorialCombined = [dossierMatch?.[0] ?? '', ...articleSections].join(' ');
    const hMatches = editorialCombined.match(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi) ?? [];
    for (const rawH of hMatches) {
      const heading = stripTagsToText(rawH);
      const key = heading.toLowerCase();
      if (!key || SHARED_UI_HEADINGS.has(key)) continue;
      const prev = seenEditorialHeadings.get(key);
      if (prev && prev !== st.code) {
        check(
          false,
          `Anti-template violation: duplicate editorial H2/H3 "${heading}" across ${prev} and ${st.code}`
        );
      } else {
        seenEditorialHeadings.set(key, st.code);
      }
    }

    const editorialText = stripTagsToText(editorialCombined);
    stateShingles.push({ code: st.code, shingles: buildWordShingles(editorialText, 5) });
  }

  let maxJaccard = 0;
  let maxPair = '';
  for (let i = 0; i < stateShingles.length; i++) {
    for (let j = i + 1; j < stateShingles.length; j++) {
      const a = stateShingles[i].shingles;
      const b = stateShingles[j].shingles;
      if (a.size === 0 || b.size === 0) continue;
      let inter = 0;
      for (const s of a) {
        if (b.has(s)) inter++;
      }
      const union = a.size + b.size - inter;
      const jaccard = union > 0 ? inter / union : 0;
      if (jaccard > maxJaccard) {
        maxJaccard = jaccard;
        maxPair = `${stateShingles[i].code}/${stateShingles[j].code}`;
      }
      if (jaccard >= 0.25) {
        check(
          false,
          `Anti-template violation: 5-word shingle Jaccard ${jaccard.toFixed(3)} >= 0.25 between ${stateShingles[i].code} and ${stateShingles[j].code}`
        );
      }
    }
  }
  console.log(
    `[audit-gate] Anti-template check scanned ${stateShingles.length} states (max 5-gram Jaccard: ${maxJaccard.toFixed(3)} on ${maxPair || 'n/a'}).`
  );
}

function runSitemapAndPrerenderGate(): void {
  check(ALL_CANONICAL_PATHS.length === 65, `Expected 65 canonical routes, found ${ALL_CANONICAL_PATHS.length}`);

  const sitemapPath = path.resolve(process.cwd(), 'public/sitemap.xml');
  check(fs.existsSync(sitemapPath), 'Missing public/sitemap.xml');
  if (fs.existsSync(sitemapPath)) {
    const sitemap = fs.readFileSync(sitemapPath, 'utf8');
    const locCount = (sitemap.match(/<loc>/g) ?? []).length;
    check(
      locCount === ALL_CANONICAL_PATHS.length,
      `public/sitemap.xml <loc> count ${locCount} !== ${ALL_CANONICAL_PATHS.length}`
    );
    for (const routePath of ALL_CANONICAL_PATHS) {
      const loc = `<loc>${SITE_ORIGIN}${routePath}</loc>`;
      check(sitemap.includes(loc), `public/sitemap.xml missing ${loc}`);
    }
  }

  const expectedRobotsSitemap = `Sitemap: ${SITE_ORIGIN}/sitemap.xml`;
  const publicRobotsPath = path.resolve(process.cwd(), 'public/robots.txt');
  check(fs.existsSync(publicRobotsPath), 'Missing public/robots.txt');
  if (fs.existsSync(publicRobotsPath)) {
    const publicRobots = fs.readFileSync(publicRobotsPath, 'utf8');
    check(
      publicRobots.includes(expectedRobotsSitemap),
      `public/robots.txt missing ${expectedRobotsSitemap}`
    );
  }

  const ogCardPublic = path.resolve(process.cwd(), 'public/og-card.png');
  check(fs.existsSync(ogCardPublic), 'Missing public/og-card.png social share preview image');

  const distDir = path.resolve(process.cwd(), 'dist');
  if (!fs.existsSync(distDir)) {
    console.log('[audit-gate] dist/ not found — skipping prerendered HTML inspection (run npm run build first).');
    return;
  }

  check(fs.existsSync(path.join(distDir, 'build-info.json')), 'Missing built dist/build-info.json');
  const distLlmsPath = path.join(distDir, 'llms.txt');
  check(fs.existsSync(distLlmsPath), 'Missing built dist/llms.txt');
  if (fs.existsSync(distLlmsPath)) {
    const distLlms = fs.readFileSync(distLlmsPath, 'utf8');
    check(
      distLlms.includes(`${SITE_ORIGIN}/rule-manifest.json`),
      `dist/llms.txt missing ${SITE_ORIGIN}/rule-manifest.json`
    );
  }
  const distHeadersPath = path.join(distDir, '_headers');
  check(fs.existsSync(distHeadersPath), 'Missing built dist/_headers');
  if (fs.existsSync(distHeadersPath)) {
    const distHeaders = fs.readFileSync(distHeadersPath, 'utf8');
    check(
      distHeaders.includes('! Cache-Control'),
      'dist/_headers must detach inherited Cache-Control with "! Cache-Control" on path overrides'
    );
    check(
      distHeaders.includes('https://:project.pages.dev/*') &&
        distHeaders.includes('X-Robots-Tag: noindex'),
      'dist/_headers must set X-Robots-Tag: noindex for https://:project.pages.dev/*'
    );
  }
  check(fs.existsSync(path.join(distDir, 'sitemap.xml')), 'Missing built dist/sitemap.xml');
  if (fs.existsSync(path.join(distDir, 'sitemap.xml'))) {
    const distSitemapLocs = (fs.readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8').match(/<loc>/g) ?? []).length;
    check(
      distSitemapLocs === ALL_CANONICAL_PATHS.length,
      `dist/sitemap.xml <loc> count ${distSitemapLocs} !== ${ALL_CANONICAL_PATHS.length}`
    );
  }
  runAntiTemplateGate(distDir);

  check(fs.existsSync(path.join(distDir, 'og-card.png')), 'Missing built dist/og-card.png social share image');
  const distRobotsPath = path.join(distDir, 'robots.txt');
  check(fs.existsSync(distRobotsPath), 'Missing built dist/robots.txt');
  if (fs.existsSync(distRobotsPath)) {
    const distRobots = fs.readFileSync(distRobotsPath, 'utf8');
    check(
      distRobots.includes(expectedRobotsSitemap),
      `dist/robots.txt missing ${expectedRobotsSitemap}`
    );
  }

  const seenTitles = new Set<string>();
  const seenDescriptions = new Set<string>();
  for (const routePath of ALL_CANONICAL_PATHS) {
    const relDir = routePath.replace(/^\/+/, '').replace(/\/+$/, '');
    const htmlFile = relDir ? path.join(distDir, relDir, 'index.html') : path.join(distDir, 'index.html');
    check(fs.existsSync(htmlFile), `Missing prerendered HTML file: ${path.relative(process.cwd(), htmlFile)}`);
    if (!fs.existsSync(htmlFile)) continue;

    const html = fs.readFileSync(htmlFile, 'utf8');
    const route = parseRoute(routePath);
    const meta = getSeoMetaForRoute(route);
    const canonicalUrl = `${SITE_ORIGIN}${meta.canonicalPath}`;

    check(html.includes(`rel="canonical" href="${canonicalUrl}"`), `${routePath}: missing exact canonical link`);
    check(
      html.includes(`property="og:image" content="${SITE_ORIGIN}/og-card.png"`),
      `${routePath}: missing og:image meta tag`
    );
    check(
      html.includes(`name="twitter:image" content="${SITE_ORIGIN}/og-card.png"`),
      `${routePath}: missing twitter:image meta tag`
    );
    check(
      html.includes('name="twitter:card" content="summary_large_image"'),
      `${routePath}: missing summary_large_image twitter:card`
    );
    check(!seenTitles.has(meta.title), `${routePath}: duplicate <title> "${meta.title}"`);
    seenTitles.add(meta.title);
    check(!seenDescriptions.has(meta.description), `${routePath}: duplicate meta description`);
    seenDescriptions.add(meta.description);
    check(
      meta.title.length >= 45 && meta.title.length <= 60,
      `${routePath}: <title> length ${meta.title.length} outside SERP-safe 45–60 chars ("${meta.title}")`
    );
    check(
      meta.description.length >= 120 && meta.description.length <= 162,
      `${routePath}: meta description length ${meta.description.length} outside SERP-safe 120–162 chars`
    );

    check(html.includes('"@type":"WebApplication"'), `${routePath}: missing WebApplication JSON-LD`);
    check(html.includes('"@type":"BreadcrumbList"'), `${routePath}: missing BreadcrumbList JSON-LD`);
    check(!html.includes('"@type":"FAQPage"'), `${routePath}: deprecated FAQPage markup must not be emitted`);
    check(/<h1[\s>][\s\S]*?<\/h1>/i.test(html), `${routePath}: missing prerendered <h1> in raw HTML`);
    check(!html.includes('<div id="root"></div>'), `${routePath}: #root is empty (prerendering failed)`);

    // Astro architecture gate: trust pages must stay pure zero-React static HTML
    if (
      routePath === '/about/' ||
      routePath === '/privacy/' ||
      routePath === '/terms/' ||
      routePath === '/contact/'
    ) {
      check(
        !html.includes('<astro-island'),
        `${routePath}: trust page must be pure zero-React static HTML (no <astro-island>)`
      );
    }

    if (route.page === 'state') {
      const normalizedHtml = html.replace(/<!--\s*-->/g, '');
      const dossier = getStateDossier(route.stateCode, 2027);
      const minSal = formatCurrencyWhole(dossier.referenceSalaries[0]);
      const maxSal = formatCurrencyWhole(dossier.referenceSalaries[dossier.referenceSalaries.length - 1]);
      const minHr = `$${dossier.referenceHourlyRates[0]}/hr`;
      const maxHr = `$${dossier.referenceHourlyRates[dossier.referenceHourlyRates.length - 1]}/hr`;
      check(
        normalizedHtml.includes(minSal) && normalizedHtml.includes(maxSal),
        `${routePath}: missing prerendered 5-tier salary table (${minSal}–${maxSal})`
      );
      check(
        normalizedHtml.includes(minHr) && normalizedHtml.includes(maxHr),
        `${routePath}: missing prerendered hourly take-home table (${minHr}–${maxHr})`
      );
      check(html.includes('state-qa-section'), `${routePath}: missing prerendered state statutory Q&A section`);
      check(
        !normalizedHtml.includes('FICA limits and 401(k) caps affect'),
        `${routePath}: legacy cloned FAQ boilerplate must not appear in prerendered HTML`
      );
    }
  }

  // Verify static 404.html emits noindex, nofollow without conflicting canonical or WebApplication JSON-LD
  const notFoundFile = path.join(distDir, '404.html');
  check(fs.existsSync(notFoundFile), 'Missing prerendered dist/404.html');
  if (fs.existsSync(notFoundFile)) {
    const html404 = fs.readFileSync(notFoundFile, 'utf8');
    check(
      /<meta\s+name="robots"\s+content="noindex,\s*nofollow"\s*\/?>/i.test(html404),
      'dist/404.html: missing noindex, nofollow robots meta tag'
    );
    check(
      !/<link\s+[^>]*rel="canonical"[^>]*>/i.test(html404),
      'dist/404.html: must NOT emit a rel="canonical" link on 404 error page'
    );
    check(
      !html404.includes('"@type":"WebApplication"') && !html404.includes('"@type": "WebApplication"'),
      'dist/404.html: must NOT emit homepage WebApplication JSON-LD on 404 error page'
    );
  }

  // Verify Astro eliminated stateDossiersA/B prose from client-side JS bundles
  const assetFiles = walkFiles(path.join(distDir, 'assets'), ['.js']);
  for (const assetFile of assetFiles) {
    const content = fs.readFileSync(assetFile, 'utf8');
    check(
      !content.includes('Pay Stub Audit Checkpoints') &&
        !content.includes('state-dossiers-a') &&
        !content.includes('state-dossiers-b'),
      `Client JS bundle ${path.basename(assetFile)} must not contain static state dossier prose`
    );
  }
}

runTaxSchemaGate();
runPrivacyRedlineGate();
runRuleManifestAndRegistryGate();
runSitemapAndPrerenderGate();

if (errors.length > 0) {
  console.error(`\n[audit-gate] FAILED with ${errors.length} violation(s):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `[audit-gate] PASSED: Tax Schema (2026/2027 Fed + 50 States & DC + Locals), Rules/Evidence, Privacy Redline, Anti-Template, Sitemap & ${ALL_CANONICAL_PATHS.length}-Route Prerender checks clean.`
);
