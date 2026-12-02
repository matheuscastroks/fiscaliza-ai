import { create } from 'zustand';
import { DEFAULT_MUNICIPALITY_ID } from '@/features/city/municipalityId';
import type { CapturedDeviceLocation, Neighborhood, RadiusMeters, TerritorySelection } from '@/features/location/types';

interface MapAreaState {
  userId: string | null;
  municipalityId: string;
  hydrated: boolean;
  selection: TerritorySelection;
  deviceLocation: CapturedDeviceLocation | null;
  setScope: (userId: string | null, municipalityId: string) => void;
  selectNeighborhood: (name: string, id?: string) => void;
  setRadius: (radiusMeters: RadiusMeters) => void;
  recordDeviceLocation: (point: CapturedDeviceLocation) => void;
  setCurrentLocation: (point: CapturedDeviceLocation, neighborhood: Neighborhood | null, radiusMeters?: RadiusMeters) => void;
}

export const useMapAreaStore = create<MapAreaState>((set, get) => ({
  userId: null,
  municipalityId: DEFAULT_MUNICIPALITY_ID,
  hydrated: false,
  selection: { kind: 'municipality' },
  deviceLocation: null,
  setScope: (userId, municipalityId) => {
    const current = get();
    if (current.hydrated && current.userId === userId && current.municipalityId === municipalityId) return;
    set({ userId, municipalityId, hydrated: true, selection: { kind: 'municipality' }, deviceLocation: null });
  },
  selectNeighborhood: (name, id) => set({ selection: name ? { kind: 'neighborhood', name, id } : { kind: 'municipality' } }),
  setRadius: (radiusMeters) => {
    const { selection } = get();
    if (selection.kind === 'radius') set({ selection: { ...selection, radiusMeters } });
  },
  recordDeviceLocation: (point) => set({ deviceLocation: point }),
  setCurrentLocation: (point, neighborhood, radius) => {
    const { selection } = get();
    const radiusMeters = radius ?? (selection.kind === 'radius' ? selection.radiusMeters : 1000);
    set({ deviceLocation: point, selection: { kind: 'radius', ...point, radiusMeters, neighborhood } });
  },
}));
