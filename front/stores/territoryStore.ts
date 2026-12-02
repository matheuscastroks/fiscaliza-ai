import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useMemo } from 'react';
import { useNeighborhoods } from '@/features/territory/usePublicData';
import {
  resolveNeighborhood,
  type TerritoryLayer,
} from '@/features/territory/selectors';
import { create } from 'zustand';
import { usePlacesStore } from './placesStore';
import { createScopeGeneration, createWriteQueue } from './scopedPersistence';
import { DEFAULT_MUNICIPALITY_ID } from '@/features/city/municipalityId';
const REGION_KEY = `fiscaliza-ai:region:${DEFAULT_MUNICIPALITY_ID}:v1`;
export function regionStorageKey(
  userId?: string | null,
  municipalityId = DEFAULT_MUNICIPALITY_ID,
): string {
  return userId
    ? `fiscaliza-ai:region:${userId}:${municipalityId}:v1`
    : REGION_KEY;
}
let initialization: Promise<void> | undefined;
const enqueueWrite = createWriteQueue();
const scope = createScopeGeneration();
export const useTerritoryStore = create<{
  userId: string | null;
  municipalityId: string;
  hydrated: boolean;
  persistenceError: string | null;
  preferredNeighborhood: string;
  initialize: () => Promise<void>;
  setScope: (
    userId: string | null,
    municipalityId?: string,
    defaultNeighborhood?: string,
  ) => Promise<void>;
  setPreferredNeighborhood: (name: string) => Promise<boolean>;
  layers: TerritoryLayer[];
  setLayers: (layers: TerritoryLayer[]) => void;
  filtersOpen: boolean;
  setFiltersOpen: (value: boolean) => void;
}>((set, get) => ({
  userId: null,
  municipalityId: DEFAULT_MUNICIPALITY_ID,
  hydrated: false,
  persistenceError: null,
  preferredNeighborhood: '',
  layers: ['official'],
  filtersOpen: false,
  initialize: () => {
    if (initialization) return initialization;
    const scopeUserId = get().userId;
    const scopeMunicipalityId = get().municipalityId;
    const key = regionStorageKey(scopeUserId, scopeMunicipalityId);
    initialization = (async () => {
      try {
        const raw = await AsyncStorage.getItem(key);
        if (!raw) return;
        const value = JSON.parse(raw);
        if (value.version !== 1 || typeof value.neighborhood !== 'string')
          throw Error('format');
        if (
          get().userId === scopeUserId &&
          get().municipalityId === scopeMunicipalityId
        ) {
          set({ preferredNeighborhood: value.neighborhood });
        }
      } catch {
        if (
          get().userId === scopeUserId &&
          get().municipalityId === scopeMunicipalityId
        ) {
          set({
            persistenceError: 'Não conseguimos ler sua região na sua conta.',
          });
        }
      } finally {
        if (
          get().userId === scopeUserId &&
          get().municipalityId === scopeMunicipalityId
        ) {
          set({ hydrated: true });
        }
      }
    })();
    return initialization;
  },
  setScope: (userId, municipalityId = DEFAULT_MUNICIPALITY_ID, defaultNeighborhood = '') => {
    const nextMunicipalityId = municipalityId || DEFAULT_MUNICIPALITY_ID;
    if (
      get().userId === userId &&
      get().municipalityId === nextMunicipalityId &&
      initialization
    ) {
      return initialization;
    }
    initialization = undefined;
    scope.next();
    set({
      userId,
      municipalityId: nextMunicipalityId,
      hydrated: false,
      persistenceError: null,
      preferredNeighborhood: defaultNeighborhood.trim(),
    });
    return get().initialize();
  },
  setPreferredNeighborhood: (name) => {
    let success = false;
    const requestedScope = scope.current();
    const { userId, municipalityId } = get();
    const key = regionStorageKey(userId, municipalityId);
    return enqueueWrite(async () => {
      if (!scope.isCurrent(requestedScope)) return;
      await get().initialize();
      if (!scope.isCurrent(requestedScope)) return;
      try {
        const neighborhood = name.trim();
        await AsyncStorage.setItem(
          key,
          JSON.stringify({ version: 1, neighborhood }),
        );
        if (!scope.isCurrent(requestedScope)) return;
        set({ preferredNeighborhood: neighborhood, persistenceError: null });
        const places = usePlacesStore.getState();
        if (places.userId === userId && places.municipalityId === municipalityId) await places.selectNeighborhood(neighborhood);
        success = true;
      } catch {
        if (!scope.isCurrent(requestedScope)) return;
        set({
          persistenceError:
            'Não conseguimos salvar sua região. Tente de novo.',
        });
      }
    }).then(() => success);
  },
  setLayers: (layers) => set({ layers }),
  setFiltersOpen: (filtersOpen) => set({ filtersOpen }),
}));
export function useTerritorySelection() {
  const selection = usePlacesStore((s) => s.selection);
  const neighborhood = selection.kind === 'neighborhood' ? selection.name : '';
  const setNeighborhood = useCallback((value: string) => { void usePlacesStore.getState().selectNeighborhood(value); }, []);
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
