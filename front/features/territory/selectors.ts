import type { SourceCoverage } from '../../../shared/public-data.ts';
/** O Explorar mostra só chamados 1746 de zeladoria. */
export type TerritoryLayer = 'official';
export function chooseTerritorialEntries<C>(calls: C[], layers: TerritoryLayer[]) {
  return layers.includes('official')
    ? calls.map((item) => ({ type: 'official' as const, item }))
    : [];
}
export function resolveNeighborhood<T extends { id: string; name: string }>(
  name: string,
  options: T[],
): T | null {
  if (!name.trim()) return null;
  const normalize = (text: string) =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
  const normalizedName = normalize(name);
  const matches = options.filter(
    (item) => normalize(item.name) === normalizedName,
  );
  return matches.length === 1 ? matches[0] : null;
}
export function scriptJson(value: unknown) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export const TERRITORY_STATUS_OPTIONS = [
  { value: 'all', label: 'Todas situações' },
  { value: 'Não Encerrado', label: 'Em atendimento' },
  { value: 'Encerrado', label: 'Encerrados' },
];

/** Contados a partir de hoje pela API (periodDays). */
export const TERRITORY_PERIOD_OPTIONS = [
  { value: '7', label: 'Últimos 7 dias' },
  { value: '30', label: 'Últimos 30 dias' },
  { value: 'all', label: 'Qualquer data' },
];

export function computeRegionBounds(r: {
  latitude: number;
  longitude: number;
  latitudeDelta?: number;
  longitudeDelta?: number;
}) {
  const latSpan = Math.max(0.008, r.latitudeDelta || 0.08);
  const lngSpan = Math.max(0.008, r.longitudeDelta || 0.08);
  return {
    north: r.latitude + latSpan / 2,
    south: r.latitude - latSpan / 2,
    east: r.longitude + lngSpan / 2,
    west: r.longitude - lngSpan / 2,
  };
}

export function computeOverviewRegion<T extends { latitude: number; longitude: number }>(
  points: T[],
  fallback: {
    latitude: number;
    longitude: number;
    latitudeDelta: number;
    longitudeDelta: number;
    zoom?: number;
  },
): {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
  zoom?: number;
  bounds?: { northEast: [number, number]; southWest: [number, number] };
} {
  if (points.length === 0) return fallback;
  let minLat = points[0].latitude;
  let maxLat = points[0].latitude;
  let minLng = points[0].longitude;
  let maxLng = points[0].longitude;

  for (const p of points) {
    if (p.latitude < minLat) minLat = p.latitude;
    if (p.latitude > maxLat) maxLat = p.latitude;
    if (p.longitude < minLng) minLng = p.longitude;
    if (p.longitude > maxLng) maxLng = p.longitude;
  }

  const latDelta = Math.max(0.04, (maxLat - minLat) * 1.35);
  const lngDelta = Math.max(0.04, (maxLng - minLng) * 1.35);
  const delta = Math.max(latDelta, lngDelta, 0.001);
  const zoom = Math.max(11, Math.min(15, Math.round(Math.log2(360 / delta))));

  // Pontos colados (um só chamado) ganham uma caixa mínima para a câmera não aproximar demais.
  const padLat = Math.max(0, (0.004 - (maxLat - minLat)) / 2);
  const padLng = Math.max(0, (0.004 - (maxLng - minLng)) / 2);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: latDelta,
    longitudeDelta: lngDelta,
    zoom,
    bounds: {
      northEast: [maxLng + padLng, maxLat + padLat] as [number, number],
      southWest: [minLng - padLng, minLat - padLat] as [number, number],
    },
  };
}


/** Cantos da caixa de um polígono de bairro, para enquadrar a câmera no limite oficial. */
export function geometryCorners(geometry: { type: string; coordinates: unknown } | null | undefined) {
  if (!geometry || geometry.type === 'Point') return [];
  let north = -Infinity, south = Infinity, east = -Infinity, west = Infinity;
  const visit = (value: unknown): void => {
    if (!Array.isArray(value)) return;
    if (typeof value[0] === 'number' && typeof value[1] === 'number') {
      const [lng, lat] = value as [number, number];
      if (lat > north) north = lat;
      if (lat < south) south = lat;
      if (lng > east) east = lng;
      if (lng < west) west = lng;
      return;
    }
    for (const item of value) visit(item);
  };
  visit(geometry.coordinates);
  if (!Number.isFinite(north)) return [];
  return [{ latitude: north, longitude: east }, { latitude: south, longitude: west }];
}
