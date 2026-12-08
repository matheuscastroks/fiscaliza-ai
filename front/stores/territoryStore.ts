import { useCallback, useMemo } from 'react';
import { useNeighborhoods } from '@/features/territory/usePublicData';
import { resolveNeighborhood } from '@/features/territory/selectors';
import { create } from 'zustand';
import { useMapAreaStore } from './mapAreaStore';
export type TerritoryFilterPanel = 'filters' | 'area' | 'category';

export const useTerritoryStore = create<{
  searchOpen: boolean;
  setSearchOpen: (value: boolean) => void;
  filterPanel: TerritoryFilterPanel | null;
  setFiltersOpen: (value: boolean, panel?: TerritoryFilterPanel) => void;
}>((set) => ({
  searchOpen: false,
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  filterPanel: null,
  setFiltersOpen: (open, panel = 'filters') => set({ filterPanel: open ? panel : null }),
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
  const filterPanel = useTerritoryStore((s) => s.filterPanel);
  const setFiltersOpen = useTerritoryStore((s) => s.setFiltersOpen);
  return { filterPanel, filtersOpen: filterPanel !== null, setFiltersOpen };
}
