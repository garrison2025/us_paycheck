import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { buildIncidentKey } from '../src/lib/maintenance/decision';
import { ALL_STATE_CODES } from '../src/lib/tax/states';

interface RegistrySource {
  sourceId: string;
  jurisdiction: string;
  group: string;
  agency: string;
  indexUrl: string;
  documentUrl: string;
  correctionsUrl?: string;
  allowedDomains: string[];
  format: string;
  parserVersion: string;
  locator: string;
  keyFootnotes?: string;
  urlPrecision: 'document' | 'portal-needs-deep-link';
  manualVerificationFallback?: boolean;
  checkCadence: string;
  windowRule?: string;
  nextCheckAt: string;
}

interface SourceRegistryFile {
  schemaVersion: string;
  updatedAt: string;
  core18States: string[];
  sources: RegistrySource[];
}

interface HashSnapshot {
  schemaVersion?: string;
  updatedAt: string;
  hashes: Record<
    string,
    {
      approvedFor?: string;
      sha256: string;
      linkedPdfs: string[];
      status: number;
      checkedAt: string;
    }
  >;
}

const REGISTRY_PATH = path.resolve(process.cwd(), 'sources/registry.json');
const SNAPSHOT_PATH = path.resolve(process.cwd(), 'scripts/source-hashes.json');
const STATUS_PATH = path.resolve(process.cwd(), 'maintenance-status.json');
const MAX_BODY_BYTES = 10 * 1024 * 1024; // 10 MB safety cap

function loadRegistry(): SourceRegistryFile {
  if (!fs.existsSync(REGISTRY_PATH)) {
    throw new Error(`Missing V1.4 source registry at ${REGISTRY_PATH}`);
  }
  return JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8')) as SourceRegistryFile;
}

function isAllowedHost(urlString: string, allowedDomains: string[]): boolean {
  try {
    const host = new URL(urlString).hostname.toLowerCase();
    return allowedDomains.some((d) => {
      const clean = d.toLowerCase();
      return host === clean || host.endsWith(`.${clean}`);
    });
  } catch {
    return false;
  }
}

function normalizeRuleBody(rawHtml: string): string {
  return rawHtml
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<header[\s\S]*?<\/header>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<aside[\s\S]*?<\/aside>/gi, ' ')
    .replace(/<input[^>]*type=["']hidden["'][^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractLinkedPdfs(rawHtml: string, baseUrl: string, allowedDomains: string[]): string[] {
  const found = new Set<string>();
  const hrefRegex = /href\s*=\s*["']([^"']+\.pdf(?:\?[^"']*)?)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = hrefRegex.exec(rawHtml)) !== null) {
    try {
      const resolved = new URL(match[1], baseUrl).toString();
      if (isAllowedHost(resolved, allowedDomains)) {
        found.add(resolved);
      }
    } catch {
      // Ignore malformed relative hrefs
    }
  }
  return Array.from(found).sort();
}

function detectInvalidScrape(status: number, bodyText: string, rawHtml = ''): string | null {
  if (status === 403 || status === 401) {
    return `HTTP ${status} access denied`;
  }
  if (status === 404 && /<title[^>]*>\s*403\s+error\s+page\s*<\/title>/i.test(rawHtml)) {
    return 'HTTP 403/404 WAF access denied (403 Error Page)';
  }
  if (status < 200 || status >= 300) {
    return `Unexpected HTTP ${status}`;
  }
  if (bodyText.length < 80) {
    return `Empty or truncated document (${bodyText.length} chars)`;
  }
  if (/\b(sign in to continue|please log in|access denied|captcha|bot verification)\b/i.test(bodyText)) {
    return 'Detected login wall or bot-challenge page (M03 reject)';
  }
  return null;
}

