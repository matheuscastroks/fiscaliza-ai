import type { MapViewport, OfficialMapCell } from '@/shared/official-map';
import type { OfficialCall } from '@/shared/contracts';
import type { TypedMapCell } from '@/features/territory/markerIcons';

type SpatialClusterMember = MapViewport & { id?: string | null };
export type SpatialClusterSelection = OfficialMapCell & { members?: readonly SpatialClusterMember[] };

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
    return cell.points.map((point) => ({
      key: `call:${point.id}`,
      id: point.id,
      count: 1,
      latitude: point.latitude, longitude: point.longitude,
      north: point.latitude, south: point.latitude, east: point.longitude, west: point.longitude,
      serviceType: point.serviceType,
      serviceSubtype: point.serviceSubtype,
    }));
  });
}

type SpatialCell = TypedMapCell & { members?: SpatialClusterMember[] };
type Footprint = { left: number; right: number; top: number; bottom: number; radius?: number };
type ProjectedCell = { cell: SpatialCell; x: number; y: number; bucket: string; footprint: Footprint };

const POINT_RADIUS = 8;
const SMALL_GROUP_RADIUS = 14;
const MEDIUM_GROUP_RADIUS = 21;
const LARGE_GROUP_RADIUS = 24;
export const spatialCircleRadius = [
  'step', ['get', 'count'], POINT_RADIUS, 2, SMALL_GROUP_RADIUS, 6, MEDIUM_GROUP_RADIUS, 20, LARGE_GROUP_RADIUS,
] as const;
const BUCKET_SIZE = 64;
const PIN_FOOTPRINT = { left: 19, right: 19, top: 35, bottom: 4 };

function circleFootprint(radius: number, margin: number): Footprint {
  const edge = radius + margin;
  return { left: edge, right: edge, top: edge, bottom: edge, radius: edge };
}

const POINT_FOOTPRINT = circleFootprint(POINT_RADIUS, 2);
// Círculos de grupo não têm contorno. Reserve até quatro pontos livres de cada lado.
const SMALL_GROUP_FOOTPRINT = circleFootprint(SMALL_GROUP_RADIUS, 4);
const MEDIUM_GROUP_FOOTPRINT = circleFootprint(MEDIUM_GROUP_RADIUS, 4);
const LARGE_GROUP_FOOTPRINT = circleFootprint(LARGE_GROUP_RADIUS, 4);

/** Finer than a whole Mapbox zoom level while keeping group positions fixed during pans. */
export function spatialZoomLevel(zoom: number) {
  return Math.floor(zoom * 4) / 4;
}

function markerFootprint(cell: SpatialCell, iconFor: (cell: TypedMapCell) => string | undefined): Footprint {
  // Normal pin image is 38×39, anchored at the bottom with a 4-point shadow offset.
  if (cell.count >= 20) return LARGE_GROUP_FOOTPRINT;
  if (cell.count >= 6) return MEDIUM_GROUP_FOOTPRINT;
  if (cell.count >= 2) return SMALL_GROUP_FOOTPRINT;
  return iconFor(cell) ? PIN_FOOTPRINT : POINT_FOOTPRINT;
}

function projectPoint(longitude: number, latitude: number, worldSize: number) {
  const clampedLatitude = Math.max(-85.051129, Math.min(85.051129, latitude));
  return {
    x: longitude / 360 * worldSize,
    y: -Math.log(Math.tan(Math.PI / 4 + clampedLatitude * Math.PI / 360)) * worldSize / (2 * Math.PI),
  };
}

function overlap(a: ProjectedCell, b: ProjectedCell) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (a.footprint.radius != null && b.footprint.radius != null) {
    return dx ** 2 + dy ** 2 < (a.footprint.radius + b.footprint.radius) ** 2;
  }
  return dx < a.footprint.right + b.footprint.left && -dx < a.footprint.left + b.footprint.right &&
    dy < a.footprint.bottom + b.footprint.top && -dy < a.footprint.top + b.footprint.bottom;
}

