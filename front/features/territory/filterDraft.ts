import type { CapturedDeviceLocation, Neighborhood, RadiusMeters } from '@/features/location/types';
import type { TerritoryFilters } from '@/stores/territoryFilterStore';
import { CLOSED_STATUS, OPEN_STATUS } from '@/features/city/callStatus';

export type FilterArea =
  | { kind: 'municipality' }
  | { kind: 'neighborhood'; name: string }
  | { kind: 'viewport' }
  | { kind: 'radius'; radiusMeters: RadiusMeters };

export type FilterDraft = Omit<TerritoryFilters, 'search'> & { area: FilterArea };
export type FilterLocation = CapturedDeviceLocation & { neighborhood: Neighborhood | null };
export const clearedFilters: FilterDraft = {
  area: { kind: 'municipality' },
  status: 'all',
  statusDetail: null,
  macroTheme: 'all',
  serviceType: 'all',
  period: 'all',
};

export const FILTER_STATUS_OPTIONS = [
  { value: 'all', label: 'Todos' },
  { value: OPEN_STATUS, label: 'Em aberto' },
  { value: CLOSED_STATUS, label: 'Encerrados' },
];

export function filterAreaLabel(area: FilterArea) {
  switch (area.kind) {
    case 'neighborhood':
      return area.name;
    case 'viewport':
      return 'Área visível no mapa';
    case 'radius':
      return `Perto de mim · ${area.radiusMeters < 1000 ? '500 m' : `${area.radiusMeters / 1000} km`}`;
    default:
      return 'Rio de Janeiro inteiro';
  }
}
