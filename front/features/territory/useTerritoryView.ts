
import { computeOverviewRegion } from '@/features/territory/selectors';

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
    setAreaOnly,
    setAppliedBounds,
    setHasMovedCamera,
    activeSelection,
    serviceType,
    macroTheme,
    period,
    search,
    status,
    selection,
    setServiceType,
    setMacroTheme,
    setPeriod,
    setSearch,
    setStatus,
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
    // Enquadra os pontos do bairro (ou da cidade, sem bairro) quando chegam pela primeira vez.
    if (areaOnly || focusId || activeSelection.kind === 'radius') return;
    if (layers.includes('official') && !q.spatialMap.data) return;
    const fitKey = neighborhood || '__city__';
    if (lastFittedNeighborhoodRef.current === fitKey) return;
    if (q.spatialMap.data?.locatedTotal || entries.some((entry) => Boolean(entryLocation(entry)))) {
      lastFittedNeighborhoodRef.current = fitKey;
      updateCameraRegion(municipalOverviewRegion);
    }
  }, [neighborhood, areaOnly, focusId, entries, municipalOverviewRegion, activeSelection.kind, updateCameraRegion, layers, q.spatialMap.data]);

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
      // "Buscar nesta área" só faz sentido depois que a pessoa mexe no mapa.
      if (newRegion.userGesture) setHasMovedCamera(true);
    },
    [q.setSpatialViewport, viewportRef, setHasMovedCamera],
  );

  const resetFilters = useCallback(() => {
    setSearch('');
    setMacroTheme('all');
    setServiceType('all');
    setPeriod('all');
    router.setParams({ startDate: undefined, endDate: undefined });
    setSelectedId(null);
    setSelectedCluster(null);
    setStatus('all');
  }, [setSearch, setMacroTheme, setServiceType, setPeriod, setStatus]);

  const locate = async (applyFilter = true) => {
    setHasMovedCamera(false);
    if (capturedLocation && Number.isFinite(capturedLocation.latitude)) {
      updateCameraRegion({
        latitude: capturedLocation.latitude,
        longitude: capturedLocation.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
        zoom: 15.5,
      });
    } else if (selection.kind === 'radius' && Number.isFinite(selection.latitude)) {
      updateCameraRegion({
        latitude: selection.latitude,
        longitude: selection.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
        zoom: 15.5,
      });
    }
    const location = await captureLocation(applyFilter);
    if (!location) return false;
    if (applyFilter) {
      router.setParams({ neighborhoodId: undefined, layer: undefined, lat: undefined, lng: undefined, focusId: undefined });
      setAreaOnly(false);
      setAppliedBounds(null);
      setSelectedId(null);
      setSelectedCluster(null);
    }
    updateCameraRegion({
      latitude: location.latitude,
      longitude: location.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
      zoom: 15.5,
    });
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
  }, [neighborhoodId, neighborhood, layers, search, status, macroTheme, serviceType, period]);

  const handleNeighborhoodChange = useCallback((value: string) => {
    setNeighborhood(value);
    router.setParams({ neighborhoodId: undefined, layer: undefined });
    setAreaOnly(false);
    setAppliedBounds(null);
    setSelectedId(null);
    setSelectedCluster(null);
    setHasMovedCamera(false);
  }, [setNeighborhood]);

  const summaryLabel =
    offline
      ? 'Sem conexão'
      : q.searchPending
      ? 'Atualizando resultados…'
      : officialCalls.isLoading
        ? 'Buscando chamados…'
        : officialCalls.error && listed.length === 0
          ? 'Não conseguimos carregar os chamados'
          : `${totalCalls.toLocaleString('pt-BR')} ${totalCalls === 1 ? 'chamado' : 'chamados'}`;

  const summarySubLabel =
    officialCalls.error && listed.length === 0
      ? 'Abra a lista para tentar novamente.'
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
    resetFilters,
    locate,
    refreshing,
    refreshAll,
    handleNeighborhoodChange,
    offline,
    summaryLabel,
    summarySubLabel: offline
      ? listed.length > 0 || Boolean(q.spatialMap.data?.visibleTotal)
        ? 'Mostrando dados carregados anteriormente.'
        : 'A busca recomeça quando a conexão voltar.'
      : q.searchPending
      ? 'Buscando pelo texto digitado'
      : layers.includes('official')
      ? q.spatialMap.isError ? officialCalls.error ? 'Abra a lista para tentar novamente.' : 'Os pontos não carregaram. Veja a lista.'
        : q.spatialMap.isFetching ? 'Atualizando os pontos do mapa…'
        : q.spatialMap.data
          ? totalCalls === 0 && q.spatialMap.data.visibleTotal === 0 && q.spatialMap.data.unlocatedTotal === 0
            ? 'Tente outro termo, área ou filtro.'
            : `${q.spatialMap.data.visibleTotal.toLocaleString('pt-BR')} no mapa · ${q.spatialMap.data.unlocatedTotal.toLocaleString('pt-BR')} sem ponto no mapa`
        : 'Carregando pontos do mapa…'
      : summarySubLabel,
  };
}
