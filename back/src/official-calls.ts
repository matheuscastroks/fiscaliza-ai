import { publicCallCoordinates, publicCallDetails } from './official-call-exposure.js';
import { hasRestrictedCallLocation } from '../../shared/zeladoria.js';
import { queryOfficialMap } from './official-call-map.js';
import { RIO_MUNICIPALITY_ID } from './constants.js';
import {
  officialDateConditions,
  officialTerritoryScope,
} from './neighborhood-overview.js';
import { parseRadiusFilter, officialRadiusCondition } from './official-call-radius.js';
import { isInsideRioMunicipality } from './territory-location.js';
import { httpError as fail, ok } from './http-errors.js';
import { queryOfficialOverview } from './official-call-overview.js';
import { dataVersion, type ResponseCache } from './response-cache.js';
import {
  callCursorScope,
  decodeCallCursor,
  encodeCallCursor,
} from './official-call-pagination.js';
import type { FastifyInstance } from 'fastify';
import {
  and,
  desc,
  eq,
  gte,
  getTableColumns,
  ilike,
  inArray,
  isNotNull,
  lte,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import type { Database } from './db.js';
import { officialCalls } from './schema.js';
import {
  getPublicSyncStatus,
} from './integrations/rio1746/sync.js';
import type { OfficialCallsQueryParams, OfficialCall } from '../../shared/contracts.js';
import {
  isMacroThemeId,
  serviceTypesForTheme,
} from '../../shared/service-themes.js';
import {
  serviceTypeSpellings,
  zeladoriaCondition,
  zeladoriaServiceTypes,
  zeladoriaTypeOptions,
} from './explorable-calls.js';

export function formatOfficialCall(
  row: typeof officialCalls.$inferSelect,
): OfficialCall {
  const restricted = hasRestrictedCallLocation(row.serviceSubtype);
  return {
    id: row.id,
    externalId: row.externalId,
    source: 'rio1746',
    municipalityId: row.municipalityId,
    serviceCategory: row.serviceCategory,
    serviceType: row.serviceType,
    serviceSubtype: row.serviceSubtype,
    organizationName: row.organizationName,
    officialStatus: row.officialStatus,
    officialSituation: row.officialSituation,
    officialSituationType: row.officialSituationType,
    statusJustification: restricted ? null : row.statusJustification,
    openedAt: row.openedAt.toISOString(),
    closedAt: row.closedAt ? row.closedAt.toISOString() : null,
    targetDate: row.targetDate ? row.targetDate.toISOString() : null,
    diagnosisTargetDate: row.diagnosisTargetDate
      ? row.diagnosisTargetDate.toISOString()
      : null,
    diagnosedAt: row.diagnosedAt ? row.diagnosedAt.toISOString() : null,
    viaOmbudsman: row.viaOmbudsman,
    sourceUpdatedAt: row.sourceUpdatedAt
      ? row.sourceUpdatedAt.toISOString()
      : null,
    withinDeadline: row.withinDeadline,
    timeRemaining: row.timeRemaining,
    timeUnit: row.timeUnit,
    deadlineType: row.deadlineType,
    complaintsCount: row.complaintsCount,
    streetName: restricted ? null : row.streetName,
    neighborhoodId: row.neighborhoodId,
    neighborhoodName: row.neighborhoodName,
    subprefecture: row.subprefecture,
    latitude: restricted ? null : row.latitude,
    longitude: restricted ? null : row.longitude,
    sourcePartitionDate: row.sourcePartitionDate
      ? String(row.sourcePartitionDate)
      : null,
    importedAt: row.importedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function buildPeriodCondition(periodDaysRaw?: string): SQL | undefined {
  if (!periodDaysRaw) return undefined;
  const periodDays = parseInt(periodDaysRaw, 10);
  if (!Number.isInteger(periodDays) || periodDays < 1 || periodDays > 365) {
    return undefined;
  }
  // Contado a partir de agora, como dizem os rótulos ("Últimos 7 dias").
  return sql`${officialCalls.openedAt} >= now() - (${periodDays} * INTERVAL '1 day')`;
}

/** Escapa % e _ para o texto digitado casar literalmente num ILIKE. */
export const escapeLike = (value: string) => value.replace(/[\\%_]/g, '\\$&');

const text = (maxLength: number) => ({ type: 'string', maxLength });
const digits = (max: number) => ({
  type: 'string',
  pattern: `^[0-9]{1,${max}}$`,
});
// Cada parâmetro é um texto simples; repetir o parâmetro (?search=a&search=b) dá 400.
const filterProperties = {
  neighborhoodId: text(100),
  bairro: text(100),
  tipo: text(150),
  tema: text(50),
  situacao: text(100),
  periodDays: digits(3),
  startDate: text(32),
  endDate: text(32),
};
const callsQuerySchema = {
  type: 'object',
  // Parâmetro desconhecido é erro de quem chama, não filtro ignorado em silêncio.
  additionalProperties: false,
  properties: {
    ...filterProperties,
    page: digits(4),
    limit: digits(4),
    cursor: text(2048),
    includeTotal: { type: 'string', enum: ['true', 'false'] },
    subtipo: text(200),
    hasCoordinates: { type: 'string', enum: ['true', 'false'] },
    search: text(100),
    centerLatitude: text(32),
    centerLongitude: text(32),
    radiusMeters: text(16),
    north: text(32),
    south: text(32),
    east: text(32),
    west: text(32),
  },
};
const overviewQuerySchema = {
  type: 'object',
  additionalProperties: false,
  properties: filterProperties,
};
const callIdParams = {
  type: 'object',
  required: ['id'],
  additionalProperties: false,
  properties: { id: { type: 'string', minLength: 1, maxLength: 100, pattern: '^[A-Za-z0-9_-]+$' } },
};
const MAX_OFFSET_PAGE = 500;

type FilterQuery = {
  neighborhoodId?: string;
  bairro?: string;
  tipo?: string;
  tema?: string;
  situacao?: string;
  periodDays?: string;
  startDate?: string;
  endDate?: string;
};

export function registerOfficialCallsRoutes(
  app: FastifyInstance,
  db: Database,
  cache: ResponseCache,
) {
  // Filtros compartilhados pela lista e pelo panorama.
  // `protocol`: número exato digitado na busca. Ele alcança qualquer chamado,
  // mesmo fora da zeladoria, para que um protocolo conhecido possa ser salvo.
  async function commonConditions(query: FilterQuery, protocol?: string) {
    const zeladoria = await zeladoriaCondition(db);
    const conditions: SQL[] = [
      eq(officialCalls.municipalityId, RIO_MUNICIPALITY_ID),
      protocol ? or(zeladoria, eq(officialCalls.externalId, protocol))! : zeladoria,
    ];
    if (query.neighborhoodId && query.bairro)
      throw fail(400, 'Use um identificador de bairro ou nome, não ambos.');
    const territory = query.neighborhoodId
      ? await officialTerritoryScope(db, query.neighborhoodId)
      : { confirmed: true, where: undefined };
    if (territory.where) conditions.push(territory.where);
    if (query.bairro)
      conditions.push(
        ilike(officialCalls.neighborhoodName, escapeLike(query.bairro.trim())),
      );
    if (query.tipo)
      conditions.push(inArray(officialCalls.serviceType, await serviceTypeSpellings(db, query.tipo)));
    if (query.tema) {
      const tema = query.tema.trim();
      if (!isMacroThemeId(tema)) throw fail(400, 'Tema de serviço inválido.');
      const types = serviceTypesForTheme(await zeladoriaServiceTypes(db), tema);
      conditions.push(
        types.length > 0 ? inArray(officialCalls.serviceType, types) : sql`false`,
      );
    }
    if (query.situacao)
      conditions.push(
        eq(officialCalls.officialSituation, query.situacao.trim()),
      );
    const periodCondition =
      query.startDate || query.endDate
        ? undefined
        : buildPeriodCondition(query.periodDays);
    if (periodCondition) conditions.push(periodCondition);
    conditions.push(...officialDateConditions(query.startDate, query.endDate));
    return { conditions, territory };
  }

  type CallsQuery = Partial<Record<keyof OfficialCallsQueryParams, string>>;

  // The map and cursor list share every data filter; only representation differs.
  async function callConditions(query: CallsQuery) {
    const radius = parseRadiusFilter(query);
    if (radius) {
      const inside = await isInsideRioMunicipality(db, { latitude: radius.centerLatitude, longitude: radius.centerLongitude });
      if (!inside) throw fail(422, 'Escolha um ponto dentro do Rio de Janeiro.');
    }
    const { conditions, territory } = await commonConditions(
      query,
      query.search?.trim() || undefined,
    );
    if (radius) conditions.push(publicCallCoordinates, officialRadiusCondition(radius));
    if (query.subtipo) {
      conditions.push(
        eq(officialCalls.serviceSubtype, query.subtipo.trim()),
      );
    }
    if (query.hasCoordinates === 'true') {
      conditions.push(publicCallCoordinates);
    }

    if (query.search) {
      const term = `%${escapeLike(query.search.trim())}%`;
      const foldedTerm = sql`official_search_fold(${term})`;
      const searchCond = or(
        sql`official_search_fold(${officialCalls.serviceType}) LIKE ${foldedTerm}`,
        sql`official_search_fold(${officialCalls.serviceSubtype}) LIKE ${foldedTerm}`,
        sql`official_search_fold(${officialCalls.neighborhoodName}) LIKE ${foldedTerm}`,
        sql`official_search_fold(${officialCalls.organizationName}) LIKE ${foldedTerm}`,
        and(publicCallDetails, sql`official_search_fold(${officialCalls.statusJustification}) LIKE ${foldedTerm}`),
        ilike(officialCalls.externalId, term),
      );
      if (searchCond) conditions.push(searchCond);
    }

    // Spatial bounding box filter if coordinates passed
    const north = radius?.clip?.north ?? parseFloat(query.north || '');
    const south = radius?.clip?.south ?? parseFloat(query.south || '');
    const east = radius?.clip?.east ?? parseFloat(query.east || '');
    const west = radius?.clip?.west ?? parseFloat(query.west || '');
    if (
      Number.isFinite(north) &&
      Number.isFinite(south) &&
      Number.isFinite(east) &&
      Number.isFinite(west)
    ) {
      const bboxCond = and(
        gte(officialCalls.latitude, Math.min(south, north)),
        lte(officialCalls.latitude, Math.max(south, north)),
        gte(officialCalls.longitude, Math.min(west, east)),
        lte(officialCalls.longitude, Math.max(west, east)),
      );
      if (bboxCond) conditions.push(publicCallCoordinates, bboxCond);
    }

    return { conditions, territory };
  }

  const mapProperties = Object.fromEntries(Object.entries(callsQuerySchema.properties)
    .filter(([key]) => !['page', 'limit', 'cursor', 'includeTotal', 'hasCoordinates'].includes(key)));
  app.get<{ Querystring: CallsQuery & { viewNorth: string; viewSouth: string; viewEast: string; viewWest: string } }>(
    '/api/rio1746/map',
    { schema: { querystring: {
      type: 'object', additionalProperties: false,
      required: ['viewNorth', 'viewSouth', 'viewEast', 'viewWest'],
      properties: {
        ...mapProperties,
        viewNorth: { type: 'number', minimum: -90, maximum: 90 },
        viewSouth: { type: 'number', minimum: -90, maximum: 90 },
        viewEast: { type: 'number', minimum: -180, maximum: 180 },
        viewWest: { type: 'number', minimum: -180, maximum: 180 },
      },
    } } },
    async (req) => {
      const { conditions, territory } = await callConditions(req.query);
      const snapshot = await queryOfficialMap(db, and(...conditions)!, {
        north: Number(req.query.viewNorth), south: Number(req.query.viewSouth),
        east: Number(req.query.viewEast), west: Number(req.query.viewWest),
      });
      return ok({ ...snapshot, territoryConfirmed: territory.confirmed });
    },
  );

  // 1. List calls with rich filtering, visible map area bounding box, period, and pagination
  app.get<{
    Querystring: {
      page?: string;
      centerLatitude?: string;
      centerLongitude?: string;
      radiusMeters?: string;
      cursor?: string;
      includeTotal?: string;
      limit?: string;
      neighborhoodId?: string;
      bairro?: string;
      tipo?: string;
      tema?: string;
      subtipo?: string;
      situacao?: string;
      hasCoordinates?: string;
      search?: string;
      periodDays?: string;
      startDate?: string;
      endDate?: string;
      north?: string;
      south?: string;
      east?: string;
      west?: string;
    };
  }>('/api/rio1746/calls', { schema: { querystring: callsQuerySchema } }, async (req) => {
    const page = Math.max(1, parseInt(req.query.page || '1', 10) || 1);
    const limit = Math.min(
      1000,
      Math.max(1, parseInt(req.query.limit || '100', 10) || 100),
    );
    if (page > MAX_OFFSET_PAGE)
      throw fail(400, 'Use o cursor para continuar a lista.');
    const offset = (page - 1) * limit;
    if (req.query.cursor && page !== 1)
      throw fail(400, 'Use cursor ou página, não ambos.');
    const scope = callCursorScope(req.query);
    let cursor: { date: string; id: string } | undefined;
    if (req.query.cursor) {
      try {
        cursor = decodeCallCursor(req.query.cursor, scope);
      } catch {
        throw fail(400, 'Cursor inválido ou incompatível com os filtros.');
      }
    }

    const { conditions, territory } = await callConditions(req.query);

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Continuations need only one look-ahead row, not another full COUNT.
    const total =
      req.query.includeTotal === 'false'
        ? null
        : ((
            await db
              .select({ count: sql<number>`count(*)::int` })
              .from(officialCalls)
              .where(whereClause)
          )[0]?.count ?? 0);
    const pageWhere = cursor
      ? and(
          whereClause,
          sql`(${officialCalls.openedAt}, ${officialCalls.externalId}) < (${cursor.date}::timestamptz, ${cursor.id})`,
        )
      : whereClause;

    const rows = await db
      .select({
        ...getTableColumns(officialCalls),
        cursorDate: sql<string>`to_char(${officialCalls.openedAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(officialCalls)
      .where(pageWhere)
      .orderBy(desc(officialCalls.openedAt), desc(officialCalls.externalId))
      .limit(limit + 1)
      .offset(offset);
    const hasMore = rows.length > limit;
    const visibleRows = rows.slice(0, limit);
    const last = visibleRows.at(-1);

    return ok({
      territoryConfirmed: territory.confirmed,
      calls: visibleRows.map(formatOfficialCall),
      total,
      page,
      limit,
      hasMore,
      nextCursor:
        hasMore && last
          ? encodeCallCursor(last.cursorDate, last.externalId, scope)
          : null,
    });
  });

  // 2. Details of single official call
  app.get<{ Params: { id: string } }>(
    '/api/rio1746/calls/:id',
    { schema: { params: callIdParams } },
    async (req) => {
    const paramId = req.params.id;
    const isPrefixed = paramId.startsWith('rio1746-');
    const externalId = isPrefixed ? paramId.replace('rio1746-', '') : paramId;

    const rows = await db
      .select()
      .from(officialCalls)
      .where(
        or(
          eq(officialCalls.id, paramId),
          eq(officialCalls.externalId, externalId),
        ),
      )
      .limit(1);

    if (rows.length === 0) {
      throw fail(404, 'Chamado oficial 1746 não encontrado.');
    }

    return ok(formatOfficialCall(rows[0]));
  });

  // 3. Filter options available in the current database
  app.get('/api/rio1746/filters', async () => {
    const version = await dataVersion(db);
    return cache.get('filters', version, () => loadFilters());
  });
  async function loadFilters() {
    // As opções refletem só o que o Explorar pode mostrar.
    const zeladoria = await zeladoriaCondition(db);
    const [bairrosResult, subtiposResult, situacoesResult] =
      await Promise.all([
        db
          .selectDistinct({ name: officialCalls.neighborhoodName })
          .from(officialCalls)
          .where(and(zeladoria, isNotNull(officialCalls.neighborhoodName)))
          .orderBy(officialCalls.neighborhoodName),
        db
          .selectDistinct({ subtype: officialCalls.serviceSubtype })
          .from(officialCalls)
          .where(zeladoria)
          .orderBy(officialCalls.serviceSubtype),
        db
          .selectDistinct({ situation: officialCalls.officialSituation })
          .from(officialCalls)
          .where(and(zeladoria, isNotNull(officialCalls.officialSituation)))
          .orderBy(officialCalls.officialSituation),
      ]);

    return ok({
      bairros: bairrosResult.map((r) => r.name).filter(Boolean) as string[],
      tipos: await zeladoriaTypeOptions(db),
      subtipos: subtiposResult
        .map((r) => r.subtype)
        .filter(Boolean) as string[],
      situacoes: situacoesResult
        .map((r) => r.situation)
        .filter(Boolean) as string[],
    });
  }

  // 4. Aggregated territorial overview and SLA/outcome indicators
  app.get<{
    Querystring: {
      neighborhoodId?: string;
      bairro?: string;
      tipo?: string;
      tema?: string;
      situacao?: string;
      periodDays?: string;
      startDate?: string;
      endDate?: string;
    };
  }>('/api/rio1746/overview', { schema: { querystring: overviewQuerySchema } }, async (req) => {
    const version = await dataVersion(db);
    return cache.get(`overview:${JSON.stringify(req.query)}`, version, async () => {
      const { conditions, territory } = await commonConditions(req.query);
      const whereClause = and(...conditions);

      return ok({
        ...(await queryOfficialOverview(db, whereClause)),
        territoryConfirmed: territory.confirmed,
      });
    });
  });

  // 5. Check sync status
  app.get('/api/rio1746/sync-status', async () => {
    const status = await getPublicSyncStatus(db);
    return ok(status);
  });

}
