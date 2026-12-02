import type { OfficialCallsQueryParams } from '../../../shared/contracts';
import type { TerritorySelection } from './types';

export function toOfficialCallsParams(selection: TerritorySelection): OfficialCallsQueryParams {
  if (selection.kind === 'radius') return { centerLatitude: selection.latitude, centerLongitude: selection.longitude, radiusMeters: selection.radiusMeters };
  if (selection.kind === 'neighborhood') return selection.id ? { neighborhoodId: selection.id } : { bairro: selection.name };
  return {};
}
export function distanceMeters(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const rad = (n: number) => n * Math.PI / 180;
  const h = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.max(0, Math.min(1, h))));
}
