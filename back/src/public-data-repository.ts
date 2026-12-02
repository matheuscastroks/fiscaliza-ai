import { RIO_MUNICIPALITY_ID } from './constants.js';
import { httpError } from './http-errors.js';
import { and, asc, eq, inArray } from 'drizzle-orm';
import type { ReadDatabase } from './db.js';
import {
  dataSources,
  territorialBoundaries,
} from './territorial-schema.js';
import { officialCalls } from './schema.js';
import { getPublicSyncStatus } from './integrations/rio1746/sync.js';
import {
  getSiurbLayer,
  ACTIVE_SIURB_LAYER_IDS,
} from './integrations/siurb/catalog.js';
import type {
  NeighborhoodBoundary,
  PublicSource,
} from '../../shared/contracts.js';
export const failPublic = httpError;
export const publishedSource = () =>
  and(
    eq(dataSources.usage, 'individual'),
    inArray(dataSources.state, ['available', 'stale']),
    eq(dataSources.coverage, 'complete'),
  );
export async function getSiurbSources(
  db: ReadDatabase,
): Promise<PublicSource[]> {
  const rows = await db
    .select()
    .from(dataSources)
    .where(
      inArray(
        dataSources.id,
        ACTIVE_SIURB_LAYER_IDS.map((id) => getSiurbLayer(id).sourceId),
      ),
    );
  return ACTIVE_SIURB_LAYER_IDS.map((id): PublicSource => {
    const layer = getSiurbLayer(id),
      row = rows.find((row) => row.id === layer.sourceId);
    if (!row)
      return {
        sourceId: layer.sourceId,
        publicationId: null,
        name: 'Limites de bairros',
        provider: 'Instituto Pereira Passos / PCRJ',
        officialUrl: layer.url,
        attribution: layer.attribution,
        usage: layer.usage,
        usageEvidenceUrl: layer.usageEvidenceUrl,
        state: 'unavailable',
        coverage: 'unknown',
        publishedAt: null,
        sourceUpdatedAt: null,
        referenceDate: null,
        unresolvedCount: null,
      };
    const state =
      row.usage !== 'individual'
        ? 'restricted'
        : !row.publishedRunId
          ? 'unavailable'
          : row.state;
    const unresolved = row.details.unresolved;
    return {
      sourceId: row.id,
      publicationId: row.publishedRunId,
      name: row.name,
      provider: row.provider,
      officialUrl: row.officialUrl,
      attribution: row.attribution,
      usage: row.usage,
      usageEvidenceUrl: row.usageEvidenceUrl,
      state,
      coverage: row.publishedRunId ? row.coverage : 'unknown',
      publishedAt: row.publishedRunId
        ? (row.publishedAt?.toISOString() ?? null)
        : null,
      sourceUpdatedAt: row.sourceUpdatedAt?.toISOString() ?? null,
      referenceDate: row.referenceDate,
      unresolvedCount:
        typeof unresolved === 'number' &&
        Number.isSafeInteger(unresolved) &&
        state !== 'restricted'
          ? unresolved
          : null,
    };
  });
}
export async function getPublicSources(
  db: ReadDatabase,
): Promise<PublicSource[]> {
  const sources = await getSiurbSources(db);
  const status = await getPublicSyncStatus(db);
  const [any] = await db
    .select({ id: officialCalls.id })
    .from(officialCalls)
    .where(eq(officialCalls.municipalityId, RIO_MUNICIPALITY_ID))
    .limit(1);
  return [
    ...sources,
    {
      sourceId: 'rio1746',
      publicationId: null,
      name: 'Central 1746',
      provider: 'Prefeitura da Cidade do Rio de Janeiro / DATA.RIO',
      officialUrl: 'https://www.data.rio/',
      attribution: 'Prefeitura da Cidade do Rio de Janeiro',
      usage: 'individual',
      usageEvidenceUrl: null,
      state:
        any || status?.lastSyncAt
          ? status?.latestRun?.status === 'failed'
            ? 'stale'
            : 'available'
          : 'unavailable',
      coverage: status?.latestRun?.coverage ?? 'unknown',
      referenceDate: status?.lastPartitionDate ?? null,
      publishedAt: status?.lastSyncAt ?? null,
      sourceUpdatedAt: null,
      unresolvedCount: null,
    },
  ];
}
export const activeBoundaries = () =>
  and(
    eq(territorialBoundaries.municipalityId, RIO_MUNICIPALITY_ID),
    eq(dataSources.id, territorialBoundaries.sourceId),
    eq(dataSources.publishedRunId, territorialBoundaries.lastSeenRunId),
    publishedSource(),
  );
export async function listPublicBoundaries(db: ReadDatabase) {
  return db
    .select({
      id: territorialBoundaries.id,
      name: territorialBoundaries.name,
      municipalityId: territorialBoundaries.municipalityId,
    })
    .from(territorialBoundaries)
    .innerJoin(dataSources, eq(dataSources.id, territorialBoundaries.sourceId))
    .where(activeBoundaries())
    .orderBy(asc(territorialBoundaries.name), asc(territorialBoundaries.id));
}
export async function getBoundaryRecord(db: ReadDatabase, id: string) {
  const [row] = await db
    .select({
      id: territorialBoundaries.id,
      name: territorialBoundaries.name,
      municipalityId: territorialBoundaries.municipalityId,
      sourceId: territorialBoundaries.sourceId,
      externalId: territorialBoundaries.externalId,
      geometry: territorialBoundaries.geometry,
    })
    .from(territorialBoundaries)
    .innerJoin(dataSources, eq(dataSources.id, territorialBoundaries.sourceId))
    .where(and(activeBoundaries(), eq(territorialBoundaries.id, id)))
    .limit(1);
  if (!row) throw failPublic(404, 'Bairro não encontrado na base publicada.');
  return row;
}
export async function getPublicBoundary(
  db: ReadDatabase,
  id: string,
): Promise<NeighborhoodBoundary> {
  const row = await getBoundaryRecord(db, id);
  const source = (await getSiurbSources(db)).find(
    (s) => s.sourceId === row.sourceId,
  )!;
  return {
    id: row.id,
    name: row.name,
    municipalityId: row.municipalityId,
    geometry: row.geometry,
    provenance: source,
  };
}
