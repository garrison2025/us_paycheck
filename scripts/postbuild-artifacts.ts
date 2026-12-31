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
  const allStates = getAllStates(2026);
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

  // 4. Ensure llms.txt copied
  const llmsSrc = path.join(PUBLIC_DIR, 'llms.txt');
  if (fs.existsSync(llmsSrc)) {
    fs.copyFileSync(llmsSrc, path.join(DIST_DIR, 'llms.txt'));
  }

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