async function fetchWithRetry(
  url: string,
  allowedDomains: string[],
  maxRetries = 2
): Promise<{ status: number; finalUrl: string; buffer: Buffer; contentType: string }> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        redirect: 'follow',
        headers: {
          'User-Agent': 'USPaycheckStudio-TaxPatrol/1.4',
          Accept: 'text/html,application/pdf,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
      clearTimeout(timeout);

      const finalUrl = res.url || url;
      if (!isAllowedHost(finalUrl, allowedDomains)) {
        throw new Error(`Rejected redirect to untrusted domain: ${finalUrl}`);
      }

      const contentLength = Number(res.headers.get('content-length') || '0');
      if (contentLength > MAX_BODY_BYTES) {
        throw new Error(`Document exceeds ${MAX_BODY_BYTES} byte safety cap`);
      }

      if (res.status >= 500 && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }

      const buffer = Buffer.from(await res.arrayBuffer());
      if (buffer.length > MAX_BODY_BYTES) {
        throw new Error(`Downloaded payload exceeds ${MAX_BODY_BYTES} byte safety cap`);
      }
      return {
        status: res.status,
        finalUrl,
        buffer,
        contentType: res.headers.get('content-type') || '',
      };
    } catch (err) {
      clearTimeout(timeout);
      lastError = err;
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

async function main(): Promise<void> {
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has('--dry-run');
  const updateBaseline = args.has('--update');
  const registry = loadRegistry();

  if (dryRun) {
    const covered = new Set<string>();
    let docCount = 0;
    let portalCount = 0;

    for (const s of registry.sources) {
      if (!/^https:\/\/[^\s]+$/.test(s.documentUrl)) {
        throw new Error(`Invalid documentUrl for ${s.sourceId}: ${s.documentUrl}`);
      }
      if (!isAllowedHost(s.documentUrl, s.allowedDomains)) {
        throw new Error(`documentUrl host not in allowedDomains for ${s.sourceId}: ${s.documentUrl}`);
      }
      if (!s.locator || s.locator.trim().length < 5) {
        throw new Error(`Missing locator description for ${s.sourceId}`);
      }
      if (s.urlPrecision !== 'document' && s.urlPrecision !== 'portal-needs-deep-link') {
        throw new Error(`Invalid urlPrecision for ${s.sourceId}: ${s.urlPrecision}`);
      }
      if (s.urlPrecision === 'document') docCount += 1;
      else portalCount += 1;
      covered.add(s.jurisdiction);
    }

    if (!covered.has('US')) {
      throw new Error('sources/registry.json missing US federal jurisdiction coverage');
    }
    const missingStates = ALL_STATE_CODES.filter((code) => !covered.has(code));
    if (missingStates.length > 0) {
      throw new Error(`sources/registry.json missing jurisdictions: ${missingStates.join(', ')}`);
    }

    console.log(
      `[patrol:sources] Dry-run OK — ${registry.sources.length} sources covering US + all 51 jurisdictions (${docCount} document, ${portalCount} portal-needs-deep-link).`
    );
    return;
  }

  const prev: HashSnapshot = fs.existsSync(SNAPSHOT_PATH)
    ? (JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8')) as HashSnapshot)
    : { schemaVersion: '1.4.0', updatedAt: '', hashes: {} };

  const next: HashSnapshot = {
    schemaVersion: '1.4.0',
    updatedAt: new Date().toISOString(),
    hashes: { ...prev.hashes },
  };

  const changed: Array<{ source: RegistrySource; incidentKey: string; reason: string }> = [];
  const fetchErrors: Array<{
    source: RegistrySource;
    incidentKey: string;
    reason: string;
    wafBlocked: boolean;
  }> = [];
  const isWafReason = (reason: string): boolean =>
    /^HTTP 403\b|HTTP 403\/404 WAF|Invalid PDF response \(HTTP 403\b/.test(reason);
  let successCount = 0;
  const matched = new Set<string>();
  const ruleKey = crypto
    .createHash('sha256')
    .update(fs.readFileSync('rules/manifest-index.json', 'utf8').replace(/\r\n/g, '\n'), 'utf8')
    .digest('hex');

  for (const source of registry.sources) {
    const incidentKey = buildIncidentKey(
      source.jurisdiction,
      source.group,
      new Date().toISOString().slice(0, 10)
    );
    try {
      const res = await fetchWithRetry(source.documentUrl, source.allowedDomains);
      const isPdf =
        res.contentType.toLowerCase().includes('application/pdf') ||
        source.documentUrl.toLowerCase().endsWith('.pdf');

      let sha256: string;
      let linkedPdfs: string[] = [];

      if (isPdf) {
        const header = res.buffer.subarray(0, 5).toString('ascii');
        if (res.status < 200 || res.status >= 300 || res.buffer.length < 100 || header !== '%PDF-') {
          const reason = `Invalid PDF response (HTTP ${res.status}, bytes=${res.buffer.length}, magic=${JSON.stringify(header)})`;
          fetchErrors.push({
            source,
            incidentKey,
            reason,
            wafBlocked: Boolean(source.manualVerificationFallback && isWafReason(reason)),
          });
          continue;
        }
        sha256 = crypto.createHash('sha256').update(res.buffer).digest('hex');
      } else {
        const html = res.buffer.toString('utf8');
        const normalized = normalizeRuleBody(html);
        const invalidReason = detectInvalidScrape(res.status, normalized, html);
        if (invalidReason) {
          fetchErrors.push({
            source,
            incidentKey,
            reason: invalidReason,
            wafBlocked: Boolean(source.manualVerificationFallback && isWafReason(invalidReason)),
          });
          continue;
        }
        sha256 = crypto.createHash('sha256').update(normalized, 'utf8').digest('hex');
        linkedPdfs = extractLinkedPdfs(html, res.finalUrl, source.allowedDomains);
      }

      const approvedFor = crypto.createHash('sha256').update(JSON.stringify([ruleKey, source])).digest('hex');
      const prevEntry = prev.hashes[source.sourceId];
      let hasDrift = false;
      if (prevEntry) {
        const pdfChanged =
          JSON.stringify(prevEntry.linkedPdfs ?? []) !== JSON.stringify(linkedPdfs);
        if (prevEntry.sha256 !== sha256 || pdfChanged) {
          hasDrift = true;
          changed.push({
            source,
            incidentKey,
            reason: pdfChanged
              ? `Linked official PDF list changed (${prevEntry.linkedPdfs?.length ?? 0} -> ${linkedPdfs.length})`
              : `Rule body digest changed (${prevEntry.sha256.slice(0, 10)} -> ${sha256.slice(0, 10)})`,
          });
        }
      }

      if (!updateBaseline && !hasDrift && prevEntry?.approvedFor === approvedFor) matched.add(source.sourceId);
      if (updateBaseline || !prevEntry || !hasDrift) {
        next.hashes[source.sourceId] = {
          approvedFor: updateBaseline ? approvedFor : prevEntry?.approvedFor,
          sha256,
          linkedPdfs,
          status: res.status,
          checkedAt: new Date().toISOString(),
        };
      }
      successCount += 1;
    } catch (err) {
      fetchErrors.push({
        source,
        incidentKey,
        reason: err instanceof Error ? err.message : String(err),
        wafBlocked: false,
      });
    }
  }

  // Persist initial baseline or newly succeeded sources without overwriting unreviewed drift hashes
  fs.writeFileSync(SNAPSHOT_PATH, JSON.stringify(next, null, 2) + '\n', 'utf8');

  const eligible = [...new Set(registry.sources.map(s => s.jurisdiction))].filter(code =>
    registry.sources.filter(s => s.jurisdiction === code).every(s => matched.has(s.sourceId)));
  const canRefreshFreshness = matched.size === registry.sources.length && changed.length === 0 && fetchErrors.length === 0 && successCount === registry.sources.length;
  const wafBlockedCount = fetchErrors.filter((e) => e.wafBlocked).length;
  const unexpectedFailedCount = fetchErrors.length - wafBlockedCount;
  const statusRecord = {
    eligible, ruleKey, runId: process.env.GITHUB_RUN_ID, commit: process.env.GITHUB_SHA,
    lastCompletedAt: new Date().toISOString(),
    totalSources: registry.sources.length,
    successCount,
    changedCount: changed.length,
    failedCount: fetchErrors.length,
    wafBlockedCount,
    unexpectedFailedCount,
    canRefreshFreshness,
    failedSources: fetchErrors.map((e) => ({
      sourceId: e.source.sourceId,
      incidentKey: e.incidentKey,
      reason: e.reason,
      wafBlocked: e.wafBlocked,
    })),
    nextDueAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
  };
  fs.writeFileSync(STATUS_PATH, JSON.stringify(statusRecord, null, 2) + '\n', 'utf8');

  const reportLines: string[] = [
    `## V1.4 Official Tax Source Patrol Report`,
    `- Checked sources: **${registry.sources.length}** (Succeeded: **${successCount}**)`,
    `- Changed sources: **${changed.length}**`,
    `- Failed/rejected sources: **${fetchErrors.length}** (WAF-403 manual review: **${wafBlockedCount}**, unexpected: **${unexpectedFailedCount}**)`,
    `- Eligible to refresh 14-day freshness: **${canRefreshFreshness ? 'YES' : 'NO'}**`,
    '',
  ];

  if (changed.length > 0) {
    reportLines.push('### Changed Official Sources (Review Required)');
    for (const c of changed) {
      reportLines.push(
        `- \`${c.incidentKey}\` **${c.source.agency}** (${c.source.documentUrl}) — ${c.reason}`
      );
    }
    reportLines.push('');
  }

  if (fetchErrors.length > 0) {
    reportLines.push('### Fetch / Validation Rejections (Freshness NOT Extended)');
    for (const e of fetchErrors) {
      const tag = e.wafBlocked
        ? ' [WAF-403 · manual verification required; freshness NOT extended]'
        : '';
      reportLines.push(
        `- \`${e.incidentKey}\` **${e.source.agency}** (${e.source.documentUrl}) — ${e.reason}${tag}`
      );
    }
    reportLines.push('');
  }

  fs.writeFileSync(path.resolve(process.cwd(), 'patrol-report.md'), reportLines.join('\n'), 'utf8');
  console.log(reportLines.join('\n'));

  if (!updateBaseline && matched.size !== registry.sources.length) {
    fs.appendFileSync('patrol-report.md', '\nApproved, unchanged sources: ' + matched.size + '/' + registry.sources.length + '. Review unmatched baselines before renewal.\n');
  }
  if (changed.length > 0 || (!updateBaseline && !fetchErrors.length && !canRefreshFreshness)) {
    process.exit(2);
  }
  if (fetchErrors.length > 0) {
    process.exit(3);
  }
}

main().catch((err) => {
  console.error('[patrol:sources] Fatal error:', err);
  process.exit(1);
});
