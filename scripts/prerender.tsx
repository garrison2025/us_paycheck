import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import React from 'react';
import { renderToString } from 'react-dom/server';
import App from '../src/AppSsr';
import { BUILD_ENGINE_VERSION, BUILD_RELEASE_ID } from '../src/lib/maintenance/buildStamp';
import { ALL_CANONICAL_PATHS, buildJsonLdGraph, getSeoMetaForRoute, parseRoute } from '../src/lib/router';

const SITE_ORIGIN = (process.env.SITE_ORIGIN || 'https://uspaycheckstudio.com').replace(/\/+$/, '');
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const TEMPLATE_PATH = path.join(DIST_DIR, 'index.html');

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function replaceMetaContent(html: string, attrKey: 'name' | 'property', key: string, content: string): string {
  const escaped = escapeHtmlAttr(content);
  const regex = new RegExp(
    `<meta\\s+[^>]*${attrKey}="${key}"[^>]*>`,
    'i'
  );
  const tag = `<meta ${attrKey}="${key}" content="${escaped}" />`;
  if (regex.test(html)) {
    return html.replace(regex, tag);
  }
  return html.replace('</head>', `    ${tag}\n  </head>`);
}

function injectCanonical(html: string, canonicalUrl: string): string {
  const tag = `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`;
  const regex = /<link\s+[^>]*rel="canonical"[^>]*>/i;
  if (regex.test(html)) {
    return html.replace(regex, tag);
  }
  return html.replace('</head>', `    ${tag}\n  </head>`);
}

function injectJsonLd(html: string, jsonLd: unknown): string {
  const serialized = JSON.stringify(jsonLd).replace(/</g, '\\u003c');
  const tag = `<script type="application/ld+json" id="studio-jsonld">${serialized}</script>`;
  const regex = /<script\s+type="application\/ld\+json"\s+id="studio-jsonld">[\s\S]*?<\/script>/i;
  if (regex.test(html)) {
    return html.replace(regex, tag);
  }
  return html.replace('</head>', `    ${tag}\n  </head>`);
}

