import { useQuery } from '@tanstack/react-query';
import {
  fetchNeighborhoods,
  fetchNeighborhoodBoundary,
  fetchPublicSources,
  fetchNeighborhoodOverview,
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
export function useNeighborhoodOverview(
  id: string | undefined,
  dates: { startDate: string; endDate: string },
) {
  const municipalityId = useMunicipalityId();
  return useQuery({
    queryKey: ['neighborhoodOverview', municipalityId, id, dates],
    queryFn: ({ signal }) =>
      fetchNeighborhoodOverview(id as string, dates, signal),
    enabled: Boolean(id),
    placeholderData: (previous, query) =>
      id && query?.queryKey[1] === municipalityId && query.queryKey[2] === id
        ? previous
        : undefined,
  });
}
