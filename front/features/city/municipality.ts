import { useAuthStore } from '@/stores/authStore';
import { resolveMunicipalityId } from './municipalityId';
import type { CameraBounds } from '@/features/territory/useMapCamera';

export { DEFAULT_MUNICIPALITY_ID, resolveMunicipalityId } from './municipalityId';

export function useMunicipalityId(): string {
  return useAuthStore((s) => resolveMunicipalityId(s.user?.municipality?.id));
}

/** Caixa aproximada [lng, lat] de cada município atendido (código IBGE). */
const MUNICIPALITY_MAP_BOUNDS: Record<string, CameraBounds> = {
  // Rio de Janeiro: de Guaratiba e Sepetiba (oeste, sul) à Ilha do Governador e à Baía (norte, leste).
  '3304557': { northEast: [-43.1, -22.74], southWest: [-43.8, -23.08] },
};

/** Limite de afastamento dos mapas: o máximo mostra o município da sessão inteiro. */
export function useMunicipalityMapBounds(): CameraBounds | undefined {
  return MUNICIPALITY_MAP_BOUNDS[useMunicipalityId()];
}