function prerenderAllRoutes(): void {
  if (!fs.existsSync(TEMPLATE_PATH)) {
    throw new Error(`Missing Vite build template at ${TEMPLATE_PATH}. Run "vite build" first.`);
  }

  const template = fs.readFileSync(TEMPLATE_PATH, 'utf8');
  let generatedCount = 0;

  for (const routePath of ALL_CANONICAL_PATHS) {
    const route = parseRoute(routePath);
    const meta = getSeoMetaForRoute(route);
    const canonicalUrl = `${SITE_ORIGIN}${meta.canonicalPath}`;
    const jsonLd = buildJsonLdGraph(route, SITE_ORIGIN);

    const appHtml = renderToString(<App initialPath={routePath} />);

    let pageHtml = template;
    pageHtml = pageHtml.replace(
      /<title>[\s\S]*?<\/title>/i,
      `<title>${escapeHtmlText(meta.title)}</title>`
    );
    const ogImageUrl = `${SITE_ORIGIN}/og-card.png`;
    pageHtml = replaceMetaContent(pageHtml, 'name', 'description', meta.description);
    pageHtml = replaceMetaContent(pageHtml, 'property', 'og:title', meta.title);
    pageHtml = replaceMetaContent(pageHtml, 'property', 'og:description', meta.description);
    pageHtml = replaceMetaContent(pageHtml, 'property', 'og:url', canonicalUrl);
    pageHtml = replaceMetaContent(pageHtml, 'property', 'og:image', ogImageUrl);
    pageHtml = replaceMetaContent(pageHtml, 'property', 'og:image:alt', meta.title);
    pageHtml = replaceMetaContent(pageHtml, 'name', 'twitter:card', 'summary_large_image');
    pageHtml = replaceMetaContent(pageHtml, 'name', 'twitter:title', meta.title);
    pageHtml = replaceMetaContent(pageHtml, 'name', 'twitter:description', meta.description);
    pageHtml = replaceMetaContent(pageHtml, 'name', 'twitter:image', ogImageUrl);
    pageHtml = injectCanonical(pageHtml, canonicalUrl);
    pageHtml = injectJsonLd(pageHtml, jsonLd);
    pageHtml = pageHtml.replace(
      /<div\s+id="root"><\/div>/i,
      `<div id="root">${appHtml}</div>`
    );

    const relativeDir = routePath.replace(/^\/+/, '').replace(/\/+$/, '');
    const outFile = relativeDir
      ? path.join(DIST_DIR, relativeDir, 'index.html')
      : path.join(DIST_DIR, 'index.html');

    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, pageHtml, 'utf8');
    generatedCount += 1;
  }

  // Also emit static 404.html with noindex, nofollow for CDN/static-host unknown routes
  const notFoundRoute = parseRoute('/404/');
  const notFoundMeta = getSeoMetaForRoute(notFoundRoute);
  const notFoundAppHtml = renderToString(<App initialPath="/404/" />);
  let notFoundHtml = template;
  notFoundHtml = notFoundHtml.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtmlText(notFoundMeta.title)}</title>`
  );
  notFoundHtml = replaceMetaContent(notFoundHtml, 'name', 'description', notFoundMeta.description);
  notFoundHtml = replaceMetaContent(
    notFoundHtml,
    'name',
    'robots',
    notFoundMeta.robots ?? 'noindex, nofollow'
  );
  notFoundHtml = replaceMetaContent(notFoundHtml, 'property', 'og:title', notFoundMeta.title);
  notFoundHtml = replaceMetaContent(
    notFoundHtml,
    'property',
    'og:description',
    notFoundMeta.description
  );
  notFoundHtml = replaceMetaContent(
    notFoundHtml,
    'property',
    'og:url',
    `${SITE_ORIGIN}/404/`
  );
  notFoundHtml = replaceMetaContent(notFoundHtml, 'name', 'twitter:title', notFoundMeta.title);
  notFoundHtml = replaceMetaContent(
    notFoundHtml,
    'name',
    'twitter:description',
    notFoundMeta.description
  );
  notFoundHtml = notFoundHtml.replace(/<link\s+[^>]*rel="canonical"[^>]*>\s*/i, '');
  notFoundHtml = notFoundHtml.replace(
    /<script\s+type="application\/ld\+json"\s+id="studio-jsonld">[\s\S]*?<\/script>\s*/i,
    ''
  );
  notFoundHtml = notFoundHtml.replace(
    /<div\s+id="root"><\/div>/i,
    `<div id="root">${notFoundAppHtml}</div>`
  );
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), notFoundHtml, 'utf8');

  writeSitemapFiles();

  const robotsTxt = `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
  const publicDir = path.resolve(process.cwd(), 'public');
  fs.mkdirSync(publicDir, { recursive: true });
  fs.writeFileSync(path.join(publicDir, 'robots.txt'), robotsTxt, 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robotsTxt, 'utf8');

  const llmsSrc = path.join(publicDir, 'llms.txt');
  if (fs.existsSync(llmsSrc)) {
    fs.copyFileSync(llmsSrc, path.join(DIST_DIR, 'llms.txt'));
  }

  const buildInfo = {
    commit: process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA || 'local-uncommitted',
    releaseId: BUILD_RELEASE_ID,
    engineVersion: BUILD_ENGINE_VERSION,
    builtAt: new Date().toISOString(),
    canonicalRoutesCount: ALL_CANONICAL_PATHS.length,
  };
  fs.writeFileSync(path.join(DIST_DIR, 'build-info.json'), JSON.stringify(buildInfo, null, 2) + '\n', 'utf8');

  console.log(
    `[prerender] Successfully generated ${generatedCount} static HTML routes + 404.html + build-info.json + sitemap.xml + robots.txt + llms.txt.`
  );
}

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

function writeSitemapFiles(): void {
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

  const publicDir = path.resolve(process.cwd(), 'public');
  fs.mkdirSync(publicDir, { recursive: true });
  fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), xml, 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), xml, 'utf8');
}

prerenderAllRoutes();
