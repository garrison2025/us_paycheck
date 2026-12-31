import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { getFederalRules } from '../src/lib/tax/federal';
import { LOCAL_TAX_OPTIONS } from '../src/lib/tax/locals';
import { getAllStates } from '../src/lib/tax/states';
import type { SupportedTaxYear, TaxBracket } from '../src/lib/tax/types';

interface RegistryEntry {
  sourceId: string;
  jurisdiction: string;
  urlPrecision: string;
}

interface RegistryFile {
  sources: RegistryEntry[];
}

const RULES_DIR = path.resolve(process.cwd(), 'rules');
const EVIDENCE_DIR = path.resolve(process.cwd(), 'evidence');
const REGISTRY_PATH = path.resolve(process.cwd(), 'sources/registry.json');

function toCents(dollars: number): number {
  return Math.round(dollars * 100);
}

function toRateDecimal(rate: number): string {
  return Number(rate.toFixed(6)).toString();
}

function serializeBrackets(brackets: TaxBracket[]) {
  return brackets.map((b) => ({
    minCents: toCents(b.min),
    maxCents: b.max === null ? null : toCents(b.max),
    rateDecimal: toRateDecimal(b.rate),
  }));
}

function buildFederalArtifact(year: SupportedTaxYear, sourceIds: string[]) {
  const fed = getFederalRules(year);
  return {
    schemaVersion: '1.4.0',
    ruleId: `US:federal:${year}`,
    jurisdiction: 'US',
    taxYear: year,
    effectiveFrom: `${year}-01-01`,
    effectiveToExclusive: `${year + 1}-01-01`,
    status: fed.status,
    sourceUrl: fed.source_url,
    sourceIds,
    standardDeductionCents: {
      single: toCents(fed.standardDeduction.single),
      mfs: toCents(fed.standardDeduction.mfs),
      mfj: toCents(fed.standardDeduction.mfj),
      hoh: toCents(fed.standardDeduction.hoh),
    },
    fica: {
      socialSecurityRateDecimal: toRateDecimal(fed.fica.socialSecurityRate),
      socialSecurityWageCapCents: toCents(fed.fica.socialSecurityWageCap),
      medicareRateDecimal: toRateDecimal(fed.fica.medicareRate),
      additionalMedicareRateDecimal: toRateDecimal(fed.fica.additionalMedicareRate),
      additionalMedicareWithholdingThresholdCents: toCents(fed.fica.additionalMedicareWithholdingThreshold),
    },
    retirementLimitsCents: {
      limit401k403b: toCents(fed.retirementLimits.limit401k403b),
      catchup50Plus: toCents(fed.retirementLimits.catchup50Plus),
      superCatchup60To63: toCents(fed.retirementLimits.superCatchup60To63),
      dcCombinedLimit: toCents(fed.retirementLimits.dcCombinedLimit),
      limit457bSeparate: toCents(fed.retirementLimits.limit457bSeparate),
    },
    hsaLimitsCents: {
      selfOnly: toCents(fed.hsaLimits.selfOnly),
      family: toCents(fed.hsaLimits.family),
      catchup55Plus: toCents(fed.hsaLimits.catchup55Plus),
    },
    brackets: {
      single: serializeBrackets(fed.brackets.single),
      mfs: serializeBrackets(fed.brackets.mfs),
      mfj: serializeBrackets(fed.brackets.mfj),
      hoh: serializeBrackets(fed.brackets.hoh),
    },
  };
}

function buildStatesArtifact(year: SupportedTaxYear, sourcesByJur: Map<string, string[]>) {
  const states = getAllStates(year);
  return {
    schemaVersion: '1.4.0',
    taxYear: year,
    effectiveFrom: `${year}-01-01`,
    effectiveToExclusive: `${year + 1}-01-01`,
    jurisdictions: states.map((st) => ({
      ruleId: `${st.code}:state:${year}`,
      jurisdiction: st.code,
      name: st.name,
      taxType: st.taxType,
      status: st.status,
      effectiveFrom: st.effective_date,
      effectiveToExclusive: `${year + 1}-01-01`,
      sourceUrl: st.source_url,
      sourceIds: sourcesByJur.get(st.code) ?? [],
      flatRateDecimal: st.flatRate !== undefined ? toRateDecimal(st.flatRate) : null,
      standardDeductionCents: st.standardDeduction
        ? {
            single: toCents(st.standardDeduction.single),
            mfs: toCents(st.standardDeduction.mfs),
            mfj: toCents(st.standardDeduction.mfj),
            hoh: toCents(st.standardDeduction.hoh),
          }
        : null,
      mandatoryPrograms: st.mandatoryPrograms.map((p) => ({
        id: p.id,
        totalRateDecimal: toRateDecimal(p.totalRate),
        employeeRateDecimal: toRateDecimal(p.employeeRate),
        wageCapCents: p.wageCap === null ? null : toCents(p.wageCap),
        effectiveFrom: p.effective_date,
        effectiveToExclusive: `${year + 1}-01-01`,
      })),
    })),
  };
}

