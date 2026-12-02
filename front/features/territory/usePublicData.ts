import { useQuery } from '@tanstack/react-query';
import {
  fetchNeighborhoods,
  fetchNeighborhoodBoundary,
  fetchPublicSources,
} from '@/services/publicData';
import { useMunicipalityId } from '@/features/city/municipality';
export function useNeighborhoods() {
  const municipalityId = useMunicipalityId();
  return useQuery({
    queryKey: ['neighborhoods', municipalityId],
    queryFn: ({ signal }) => fetchNeighborhoods(signal),
    staleTime: 300000,
  });
}
export function useNeighborhoodBoundary(id?: string) {
  const municipalityId = useMunicipalityId();
  return useQuery({
    queryKey: ['neighborhoodBoundary', municipalityId, id],
    queryFn: ({ signal }) => fetchNeighborhoodBoundary(id as string, signal),
    enabled: Boolean(id),
    staleTime: 300000,
  });
}
export function usePublicSources(enabled = true) {
  const municipalityId = useMunicipalityId();
  return useQuery({
    queryKey: ['publicSources', municipalityId],
    queryFn: ({ signal }) => fetchPublicSources(signal),
    enabled,
    staleTime: 60000,
  });
}
