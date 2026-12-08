import { create } from 'zustand';
import { OPEN_STATUS } from '@/features/city/callStatus';
import type { OfficialSituationDetail } from '@/shared/official-call-situation';

export type TerritoryFilters = {
  search: string;
  macroTheme: string;
  serviceType: string;
  status: string;
  statusDetail: OfficialSituationDetail | null;
  period: string;
};

export const initialTerritoryFilters: TerritoryFilters = {
  search: '',
  macroTheme: 'all',
  serviceType: 'all',
  status: OPEN_STATUS,
  statusDetail: null,
  period: 'all',
};

/** Filtros da exploração: só em memória, e zerados ao trocar de usuário ou município. */
export const useTerritoryFilterStore = create<
  TerritoryFilters & {
    setFilter: <K extends keyof TerritoryFilters>(key: K, value: TerritoryFilters[K]) => void;
    applyFilters: (filters: Omit<TerritoryFilters, 'search'>) => void;
    reset: () => void;
  }
>((set) => ({
  ...initialTerritoryFilters,
  setFilter: (key, value) => set({ [key]: value, ...(key === 'status' ? { statusDetail: null } : {}) }),
  applyFilters: (filters) => set(filters),
  reset: () => set({ ...initialTerritoryFilters }),
}));