function buildLocalsArtifact(sourcesByJur: Map<string, string[]>) {
  return {
    schemaVersion: '1.4.0',
    taxYear: 2026,
    localRules: LOCAL_TAX_OPTIONS.map((loc) => ({
      ruleId: `LOCAL:${loc.id}`,
      jurisdiction: loc.stateCode,
      localId: loc.id,
      type: loc.type,
      status: loc.status,
      effectiveFrom: loc.effective_date,
      effectiveToExclusive: '2028-01-01',
      rateDecimal: loc.rate !== undefined ? toRateDecimal(loc.rate) : null,
      annualFlatTaxCents: loc.annualFlatTax !== undefined ? toCents(loc.annualFlatTax) : null,
      versionedRates: (loc.versionedRates ?? []).map((vr, idx, arr) => ({
        effectiveFrom: vr.effective_date,
        effectiveToExclusive: arr[idx + 1]?.effective_date ?? '2028-01-01',
        rateDecimal: toRateDecimal(vr.rate),
      })),
      sourceUrl: loc.source_url,
      sourceIds: sourcesByJur.get(loc.stateCode) ?? [],
    })),
  };
}

function sha256(content: string): string {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

function main(): void {
  const checkOnly = process.argv.includes('--check');
  const registry = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8')) as RegistryFile;
  const sourcesByJur = new Map<string, string[]>();
  const precisionById = new Map<string, string>();
  for (const s of registry.sources) {
    precisionById.set(s.sourceId, s.urlPrecision);
    const list = sourcesByJur.get(s.jurisdiction) ?? [];
    list.push(s.sourceId);
    sourcesByJur.set(s.jurisdiction, list);
  }

  const fedSources = sourcesByJur.get('US') ?? [];
  const artifacts: Record<string, string> = {
    'federal-2026.json': JSON.stringify(buildFederalArtifact(2026, fedSources), null, 2) + '\n',
    'federal-2027.json': JSON.stringify(buildFederalArtifact(2027, fedSources), null, 2) + '\n',
    'states-2026.json': JSON.stringify(buildStatesArtifact(2026, sourcesByJur), null, 2) + '\n',
    'states-2027.json': JSON.stringify(buildStatesArtifact(2027, sourcesByJur), null, 2) + '\n',
    'locals-2026.json': JSON.stringify(buildLocalsArtifact(sourcesByJur), null, 2) + '\n',
  };

  const fileDigests: Record<string, string> = {};
  for (const [name, content] of Object.entries(artifacts)) {
    fileDigests[name] = sha256(content);
  }

  const indexPayload =
    JSON.stringify(
      {
        schemaVersion: '1.4.0',
        dataContract: 'cents+decimal-string+half-open-interval',
        artifacts: fileDigests,
      },
      null,
      2
    ) + '\n';

  const evidencePayload =
    JSON.stringify(
      {
        schemaVersion: '1.4.0',
        provenanceScope:
          'Maps structured rule artifacts to sources/registry.json sourceIds, urlPrecision, and regression test IDs. Portal entries require deep PDF link confirmation during live patrol.',
        totalSourcesRegistered: registry.sources.length,
        documentPrecisionSources: registry.sources.filter((s) => s.urlPrecision === 'document').length,
        portalNeedsDeepLinkSources: registry.sources.filter((s) => s.urlPrecision !== 'document').length,
        artifactEvidence: Object.keys(artifacts).map((file) => ({
          artifact: `rules/${file}`,
          sha256: fileDigests[file],
          goldenTests: ['T01–T18', 'tests/golden-cases.json'],
          sourceIds: file.startsWith('federal')
            ? fedSources
            : Array.from(sourcesByJur.values()).flat(),
        })),
      },
      null,
      2
    ) + '\n';

  if (checkOnly) {
    for (const [name, expected] of Object.entries({ ...artifacts, 'manifest-index.json': indexPayload })) {
      const target = path.join(RULES_DIR, name);
      if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== expected) {
        throw new Error(`Rule artifact drift in rules/${name}. Run "npm run rules:export".`);
      }
    }
    const evTarget = path.join(EVIDENCE_DIR, 'rules-evidence.json');
    if (!fs.existsSync(evTarget) || fs.readFileSync(evTarget, 'utf8') !== evidencePayload) {
      throw new Error('Evidence drift in evidence/rules-evidence.json. Run "npm run rules:export".');
    }
    console.log('[rules:check] PASSED — all rules/*.json and evidence/rules-evidence.json match engine sources.');
    return;
  }

  fs.mkdirSync(RULES_DIR, { recursive: true });
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  for (const [name, content] of Object.entries(artifacts)) {
    fs.writeFileSync(path.join(RULES_DIR, name), content, 'utf8');
  }
  fs.writeFileSync(path.join(RULES_DIR, 'manifest-index.json'), indexPayload, 'utf8');
  fs.writeFileSync(path.join(EVIDENCE_DIR, 'rules-evidence.json'), evidencePayload, 'utf8');
  console.log(
    `[rules:export] Wrote ${Object.keys(artifacts).length} rule JSON files + manifest-index.json + evidence/rules-evidence.json.`
  );
}

main();
