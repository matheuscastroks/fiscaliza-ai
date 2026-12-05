import { RIO_MUNICIPALITY_ID } from './constants.js';
import { and, eq, gte, inArray, lt, lte, or, sql, type SQL } from 'drizzle-orm';
import type { ReadDatabase } from './db.js';
import { officialCalls } from './schema.js';
import { territorialBoundaryAliases } from './territorial-schema.js';
import type { NeighborhoodOverview } from '../../shared/contracts.js';
import { assertValidPartitionDate } from './integrations/rio1746/queries.js';
import { normalizedName } from './integrations/siurb/mapper.js';
import {
  failPublic,
  getBoundaryRecord,
  getPublicSources,
} from './public-data-repository.js';
import { zeladoriaCondition } from './explorable-calls.js';
import { queryOpenedRange } from './official-call-overview.js';

export function officialDateConditions(start?: string, end?: string): SQL[] {
  const result: SQL[] = [];
  let lower: Date | undefined, upper: Date | undefined;
  const parse = (value: string) => {
    try {
      assertValidPartitionDate(value.slice(0, 10));
      // Um dia sem hora é o dia no Rio (UTC-3), não em UTC: "2026-10-01"
      // começa às 03:00 UTC. Mesma regra das datas importadas do 1746.
      const date = new Date(
        /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00-03:00` : value,
      );
      if (!Number.isFinite(date.getTime())) throw new Error();
      return date;
    } catch {
      throw failPublic(400, 'Período inválido. Use datas válidas.');
    }
  };
  if (start) {
    lower = parse(start);
    result.push(gte(officialCalls.openedAt, lower));
  }
  if (end) {
    upper = parse(end);
    result.push(
      /^\d{4}-\d{2}-\d{2}$/.test(end)
        ? lt(officialCalls.openedAt, new Date(upper.getTime() + 86400000))
        : lte(officialCalls.openedAt, upper),
    );
  }
  if (
    lower &&
    upper &&
    (end && /^\d{4}-\d{2}-\d{2}$/.test(end)
      ? lower.getTime() >= upper.getTime() + 86400000
      : upper < lower)
  )
    throw failPublic(400, 'O fim do período deve ser posterior ao início.');
  return result;
}

/** Explicit aliases first; fallback verifies BOTH cadastral code and exact normalized name. */
export async function officialTerritoryScope(db: ReadDatabase, id: string) {
  if (!/^rio-neighborhood:\d{3}$/.test(id))
    throw failPublic(400, 'Identificador de bairro inválido.');
  const boundary = await getBoundaryRecord(db, id);
  const aliases = await db
    .select()
    .from(territorialBoundaryAliases)
    .where(
      and(
        eq(territorialBoundaryAliases.sourceId, 'rio1746'),
        eq(territorialBoundaryAliases.boundaryId, id),
      ),
    );
  const trusted = aliases.map((row) => row.externalCode);
  const candidates = [boundary.externalId, String(Number(boundary.externalId))];
  const pairs = await db
    .selectDistinct({
      code: officialCalls.neighborhoodId,
      name: officialCalls.neighborhoodName,
    })
    .from(officialCalls)
    .where(
      and(
        eq(officialCalls.municipalityId, RIO_MUNICIPALITY_ID),
        inArray(officialCalls.neighborhoodId, candidates),
      ),
    );
  const verified = pairs.filter(
    (pair) =>
      pair.code &&
      pair.name &&
      normalizedName(pair.name) === normalizedName(boundary.name),
  );
  const checks: SQL[] = [
    ...verified.map(
      (pair) =>
        and(
          eq(officialCalls.neighborhoodId, pair.code!),
          eq(officialCalls.neighborhoodName, pair.name!),
        )!,
    ),
  ];
  if (trusted.length)
    checks.push(inArray(officialCalls.neighborhoodId, trusted));
  return {
    boundary,
    confirmed: checks.length > 0,
    where: checks.length
      ? and(eq(officialCalls.municipalityId, RIO_MUNICIPALITY_ID), or(...checks))!
      : sql`false`,
  };
}

export async function getNeighborhoodOverview(
  db: ReadDatabase,
  id: string,
  startDate: string,
  endDate: string,
): Promise<NeighborhoodOverview> {
  const dates = officialDateConditions(startDate, endDate);
  const scope = await officialTerritoryScope(db, id);
  const { boundary } = scope;
  const sources = await getPublicSources(db);
  const source = sources.find((source) => source.sourceId === 'rio1746');
  const known = scope.confirmed && source?.state !== 'unavailable';
  const where = scope.confirmed ? and(scope.where, await zeladoriaCondition(db)) : undefined;
  const available = scope.confirmed ? await queryOpenedRange(db, where) : null;
  const selected = known ? await db
    .select({
      type: officialCalls.serviceType,
      count: sql<number>`count(*)::int`,
      total: sql<number>`sum(count(*)) over ()::int`,
    })
    .from(officialCalls)
    .where(and(where, ...dates))
    .groupBy(officialCalls.serviceType)
    .orderBy(sql`count(*) desc`)
    .limit(10) : [];
  return {
    neighborhood: {
      id: boundary.id,
      name: boundary.name,
      municipalityId: boundary.municipalityId,
    },
    sources,
    calls: {
      total: known ? (selected[0]?.total ?? 0) : null,
      topServices: selected.map(({ type, count }) => ({ type, count })),
      requestedStart: startDate,
      requestedEnd: endDate,
      availableStart: available?.minOpenedAt?.slice(0, 10) ?? null,
      availableEnd: available?.maxOpenedAt?.slice(0, 10) ?? null,
      // A complete partition import does not prove a continuous historical series.
      coverage:
        source?.coverage === 'partial' ? 'partial' : 'unknown',
    },
  };
}
