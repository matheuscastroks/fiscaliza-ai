import { useCallback, useMemo } from 'react';
import { useNeighborhoods } from '@/features/territory/usePublicData';
import {
  resolveNeighborhood,
  type TerritoryLayer,
} from '@/features/territory/selectors';
import { create } from 'zustand';
import { useMapAreaStore } from './mapAreaStore';
export const useTerritoryStore = create<{
  layers: TerritoryLayer[];
  setLayers: (layers: TerritoryLayer[]) => void;
  searchOpen: boolean;
  setSearchOpen: (value: boolean) => void;
  filtersOpen: boolean;
  setFiltersOpen: (value: boolean) => void;
}>((set) => ({
  layers: ['official'],
  searchOpen: false,
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  filtersOpen: false,
  setLayers: (layers) => set({ layers }),
  setFiltersOpen: (filtersOpen) => set({ filtersOpen }),
}));

export function useTerritorySelection() {
  const selection = useMapAreaStore((s) => s.selection);
  const neighborhood = selection.kind === 'neighborhood' ? selection.name : '';
  const setNeighborhood = useCallback((value: string) => { void useMapAreaStore.getState().selectNeighborhood(value); }, []);
  const boundaries = useNeighborhoods();
  const neighborhoodId = useMemo(
    () => selection.kind === 'neighborhood' && selection.id ? selection.id : resolveNeighborhood(neighborhood, boundaries.data || [])?.id,
    [selection, neighborhood, boundaries.data],
  );
  return { neighborhood, neighborhoodId, setNeighborhood };
}
export function useTerritoryFiltersModal() {
  const filtersOpen = useTerritoryStore((s) => s.filtersOpen);
  const setFiltersOpen = useTerritoryStore((s) => s.setFiltersOpen);
  return { filtersOpen, setFiltersOpen };
}
