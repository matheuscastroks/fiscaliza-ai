
import { computeOverviewRegion, geometryCorners } from '@/features/territory/selectors';

import { useTerritoryEntries } from './useTerritoryEntries';

import { useMemo, useState, useEffect, useRef, useCallback, useSyncExternalStore } from 'react';
import { onlineManager } from '@tanstack/react-query';

import * as Haptics from 'expo-haptics';

import { router } from 'expo-router';


import { type MapRegionChange } from '@/components/ui/MapboxMapView';

import { entryLocation, type Entry } from '@/components/territory/TerritoryPreviewCard';


import { INITIAL_REGION, type useTerritoryQueries } from './useTerritoryQueries';

type TerritoryQueries = ReturnType<typeof useTerritoryQueries>;
const getOnlineStatus = () => onlineManager.isOnline();

/** Entradas derivadas, seleção, câmera e callbacks de interação do mapa/lista. */
export function useTerritoryView(q: TerritoryQueries) {
  const offline = !useSyncExternalStore(onlineManager.subscribe, getOnlineStatus, getOnlineStatus);
  const {
    mapAvailable,
    listOffsetRef,
    listRef,
    focusId,
    lat,
    lng,
    neighborhood,
    setNeighborhood,
    neighborhoodId,
    layers,
    setLayers,
    boundary,
    viewportRef,
    updateCameraRegion,
    areaOnly,
    appliedBounds,
    setAppliedBounds,
    setHasMovedCamera,
    activeSelection,
    serviceType,
    macroTheme,
    period,
    search,
    status,
    selection,
    officialSource,
    officialCalls,
    selectedId,
    setSelectedId,
    setSelectedCluster,
    captureLocation,
    capturedLocation,
  } = q;
  const { entries, unlocated, listed, selectedEntry, selectedClusterEntries,
    totalCalls, hasMoreCalls, dataReady, allMapMarkers } = useTerritoryEntries(q);

  const municipalOverviewRegion = useMemo(() => {
    const extent = q.spatialMap.data?.bounds;
    if (layers.includes('official') && extent) return computeOverviewRegion([
      { latitude: extent.north, longitude: extent.east },
      { latitude: extent.south, longitude: extent.west },
    ], INITIAL_REGION);
    const points = entries
      .map((entry) => entryLocation(entry))
      .filter((pt): pt is { latitude: number; longitude: number } => Boolean(pt));
    const calculated = computeOverviewRegion(points, INITIAL_REGION);
    return { ...calculated, zoom: calculated.zoom ?? 12 };
  }, [entries, layers, q.spatialMap.data?.bounds]);

  const lastFittedNeighborhoodRef = useRef<string | null>(null);
  useEffect(() => {
    if (!neighborhood) {
      lastFittedNeighborhoodRef.current = null;
      return;
    }
    if (areaOnly || focusId || activeSelection.kind === 'radius' || q.hasMovedCamera) return;
    if (lastFittedNeighborhoodRef.current === neighborhood) return;
    // O limite oficial do bairro vale mais que a extensão dos chamados, que
    // pode incluir pontos publicados fora do lugar.
    const corners = boundary.data?.id === neighborhoodId ? geometryCorners(boundary.data?.geometry) : [];
    if (corners.length) {
      lastFittedNeighborhoodRef.current = neighborhood;
      updateCameraRegion(computeOverviewRegion(corners, INITIAL_REGION));
      return;
    }
    if (neighborhoodId && boundary.isLoading) return;
    if (layers.includes('official') && !q.spatialMap.data) return;
    if (q.spatialMap.data?.locatedTotal || entries.some((entry) => Boolean(entryLocation(entry)))) {
      lastFittedNeighborhoodRef.current = neighborhood;
      updateCameraRegion(municipalOverviewRegion);
    }
  }, [neighborhood, neighborhoodId, boundary.data, boundary.isLoading, areaOnly, focusId, entries, municipalOverviewRegion, activeSelection.kind, updateCameraRegion, layers, q.spatialMap.data, q.hasMovedCamera]);

  const openEntry = useCallback((entry: Entry) => {
    router.push({
      pathname: '/calls/[id]',
      params: { id: entry.item.id },
    });
  }, []);

  const handleLocateEntry = useCallback(
    (entry: Entry) => {
      if (!mapAvailable) return;
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const point = entryLocation(entry);
      setSelectedId(entry.item.id);
      setSelectedCluster(null);
      if (point) {
        updateCameraRegion((prev) => ({
          ...prev,
          latitude: point.latitude,
          longitude: point.longitude,
          zoom: 16.5,
        }));
      }
    },
    [mapAvailable, updateCameraRegion],
  );

  const handleMarkerClick = useCallback((id: string) => {
    setSelectedId(id);
    setSelectedCluster(null);
  }, []);

  const handleClusterClick = useCallback(
    (event: { ids: string[]; count: number; latitude: number; longitude: number }) => {
      setSelectedCluster(event);
      setSelectedId(null);
    },
    [],
  );

  const handleMapClick = useCallback(() => {
    setSelectedId(null);
    setSelectedCluster(null);
    if (focusId) router.setParams({ focusId: undefined });
  }, [focusId]);

  const handleRegionChange = useCallback(
    (newRegion: MapRegionChange) => {
      q.setSpatialViewport(newRegion);
      viewportRef.current = {
        ...viewportRef.current,
        latitude: newRegion.latitude,
        longitude: newRegion.longitude,
        latitudeDelta: newRegion.latitudeDelta,
        longitudeDelta: newRegion.longitudeDelta,
        zoom: newRegion.zoom ?? viewportRef.current.zoom,
      };
      if (newRegion.userGesture) setHasMovedCamera(true);
    },
    [q.setSpatialViewport, viewportRef, setHasMovedCamera],
  );

  const locate = async () => {
    if (capturedLocation && Number.isFinite(capturedLocation.latitude)) {
      updateCameraRegion({
        latitude: capturedLocation.latitude,
        longitude: capturedLocation.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
        zoom: 15.5,
      });
      setHasMovedCamera(true);
    } else if (selection.kind === 'radius' && Number.isFinite(selection.latitude)) {
      updateCameraRegion({
        latitude: selection.latitude,
        longitude: selection.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
        zoom: 15.5,
      });
      setHasMovedCamera(true);
    }
    const location = await captureLocation(false);
    if (!location) return false;
    updateCameraRegion({
      latitude: location.latitude,
      longitude: location.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
      zoom: 15.5,
    });
    setHasMovedCamera(true);
    return true;
  };

  const [refreshing, setRefreshing] = useState(false);
  const refreshAll = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        ...(layers.includes('official') ? [officialCalls.refetch()] : []),
        ...(neighborhoodId ? [boundary.refetch()] : []),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedId(null);
    setSelectedCluster(null);
    listOffsetRef.current = 0;
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [neighborhoodId, neighborhood, layers, search, status, macroTheme, serviceType, period, appliedBounds]);

  const handleNeighborhoodChange = useCallback((value: string) => {
    setNeighborhood(value);
    router.setParams({ neighborhoodId: undefined, layer: undefined });
    setAppliedBounds(null);
    setSelectedId(null);
    setSelectedCluster(null);
    setHasMovedCamera(false);
  }, [setNeighborhood]);

  const summaryLabel =
    offline
      ? 'Sem internet'
      : q.searchPending
      ? 'Atualizando resultados…'
      : officialCalls.isLoading
        ? 'Buscando chamados…'
        : officialCalls.error && listed.length === 0
          ? 'Não conseguimos carregar os chamados'
          : `${totalCalls.toLocaleString('pt-BR')} ${totalCalls === 1 ? 'chamado' : 'chamados'}`;

  const summarySubLabel =
    officialCalls.error && listed.length === 0
      ? 'Abra a lista para tentar de novo.'
      : unlocated.length > 0
      ? `+${unlocated.length} sem ponto no mapa`
      : '';

  return {
    unlocated,
    listed,
    selectedEntry,
    selectedClusterEntries,
    municipalOverviewRegion,
    totalCalls,
    hasMoreCalls,
    dataReady,
    openEntry,
    handleLocateEntry,
    allMapMarkers,
    handleMarkerClick,
    handleClusterClick,
    handleMapClick,
    handleRegionChange,
    locate,
    refreshing,
    refreshAll,
    handleNeighborhoodChange,
    offline,
    summaryLabel,
    summarySubLabel: offline
      ? listed.length > 0 || Boolean(q.spatialMap.data?.visibleTotal)
        ? 'Mostrando os últimos chamados carregados.'
        : 'Vamos buscar de novo quando a internet voltar.'
      : q.searchPending
      ? 'Buscando chamados…'
      : layers.includes('official')
      ? q.spatialPending ? 'Atualizando o mapa…'
        : q.spatialMap.isError ? 'Não conseguimos carregar o mapa.'
        : q.spatialMap.data
          ? totalCalls === 0 && q.spatialMap.data.visibleTotal === 0 && q.spatialMap.data.unlocatedTotal === 0
            ? 'Busque outra palavra, mude de área ou limpe os filtros.'
            : `${q.spatialMap.data.visibleTotal.toLocaleString('pt-BR')} no mapa · ${q.spatialMap.data.unlocatedTotal.toLocaleString('pt-BR')} sem ponto no mapa`
        : 'Carregando pontos do mapa…'
      : summarySubLabel,
  };
}
