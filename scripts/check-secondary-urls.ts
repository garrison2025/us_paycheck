import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

interface RegistryFile {
  sources: Array<{
    documentUrl?: string;
    indexUrl?: string;
    correctionsUrl?: string;
  }>;
}

const REGISTRY_PATH = path.resolve(process.cwd(), 'sources/registry.json');
const TARGET_FILES = [
  'src/lib/tax/federal.ts',
  'src/lib/tax/states.ts',
  'src/lib/tax/statesPhase2.ts',
  'src/lib/tax/locals.ts',
  'src/views/MethodologyView.tsx',
];

function extractSecondaryUrls(): string[] {
  const reg = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8')) as RegistryFile;
  const primaryUrls = new Set<string>();
  for (const s of reg.sources) {
    if (s.documentUrl) primaryUrls.add(s.documentUrl);
    if (s.indexUrl) primaryUrls.add(s.indexUrl);
    if (s.correctionsUrl) primaryUrls.add(s.correctionsUrl);
  }

  const found = new Set<string>();
  const urlRe = /https:\/\/[^\s'"`<>)]+/g;
  for (const rel of TARGET_FILES) {
    const full = path.resolve(process.cwd(), rel);
    if (!fs.existsSync(full)) continue;
    const content = fs.readFileSync(full, 'utf8');
    for (const m of content.matchAll(urlRe)) {
      const raw = m[0].replace(/\$\{taxYear\}/g, '2027');
      if (raw.includes('${')) continue;
      if (!primaryUrls.has(raw)) {
        found.add(raw);
      }
    }
  }
  return Array.from(found).sort();
}

async function checkUrl(url: string): Promise<{
  url: string;
  kind: 'ok' | 'waf' | 'dead' | 'network';
  status?: number;
  detail?: string;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'USPaycheckStudio-TaxPatrol/1.4',
        Accept: 'text/html,application/pdf,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    clearTimeout(timer);
    if (res.status >= 200 && res.status < 300) {
      return { url, kind: 'ok', status: res.status };
    }
    if (res.status === 404 || res.status === 410) {
      return { url, kind: 'dead', status: res.status };
    }
    if (res.status === 401 || res.status === 403 || res.status === 405 || res.status === 429) {
      return { url, kind: 'waf', status: res.status };
    }
    return { url, kind: 'network', status: res.status };
  } catch (err) {
    clearTimeout(timer);
    return {
      url,
      kind: 'network',
      detail: err instanceof Error ? err.message : String(err),
    };
  }
}

async function main(): Promise<void> {
  const urls = extractSecondaryUrls();
  const results = await Promise.all(urls.map(checkUrl));
  const ok = results.filter((r) => r.kind === 'ok');
  const waf = results.filter((r) => r.kind === 'waf');
  const dead = results.filter((r) => r.kind === 'dead');
  const net = results.filter((r) => r.kind === 'network');

  console.log(
    `[check:secondary-urls] Checked ${results.length} secondary URLs — OK: ${ok.length}, WAF (403/405): ${waf.length}, Network/Timeout: ${net.length}, Dead (404/410): ${dead.length}.`
  );
  for (const r of [...dead, ...net, ...waf]) {
    console.log(`  [${r.kind.toUpperCase()}${r.status ? ` ${r.status}` : ''}] ${r.url}${r.detail ? ` (${r.detail})` : ''}`);
  }
  if (dead.length > 0) {
    console.error(`[check:secondary-urls] FAILED — ${dead.length} dead 404/410 URL(s) detected.`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[check:secondary-urls] Fatal error:', err);
  process.exit(1);
});
