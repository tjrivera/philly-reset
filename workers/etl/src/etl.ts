import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import { orgs } from '../../shared/db/schema';

type Env = {
  DB: D1Database;
  ETL_ENABLED?: string;
  ETL_DRY_RUN?: string;
};

type EtlSource = {
  id: string;
  label: string;
  seedUrls: string[];
};

type ExtractedOrg = {
  name: string;
  mission?: string;
  website?: string;
  issueTags?: string[];
  sourceId: string;
};

type OrgRecord = {
  id: string;
  name: string;
  mission: string | null;
  website: string | null;
  issueTags: string[];
  source: string;
};

type EtlSummary = {
  runId: string;
  startedAt: string;
  sources: number;
  extracted: number;
  transformed: number;
  loaded: number;
  dryRun: boolean;
};

const STUB_SOURCES: EtlSource[] = [
  {
    id: 'seed-phl-civic',
    label: 'Seed list: Philadelphia civic orgs',
    seedUrls: ['https://example.org/orgs/philadelphia'],
  },
];

const STUB_ORGS: ExtractedOrg[] = [
  {
    name: 'Philly Housing Action',
    mission: 'Supports tenant stability, neighborhood resources, and fair housing access.',
    website: 'https://example.org/phl-housing-action',
    issueTags: ['Housing justice', 'Community safety'],
    sourceId: 'seed-phl-civic',
  },
  {
    name: 'Transit Forward Philly',
    mission: 'Advocates for reliable, accessible public transit across the city.',
    website: 'https://example.org/transit-forward-phl',
    issueTags: ['Transit access', 'Climate resilience'],
    sourceId: 'seed-phl-civic',
  },
  {
    name: 'Neighborhood Mutual Aid',
    mission: 'Coordinates local support networks for food, supplies, and care.',
    website: 'https://example.org/neighborhood-mutual-aid',
    issueTags: ['Mutual aid', 'Food access'],
    sourceId: 'seed-phl-civic',
  },
];

export async function runEtl(env: Env): Promise<EtlSummary> {
  const startedAt = new Date().toISOString();
  const runId = `etl_${Date.now().toString(36)}`;
  const enabled = env.ETL_ENABLED ? env.ETL_ENABLED === 'true' : true;
  const dryRun = env.ETL_DRY_RUN === 'true';

  if (!enabled) {
    return {
      runId,
      startedAt,
      sources: 0,
      extracted: 0,
      transformed: 0,
      loaded: 0,
      dryRun,
    };
  }

  const sources = await extractSources();
  const extracted = await extractOrganizations(sources);
  const transformed = extracted.map(transformOrganization);
  const loaded = dryRun ? 0 : await loadOrganizations(env, transformed);

  return {
    runId,
    startedAt,
    sources: sources.length,
    extracted: extracted.length,
    transformed: transformed.length,
    loaded,
    dryRun,
  };
}

async function extractSources(): Promise<EtlSource[]> {
  return STUB_SOURCES;
}

async function extractOrganizations(sources: EtlSource[]): Promise<ExtractedOrg[]> {
  if (sources.length === 0) {
    return [];
  }

  // TODO: Replace with real scraping + enrichment. For now return stub orgs.
  return STUB_ORGS;
}

function transformOrganization(org: ExtractedOrg): OrgRecord {
  return {
    id: slugify(org.name),
    name: org.name.trim(),
    mission: org.mission?.trim() ?? null,
    website: org.website?.trim() ?? null,
    issueTags: normalizeTags(org.issueTags ?? []),
    source: org.sourceId,
  };
}

async function loadOrganizations(env: Env, records: OrgRecord[]) {
  if (!env.DB || records.length === 0) {
    return 0;
  }

  const db = drizzle(env.DB);
  const now = sql`datetime('now')`;
  let loaded = 0;

  for (const record of records) {
    await db
      .insert(orgs)
      .values({
        id: record.id,
        name: record.name,
        mission: record.mission,
        website: record.website,
        issueTags: JSON.stringify(record.issueTags),
        source: record.source,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [orgs.id],
        set: {
          name: record.name,
          mission: record.mission,
          website: record.website,
          issueTags: JSON.stringify(record.issueTags),
          source: record.source,
          updatedAt: now,
        },
      });

    loaded += 1;
  }

  return loaded;
}

function normalizeTags(values: string[]) {
  return Array.from(
    new Set(
      values
        .filter((value) => typeof value === 'string')
        .map((value) => value.trim())
        .filter(Boolean)
    )
  );
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}
