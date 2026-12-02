import { MAP_CELL_POINTS_MAX, type OfficialCallMapQueryParams, type OfficialMapPoint, type OfficialMapSnapshot } from '@/shared/official-map';
import { request } from './http';
import type {
  OfficialCall,
  OfficialCallsFilterOptions,
  OfficialCallsListResponse,
  OfficialCallsQueryParams,
} from '@/shared/contracts';

function officialCallsSearchParams(params: OfficialCallsQueryParams) {
  const query = new URLSearchParams();
  if (params.centerLatitude !== undefined) query.set('centerLatitude', String(params.centerLatitude));
  if (params.centerLongitude !== undefined) query.set('centerLongitude', String(params.centerLongitude));
  if (params.radiusMeters !== undefined) query.set('radiusMeters', String(params.radiusMeters));
  if (params.cursor) query.set('cursor', params.cursor);
  if (params.includeTotal !== undefined)
    query.set('includeTotal', String(params.includeTotal));
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.limit !== undefined) query.set('limit', String(params.limit));
  if (params.neighborhoodId) query.set('neighborhoodId', params.neighborhoodId);
  else if (params.bairro) query.set('bairro', params.bairro);
  if (params.tipo) query.set('tipo', params.tipo);
  if (params.tema) query.set('tema', params.tema);
  if (params.subtipo) query.set('subtipo', params.subtipo);
  if (params.situacao) query.set('situacao', params.situacao);
  if (params.hasCoordinates !== undefined) {
    query.set('hasCoordinates', String(params.hasCoordinates));
  }
  if (params.search) query.set('search', params.search);
  if (params.periodDays !== undefined) {
    query.set('periodDays', String(params.periodDays));
  }
  if (params.startDate) query.set('startDate', params.startDate);
  if (params.endDate) query.set('endDate', params.endDate);
  if (params.north !== undefined) query.set('north', String(params.north));
  if (params.south !== undefined) query.set('south', String(params.south));
  if (params.east !== undefined) query.set('east', String(params.east));
  if (params.west !== undefined) query.set('west', String(params.west));

  return query;
}

export async function fetchOfficialCalls(
  params: OfficialCallsQueryParams = {},
  signal?: AbortSignal,
): Promise<OfficialCallsListResponse> {
  const query = officialCallsSearchParams(params);
  const qs = query.toString();
  return request<OfficialCallsListResponse>(
    `/rio1746/calls${qs ? `?${qs}` : ''}`,
    'GET',
    undefined,
    signal,
  );
}

/** Spatial representation uses the same filters while excluding list pagination. */
export async function fetchOfficialMap(params: OfficialCallMapQueryParams, signal?: AbortSignal): Promise<OfficialMapSnapshot> {
  const query = officialCallsSearchParams(params);
  for (const key of ['page', 'limit', 'cursor', 'includeTotal', 'hasCoordinates']) query.delete(key);
  for (const key of ['viewNorth', 'viewSouth', 'viewEast', 'viewWest'] as const) {
    query.set(key, String(params[key]));
  }
  const snapshot = await request<OfficialMapSnapshot>('/rio1746/map?' + query.toString(), 'GET', undefined, signal);
  // Servidores anteriores a `points` ainda respondem com células. Em áreas
  // pequenas, complete os pontos com uma única página dos mesmos chamados.
  if (snapshot.visibleTotal > 100 || !snapshot.cells.some(needsMapPoints)) return snapshot;
  try {
    const calls = await fetchOfficialCalls({
      ...params,
      north: Math.min(params.viewNorth, params.north ?? params.viewNorth),
      south: Math.max(params.viewSouth, params.south ?? params.viewSouth),
      east: Math.min(params.viewEast, params.east ?? params.viewEast),
      west: Math.max(params.viewWest, params.west ?? params.viewWest),
      hasCoordinates: true,
      includeTotal: false,
      cursor: undefined,
      page: undefined,
      limit: 100,
    }, signal);
    if (calls.nextCursor || calls.calls.length !== snapshot.visibleTotal) return snapshot;
    const points = calls.calls.flatMap((call): OfficialMapPoint[] => (
      call.latitude == null || call.longitude == null ? [] : [{
        id: call.id,
        latitude: call.latitude,
        longitude: call.longitude,
        serviceType: call.serviceType,
        serviceSubtype: call.serviceSubtype,
      }]
    ));
    return {
      ...snapshot,
      cells: snapshot.cells.map((cell) => {
        if (!needsMapPoints(cell)) return cell;
        const members = points.filter(({ latitude, longitude }) => (
          latitude >= cell.south && latitude <= cell.north && longitude >= cell.west && longitude <= cell.east
        ));
        return members.length === cell.count ? { ...cell, points: members } : cell;
      }),
    };
  } catch (error) {
    if (signal?.aborted) throw error;
    return snapshot;
  }
}

function needsMapPoints({ count, points }: OfficialMapSnapshot['cells'][number]) {
  return count > 0 && count <= MAP_CELL_POINTS_MAX && points?.length !== count;
}

export async function fetchOfficialCall(
  id: string,
  signal?: AbortSignal,
): Promise<OfficialCall> {
  return request<OfficialCall>(
    `/rio1746/calls/${encodeURIComponent(id)}`,
    'GET',
    undefined,
    signal,
  );
}

export async function fetchOfficialFilters(signal?: AbortSignal): Promise<OfficialCallsFilterOptions> {
  return request<OfficialCallsFilterOptions>('/rio1746/filters', 'GET', undefined, signal);
}

export interface SyncStatusResult {
  id: string;
  lastPartitionDate: string | null;
  lastSyncAt: string | null;
  recordsSynced: number | null;
  status: string;
  latestRun: import('@/shared/contracts').SyncRunSummary | null;
}

export async function fetchSyncStatus(signal?: AbortSignal): Promise<SyncStatusResult | null> {
  return request<SyncStatusResult | null>('/rio1746/sync-status', 'GET', undefined, signal);
}
