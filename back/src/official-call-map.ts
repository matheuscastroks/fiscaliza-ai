import { sql, type SQL } from 'drizzle-orm';
import type { Database } from './db.js';
import { officialCalls } from './schema.js';
import { httpError } from './http-errors.js';

import { MAP_CELL_POINTS_MAX, type MapViewport, type OfficialMapSnapshot } from '../../shared/official-map.js';

const MERCATOR_MAX_LATITUDE = 85.05112878;

function mercatorY(latitude: number) {
  const clamped = Math.max(-MERCATOR_MAX_LATITUDE, Math.min(latitude, MERCATOR_MAX_LATITUDE));
  return Math.log(Math.tan(Math.PI / 4 + clamped * Math.PI / 360));
}

function gridStep(span: number) {
  return 2 ** Math.ceil(Math.log2(Math.max(span / 32, Number.EPSILON)));
}

/** One database snapshot: counts and bounded spatial cells cover the same filters.
 * No full call payloads or list cursors are involved. The grid has at most 33x33 cells.
 * Cells with up to MAP_CELL_POINTS_MAX calls list id, point and type of each one, so
 * the app draws them as separate points with their category icon.
 */
export async function queryOfficialMap(db: Database, where: SQL, viewport: MapViewport): Promise<OfficialMapSnapshot> {
  const { north, south, east, west } = viewport;
  if (![north, south, east, west].every(Number.isFinite) || north <= south || east <= west ||
      north > 90 || south < -90 || east > 180 || west < -180) {
    throw httpError(400, 'Área visível do mapa inválida.');
  }
  // As células se mantêm na mesma posição ao arrastar na mesma escala.
  const xStep = gridStep((east - west) * Math.PI / 180);
  const yStep = gridStep(mercatorY(north) - mercatorY(south));
  const scaleKey = `${Math.log2(xStep)}:${Math.log2(yStep)}`;
  const result = await db.execute<OfficialMapSnapshot>(sql`
    WITH matching AS MATERIALIZED (
      SELECT ${officialCalls.id} AS id, ${officialCalls.latitude} AS latitude,
        ${officialCalls.longitude} AS longitude, ${officialCalls.serviceType} AS service_type,
        ${officialCalls.serviceSubtype} AS service_subtype,
        ${officialCalls.latitude} BETWEEN -90 AND 90 AND
          ${officialCalls.longitude} BETWEEN -180 AND 180 AS located
      FROM ${officialCalls} WHERE ${where}
    ), summary AS (
      SELECT count(*)::int AS total, count(*) FILTER (WHERE located)::int AS located_total,
        max(latitude) FILTER (WHERE located) AS north, min(latitude) FILTER (WHERE located) AS south,
        max(longitude) FILTER (WHERE located) AS east, min(longitude) FILTER (WHERE located) AS west
      FROM matching
    ), visible AS (
      SELECT *, floor(radians(longitude) / ${xStep}) AS x,
        floor(ln(tan(pi() / 4 + radians(greatest(${-MERCATOR_MAX_LATITUDE}, least(latitude, ${MERCATOR_MAX_LATITUDE}))) / 2)) / ${yStep}) AS y
      FROM matching WHERE located AND latitude BETWEEN ${south} AND ${north} AND longitude BETWEEN ${west} AND ${east}
    ), cells AS (
      SELECT concat(${scaleKey}::text, ':', x, ':', y) AS key, CASE WHEN count(*) = 1 THEN min(id) ELSE NULL END AS id,
        count(*)::int AS count, avg(latitude) AS latitude, avg(longitude) AS longitude,
        max(latitude) AS north, min(latitude) AS south, max(longitude) AS east, min(longitude) AS west,
        CASE WHEN count(*) <= ${MAP_CELL_POINTS_MAX} THEN json_agg(json_build_object(
          'id', id, 'latitude', latitude, 'longitude', longitude,
          'serviceType', service_type, 'serviceSubtype', service_subtype) ORDER BY id) END AS points
      FROM visible GROUP BY x, y ORDER BY x, y
    )
    SELECT total, located_total AS "locatedTotal", total - located_total AS "unlocatedTotal",
      CASE WHEN located_total > 0 THEN json_build_object(
        'north', north, 'south', south, 'east', east, 'west', west) END AS bounds,
      "visibleTotal", cells
    FROM summary CROSS JOIN (
      SELECT COALESCE(sum(count), 0)::int AS "visibleTotal",
        COALESCE(json_agg(cells), '[]'::json) AS cells FROM cells
    ) aggregated
  `);
  return result.rows[0];
}