function mergeCells(anchor: SpatialCell, other: SpatialCell): SpatialCell {
  // The backing array is owned by this grouping run. Keep the leaves for selection
  // without cloning a growing cluster on each merge.
  const members = anchor.members ?? [anchor];
  if (other.members) members.push(...other.members);
  else members.push(other);
  return {
    key: anchor.members ? anchor.key : `group:${anchor.key}`,
    id: null, count: anchor.count + other.count,
    longitude: anchor.longitude, latitude: anchor.latitude,
    north: Math.max(anchor.north, other.north), south: Math.min(anchor.south, other.south),
    east: Math.max(anchor.east, other.east), west: Math.min(anchor.west, other.west),
    members,
  };
}

function compareCells(a: SpatialCell, b: SpatialCell) {
  return b.count - a.count || (a.key < b.key ? -1 : Number(a.key > b.key));
}

function groupCoincidentCells(cells: readonly SpatialCell[]): SpatialCell[] {
  const byPoint = new Map<string, SpatialCell>();
  const groups: SpatialCell[] = [];
  for (const cell of cells) {
    if (cell.north !== cell.south || cell.east !== cell.west) {
      groups.push(cell);
      continue;
    }
    const key = `${cell.latitude}:${cell.longitude}`;
    const same = byPoint.get(key);
    byPoint.set(key, same ? mergeCells(same, cell) : cell);
  }
  return [...groups, ...byPoint.values()];
}

/**
 * Groups only overlapping markers, including server cells that already represent multiple calls.
 * Groups of up to `ungroupedMax` calls go back to one pin per call (see splitSmallGroup).
 */
export function clusterSpatialCells(cells: TypedMapCell[], zoom: number, iconFor: (cell: TypedMapCell) => string | undefined, ungroupedMax = 0): SpatialCell[] {
  if (cells.length < 2) return cells;
  const worldSize = 512 * 2 ** zoom;
  const buckets = new Map<string, Set<ProjectedCell>>();
  const visible = new Set<ProjectedCell>();
  const sorted = cells.slice().sort(compareCells);
  const grouped = groupCoincidentCells(sorted);
  const ordered = grouped.length === sorted.length ? sorted : grouped.sort(compareCells);
  const overlapping = (marker: ProjectedCell) => {
    const col = Math.floor(marker.x / BUCKET_SIZE);
    const row = Math.floor(marker.y / BUCKET_SIZE);
    for (let x = col - 1; x <= col + 1; x++) {
      for (let y = row - 1; y <= row + 1; y++) {
        const near = buckets.get(`${x}:${y}`);
        if (!near) continue;
        for (const candidate of near) {
          if (marker !== candidate && overlap(candidate, marker)) return candidate;
        }
      }
    }
  };

  for (const cell of ordered) {
    const { x, y } = projectPoint(cell.longitude, cell.latitude, worldSize);
    const bucket = `${Math.floor(x / BUCKET_SIZE)}:${Math.floor(y / BUCKET_SIZE)}`;
    const marker = { cell, x, y, bucket, footprint: markerFootprint(cell, iconFor) };
    const anchor = overlapping(marker);
    if (anchor) {
      anchor.cell = mergeCells(anchor.cell, cell);
      const footprint = markerFootprint(anchor.cell, iconFor);
      if (footprint === anchor.footprint) continue;
      // The circle can grow as it gains members. Recheck its neighbors before drawing it.
      anchor.footprint = footprint;
      for (let neighbor = overlapping(anchor); neighbor; neighbor = overlapping(anchor)) {
        anchor.cell = mergeCells(anchor.cell, neighbor.cell);
        anchor.footprint = markerFootprint(anchor.cell, iconFor);
        buckets.get(neighbor.bucket)?.delete(neighbor);
        visible.delete(neighbor);
      }
      continue;
    }
    const stored = buckets.get(bucket);
    if (stored) stored.add(marker);
    else buckets.set(bucket, new Set([marker]));
    visible.add(marker);
  }
  return Array.from(visible, ({ cell }) => cell).flatMap((cell) => splitSmallGroup(cell, ungroupedMax));
}

