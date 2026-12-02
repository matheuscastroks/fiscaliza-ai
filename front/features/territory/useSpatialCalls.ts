import { useCallback, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { OfficialCallsQueryParams } from '@/shared/contracts';
import type { MapViewport } from '@/shared/official-map';
import type { MapboxRegion, MapRegionChange } from '@/components/ui/MapboxMapView';
import { fetchOfficialMap } from '@/services/officialCalls';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { sameMapViewport } from './mapAreaSearch';

export function useSpatialCalls(params: OfficialCallsQueryParams, enabled: boolean, scope: string, initial: MapboxRegion) {
  const [visibleViewport, setVisibleViewport] = useState<MapViewport | null>(null);
  const [initialViewport] = useState<MapViewport>({
    north: initial.latitude + (initial.latitudeDelta ?? 0.4) / 2,
    south: initial.latitude - (initial.latitudeDelta ?? 0.4) / 2,
    east: initial.longitude + (initial.longitudeDelta ?? 0.55) / 2,
    west: initial.longitude - (initial.longitudeDelta ?? 0.55) / 2,
  });
  const viewport = visibleViewport ?? initialViewport;
  const settled = useDebouncedValue(viewport, 450);
  const viewportPending = viewport !== settled;
  const setSpatialViewport = useCallback((region: MapRegionChange) => {
    const bounds = region.visibleBounds;
    if (!bounds || ![bounds.north, bounds.south, bounds.east, bounds.west].every(Number.isFinite) ||
      bounds.north <= bounds.south || bounds.east <= bounds.west) return;
    setVisibleViewport(previous => sameMapViewport(previous, bounds) ? previous : bounds);
  }, []);
  const filterKey = JSON.stringify(params);
  const query = useQuery({
    queryKey: ['officialCallMap', scope, filterKey, settled],
    queryFn: ({ signal }) => fetchOfficialMap({ ...params, viewNorth: settled.north, viewSouth: settled.south, viewEast: settled.east, viewWest: settled.west }, signal),
    placeholderData: (previous, previousQuery) => (
      previousQuery?.queryKey[1] === scope && previousQuery.queryKey[2] === filterKey ? previous : undefined
    ),
    // Se o filtro mudar durante o gesto, aguarde o novo recorte para não buscar duas caixas.
    enabled: enabled && !viewportPending,
    staleTime: 30_000,
  });
  return {
    spatialMap: query,
    visibleViewport,
    viewportPending,
    spatialPending: viewportPending || query.isPlaceholderData || query.isPending || query.isFetching,
    setSpatialViewport,
  };
}
