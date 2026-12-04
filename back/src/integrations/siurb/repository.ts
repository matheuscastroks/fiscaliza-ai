import { and, eq, sql } from 'drizzle-orm';
import type { Database } from '../../db.js';
import {
  dataSources,
  territorialBoundaries,
  territorialBoundaryAliases,
} from '../../territorial-schema.js';
import { sourceSyncRuns } from '../../schema.js';
import { SIURB_NEIGHBORHOOD_LAYER } from './catalog.js';
import type { MappingResult } from './mapper.js';
import type { LayerSnapshot } from './client.js';

// O catálogo é a fonte da verdade da origem e do uso permitido: uma mudança
// nele (URL, atribuição, licença) precisa chegar ao banco, não só na primeira vez.
export async function ensureSiurbNeighborhoodSource(db: Database) {
  const layer = SIURB_NEIGHBORHOOD_LAYER;
  const catalog = {
    officialUrl: layer.url,
    attribution: layer.attribution,
    usage: layer.usage,
    usageEvidenceUrl: layer.usageEvidenceUrl,
  };
  await db
    .insert(dataSources)
    .values({
      id: layer.sourceId,
      name: 'Limites de bairros',
      provider: 'Instituto Pereira Passos / PCRJ',
      ...catalog,
    })
    .onConflictDoUpdate({ target: dataSources.id, set: catalog });
}
export async function publishSiurbSnapshot(
  db: Database,
  runId: string,
  snapshot: LayerSnapshot,
  mapped: Extract<MappingResult, { kind: 'valid' }>[],
) {
  const layer = SIURB_NEIGHBORHOOD_LAYER;
  return db.transaction(async (tx) => {
    const [source] = await tx
      .select()
      .from(dataSources)
      .where(eq(dataSources.id, layer.sourceId));
    if (source.usage !== 'individual')
      throw new Error('Fonte sem autorização para publicação individual.');
    if (source.publishedRunId && mapped.length === 0) {
      const [count] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(territorialBoundaries)
        .where(
          and(
            eq(territorialBoundaries.sourceId, layer.sourceId),
            eq(territorialBoundaries.lastSeenRunId, source.publishedRunId),
          ),
        );
      if (count.n > 0)
        throw new Error(
          'Snapshot vazio inesperado; publicação anterior preservada.',
        );
    }
    let inserted = 0;
    let updated = 0;
    for (const item of mapped) {
      const row = { ...item.value, lastSeenRunId: runId };
      const [written] = await tx
        .insert(territorialBoundaries)
        .values(row)
        .onConflictDoUpdate({ target: territorialBoundaries.id, set: row })
        .returning({ inserted: sql<boolean>`(xmax = 0)` });
      if (written.inserted) inserted++;
      else updated++;
      for (const code of [row.externalId, String(Number(row.externalId))])
        await tx
          .insert(territorialBoundaryAliases)
          .values({
            sourceId: layer.sourceId,
            externalCode: code,
            boundaryId: row.id,
          })
          .onConflictDoUpdate({
            target: [
              territorialBoundaryAliases.sourceId,
              territorialBoundaryAliases.externalCode,
            ],
            set: { boundaryId: row.id },
          });
    }
    await tx
      .update(dataSources)
      .set({
        publishedRunId: runId,
        publishedAt: new Date(),
        state: 'available',
        coverage: 'complete',
        referenceDate: snapshot.probe.referenceDate,
        sourceUpdatedAt: snapshot.probe.sourceUpdatedAt
          ? new Date(snapshot.probe.sourceUpdatedAt)
          : null,
        details: {
          mappingVersion: 'siurb-v1',
          count: mapped.length,
          unresolved: 0,
          fields: snapshot.probe.fields,
        },
      })
      .where(eq(dataSources.id, layer.sourceId));
    const [run] = await tx
      .update(sourceSyncRuns)
      .set({
        status: 'success',
        coverage: 'complete',
        finishedAt: new Date(),
        receivedCount: snapshot.features.length,
        importedCount: inserted,
        updatedCount: updated,
        details: { mappingVersion: 'siurb-v1', unresolved: 0 },
      })
      .where(eq(sourceSyncRuns.id, runId))
      .returning();
    return run;
  });
}