/**
 * Grupos com até `ungroupedMax` chamados não viram círculo: cada chamado
 * volta a ser um pino, mesmo encostado em outro. Só chamados no mesmo ponto
 * exato continuam juntos, porque pinos empilhados não poderiam ser tocados.
 */
function splitSmallGroup(cell: SpatialCell, ungroupedMax: number): SpatialCell[] {
  if (!cell.members || cell.count > ungroupedMax) return [cell];
  return groupCoincidentCells(cell.members as SpatialCell[]);
}

/** Os identificadores de células da API são relativos à janela da consulta. */
export function spatialSelectionKey(cell: OfficialMapCell) {
  return `${cell.key}/${cell.count}/${cell.longitude}/${cell.latitude}`;
}

type SpatialPressFeature = {
  id?: string | number | null;
  geometry?: { type: string; coordinates?: number[] } | null;
  properties?: { key?: unknown } | null;
};

export type SpatialPressEvent = {
  features?: readonly (SpatialPressFeature | null | undefined)[];
  coordinates?: { longitude: number; latitude: number };
};

export function spatialSelectionAtPress(
  event: SpatialPressEvent, currentCells: ReadonlyMap<string, SpatialCell>, zoom: number,
  iconFor: (cell: TypedMapCell) => string | undefined = () => undefined,
): SpatialCell | null {
  const featurePoints: { longitude: number; latitude: number }[] = [];
  for (const feature of event.features ?? []) {
    if (!feature) continue;
    const propertyKey = feature.properties?.key;
    const fromProperty = typeof propertyKey === 'string' ? currentCells.get(propertyKey) : undefined;
    const fromId = typeof feature.id === 'string' ? currentCells.get(feature.id) : undefined;
    if (fromProperty || fromId) return (fromProperty ?? fromId)!;

    const geometry = feature.geometry;
    if (geometry?.type === 'Point' && geometry.coordinates?.length === 2) {
      const [longitude, latitude] = geometry.coordinates;
      featurePoints.push({ longitude, latitude });
    }
  }

  // O SDK pode entregar o toque de uma camada cujo GeoJSON acabou de mudar.
  // Procure primeiro a posição tocada, depois a âncora da feição retornada.
  const positions = event.coordinates ? [event.coordinates, ...featurePoints] : featurePoints;
  const worldSize = 512 * 2 ** zoom;
  for (const position of positions) {
    if (!Number.isFinite(position.longitude) || !Number.isFinite(position.latitude)) continue;
    const point = projectPoint(position.longitude, position.latitude, worldSize);
    let nearest: SpatialCell | null = null;
    let nearestDistance = Infinity;
    for (const cell of currentCells.values()) {
      const { x, y } = projectPoint(cell.longitude, cell.latitude, worldSize);
      const dx = point.x - x;
      const dy = point.y - y;
      const distance = dx ** 2 + dy ** 2;
      const footprint = markerFootprint(cell, iconFor);
      const found = position === event.coordinates
        ? footprint.radius != null ? distance <= footprint.radius ** 2 :
          dx >= -footprint.left && dx <= footprint.right && dy >= -footprint.top && dy <= footprint.bottom
        : distance <= 6 ** 2;
      if (found && distance < nearestDistance) {
        nearest = cell;
        nearestDistance = distance;
      }
    }
    if (nearest) return nearest;
  }
  return null;
}

/** `iconFor` devolve a imagem da categoria de uma célula unitária; sem ela, o ponto é simples. */
export function spatialFeatures(cells: SpatialCell[], iconFor?: (cell: TypedMapCell) => string | undefined) {
  return { type: 'FeatureCollection' as const, features: cells.map(cell => {
    const icon = iconFor?.(cell);
    // Os dados de seleção ficam no JS. O mapa recebe só o necessário para desenhar e reconhecer o toque.
    const { id, count, longitude, latitude } = cell;
    const key = spatialSelectionKey(cell);
    const properties = { key, id, count };
    return {
      type: 'Feature' as const, id: key, properties: icon ? { ...properties, icon } : properties,
      geometry: { type: 'Point' as const, coordinates: [longitude, latitude] },
    };
  }) };
}
