import type { MapViewport, OfficialMapCell } from '@/shared/official-map';
import type { OfficialCall } from '@/shared/contracts';
import type { TypedMapCell } from '@/features/territory/markerIcons';

export type SpatialClusterSelection = OfficialMapCell & {
  members?: readonly (MapViewport & { id?: string | null })[];
};

export function belongsToSpatialCluster(call: Pick<OfficialCall, 'latitude' | 'longitude'> & { id?: string }, selection: SpatialClusterSelection) {
  if (!selection.members) return true;
  const { latitude, longitude } = call;
  return latitude != null && longitude != null && selection.members.some(
    ({ id, south, north, west, east }) => id && call.id ? id === call.id :
      latitude >= south && latitude <= north && longitude >= west && longitude <= east,
  );
}
/**
 * Células com poucos chamados (o servidor manda `points`) viram um ponto por
 * chamado, com o tipo para o ícone. As demais seguem como grupo.
 */
export function expandSmallCells(cells: OfficialMapCell[]): TypedMapCell[] {
  return cells.flatMap((cell): TypedMapCell[] => {
    if (!cell.points?.length || cell.points.length !== cell.count) return [cell];
    const byCoordinate = new Map<string, typeof cell.points>();
    for (const point of cell.points) {
      const coordinate = `${point.longitude}:${point.latitude}`;
      const group = byCoordinate.get(coordinate);
      if (group) group.push(point);
      else byCoordinate.set(coordinate, [point]);
    }
    return Array.from(byCoordinate, ([coordinate, group]) => {
      const [point] = group;
      const shared = group.length > 1;
      return {
        key: shared ? `coordinate:${coordinate}` : `call:${point.id}`,
        id: shared ? null : point.id,
        count: group.length,
        latitude: point.latitude, longitude: point.longitude,
        north: point.latitude, south: point.latitude, east: point.longitude, west: point.longitude,
        serviceType: shared ? undefined : point.serviceType,
        serviceSubtype: shared ? undefined : point.serviceSubtype,
      };
    });
  });
}

/** `iconFor` devolve a imagem da categoria de uma célula unitária; sem ela, o ponto é simples. */
export function spatialFeatures(cells: OfficialMapCell[], iconFor?: (cell: OfficialMapCell) => string | undefined) {
  return { type: 'FeatureCollection' as const, features: cells.map(cell => {
    const icon = iconFor?.(cell);
    // `points` é lista; o Mapbox não precisa dela nas propriedades.
    const { points: _points, ...properties } = cell;
    return {
      type: 'Feature' as const, id: cell.key, properties: icon ? { ...properties, icon } : properties,
      geometry: { type: 'Point' as const, coordinates: [cell.longitude, cell.latitude] },
    };
  }) };
}

/** Native clusters aggregate call counts, rather than the number of server cells. */
export const spatialClusterProperties = {
  count: ['+', ['get', 'count']],
  north: ['max', ['get', 'north']], south: ['min', ['get', 'south']],
  east: ['max', ['get', 'east']], west: ['min', ['get', 'west']],
};

type SpatialFeature = {
  geometry?: { coordinates?: number[] };
  properties?: Partial<OfficialMapCell> & { cluster?: boolean; cluster_id?: number };
};

export function spatialSelection(feature: SpatialFeature | undefined): OfficialMapCell | null {
  const p = feature?.properties;
  if (!p || !p.count) return null;
  if (!p.cluster) return p as OfficialMapCell;
  const coordinates = feature?.geometry?.coordinates;
  if (!coordinates || coordinates.length < 2) return null;
  return {
    key: `cluster:${p.cluster_id}`, id: null, count: p.count,
    longitude: coordinates[0], latitude: coordinates[1],
    north: p.north!, south: p.south!, east: p.east!, west: p.west!,
  };
}
