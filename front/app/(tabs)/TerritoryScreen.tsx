import BottomSheet from '@gorhom/bottom-sheet';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CameraPadding } from '@/features/territory/useMapCamera';
import { useTabBarInset } from '@/hooks/useTabBarInset';
import { mapPerformanceEnabled, mapPerformanceVariant } from '@/features/territory/mapPerformance';

import { TerritoryFilterModal } from '@/components/territory/TerritoryFilterModal';
import { AppliedTerritoryFilters } from '@/components/territory/AppliedTerritoryFilters';
import { MapAreaSearchControl } from '@/components/territory/MapAreaSearchControl';
import { mapAreaFeedback } from '@/features/territory/mapAreaSearch';
import { clearedFilters, type FilterArea, type FilterDraft, type FilterLocation } from '@/features/territory/filterDraft';
import { useMapAreaStore } from '@/stores/mapAreaStore';
import { useTerritoryFilterStore } from '@/stores/territoryFilterStore';
import { useTerritoryStore } from '@/stores/territoryStore';

import { TerritoryListView } from '@/components/territory/TerritoryListView';

import { TERRITORY_PERIOD_OPTIONS } from '@/features/territory/selectors';

import { useThemedStyles } from '@/theme/useTheme';

import type { ThemeColors } from '@/theme/colors';
import type { ElevationTokens } from '@/theme/elevation';

import { Ionicons } from '@expo/vector-icons';

import { layout } from '@/theme/layout';

import { Pressable, StyleSheet, View, ActivityIndicator, BackHandler, Keyboard } from 'react-native';
import { useKeyboardState, useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import * as Haptics from 'expo-haptics';

import { router, useLocalSearchParams, useNavigation } from 'expo-router';

import { AppText } from '@/components/ui/AppText';

import { AppToast } from '@/components/ui/AppToast';

import { spacing } from '@/theme/spacing';

import { MapboxMapView } from '@/components/ui/MapboxMapView';

import { TerritoryClusterList } from '@/components/territory/TerritoryClusterList';
import { TerritoryClusterCarousel } from '@/components/territory/TerritoryClusterCarousel';
import { CLUSTER_CAROUSEL_MAX, clusterAction, clusterZoomTarget } from '@/features/territory/clusterAction';
import type { Entry } from '@/components/territory/TerritoryPreviewCard';
import { belongsToSpatialCluster } from '@/features/territory/spatialFeatures';



import { useTerritoryController } from '@/features/territory/useTerritoryController';
import { useMunicipalityMapBounds } from '@/features/city/municipality';



export default function TerritoryScreen() {
  return <TerritoryContent />;
}

export function TerritoryContent() {
  const styles = useThemedStyles(createStyles);
  const mapBounds = useMunicipalityMapBounds();
  const { territoryResults } = useLocalSearchParams<{ territoryResults?: string }>();
  // Controles flutuantes ficam logo acima da barra de abas.
  const keyboardVisible = useKeyboardState((state) => state.isVisible);
  const { height: keyboardOffset } = useReanimatedKeyboardAnimation();
  const { barTop } = useTabBarInset();
  const floatBottom = keyboardVisible ? spacing.sm : barTop + spacing.sm;
  const {
    isFocused,
    colors,
    mode,
    insets,
    mapAvailable: nativeMapAvailable,
    listOffsetRef,
    listRef,
    restoreListOffsetRef,


    focusId,
    neighborhood,
    layers,
    boundary,
    region,
    viewportRef,
    updateCameraRegion,
    areaOnly,
    hasMovedCamera,
    setHasMovedCamera,
    serviceType,
    macroTheme,
    period,
    status,
    startDate,
    endDate,
    activeSelection,
    captureLocation,
    visitTrace,
    officialCalls,
    spatialMap,
    visibleViewport,
    viewportPending,
    spatialPending,
    searchVisibleArea,
    searchPending,
    clusterCell,
    setClusterCell,
    clusterCalls,
    setSearchOpen,
    serviceTypeOptions,
    filtersOpen,
    setFiltersOpen,
    selectedId,
    selectedCallQuery,
    selectedCluster,
    locating,
    locationError,
    mapOverlay,
    toastMessage,
    setToastMessage,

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
    handleMapClick: clearMapSelection,
    handleRegionChange,
    locate,
    refreshing,
    refreshAll,
    handleNeighborhoodChange,
    summaryLabel,
    offline,
    summarySubLabel,
  } = useTerritoryController();

  const topInset = insets.top + spacing.md;
  const closeSearch = useCallback(() => {
    if (!useTerritoryStore.getState().searchOpen) return;
    Keyboard.dismiss();
    setSearchOpen(false);
  }, [setSearchOpen]);
  const panel = useRef<BottomSheet>(null);
  const [mapFailed, setMapFailed] = useState(false);
  // Chamado escolhido na lista de um grupo: o sheet troca para o resumo dele.
  // Guarda o grupo de origem: escolher outro grupo volta à lista sem efeito extra.
  const [picked, setPicked] = useState<{ cluster?: string; entry: Entry } | null>(null);
  const mapAvailable = nativeMapAvailable && !mapFailed;
  const resultsOpen = mapAvailable && territoryResults === 'list';
  const avoidKeyboard = keyboardVisible && isFocused && mapAvailable && !filtersOpen && !resultsOpen;
  const keyboardPadding = useAnimatedStyle(() => ({
    paddingBottom: avoidKeyboard ? Math.max(0, -keyboardOffset.value) : 0,
  }));
  const closeResults = useCallback(() => router.setParams({ territoryResults: undefined }), []);
  const showCluster = Boolean(clusterCell || selectedClusterEntries.length);
  const clusterTotal = clusterCell?.count ?? selectedCluster?.count ?? selectedClusterEntries.length;
  const showCarousel = mapAvailable && !resultsOpen && showCluster && clusterTotal <= CLUSTER_CAROUSEL_MAX;
  const [carouselHeight, setCarouselHeight] = useState(0);
  const clusterKey = clusterCell ? `cell:${clusterCell.key}:${clusterCell.latitude}:${clusterCell.longitude}` : selectedCluster?.ids.join(',');
  const pickedEntry = picked && picked.cluster === clusterKey ? picked.entry : null;
  const setPickedEntry = useCallback(
    (entry: Entry | null) => setPicked(entry ? { cluster: clusterKey, entry } : null),
    [clusterKey],
  );
  const singleEntry = pickedEntry ?? selectedEntry;
  const showSingleCard = mapAvailable && !resultsOpen && Boolean(pickedEntry || (!showCluster && selectedId));
  const showCards = showSingleCard || showCarousel;
  const showClusterSheet = mapAvailable && !resultsOpen && showCluster && !showCards;
  const handleMapClick = useCallback(() => {
    setPicked(null);
    setClusterCell(null);
    clearMapSelection();
  }, [clearMapSelection, setClusterCell]);
  const area: FilterArea = areaOnly ? { kind: 'viewport' }
    : neighborhood ? { kind: 'neighborhood', name: neighborhood }
    : activeSelection.kind === 'radius' ? { kind: 'radius', radiusMeters: activeSelection.radiusMeters }
    : { kind: 'municipality' };
  const appliedFilters: FilterDraft = {
    area, status, macroTheme, serviceType, period: startDate || endDate ? 'dates' : period,
  };
  const showAppliedFilters = isFocused && !keyboardVisible && !showClusterSheet && !filtersOpen;
  const appliedInset = showAppliedFilters ? layout.touchTarget.minHeight + spacing.xs : 0;
  const showMapControls = isFocused && mapAvailable && !resultsOpen && !keyboardVisible && !filtersOpen;
  const areaFeedback = showMapControls && !showClusterSheet && !showCards && layers.includes('official') ? mapAreaFeedback({
    ready: Boolean(visibleViewport) && !viewportPending && !searchPending,
    moved: hasMovedCamera,
    offline,
    pending: spatialPending,
    failed: spatialMap.isError,
    visibleTotal: spatialMap.data?.visibleTotal,
  }) : null;
  const applyFilters = (draft: FilterDraft, location?: FilterLocation, reselectViewport?: boolean) => {
    const { area: nextArea, period: nextPeriod, ...requestFilters } = draft;
    useTerritoryFilterStore.getState().applyFilters({ ...requestFilters, period: nextPeriod === 'dates' ? period : nextPeriod });
    if (nextPeriod !== 'dates' && (startDate || endDate)) router.setParams({ startDate: undefined, endDate: undefined });
    if (nextArea.kind === 'viewport' && (!areaOnly || reselectViewport)) {
      searchVisibleArea();
    } else if (nextArea.kind === 'radius') {
      if (location) {
        const { neighborhood: deviceNeighborhood, ...point } = location;
        router.setParams({ neighborhoodId: undefined, layer: undefined, lat: undefined, lng: undefined, focusId: undefined });
        useMapAreaStore.getState().setCurrentLocation(point, deviceNeighborhood, nextArea.radiusMeters);
        setHasMovedCamera(false);
      } else {
        useMapAreaStore.getState().setRadius(nextArea.radiusMeters);
      }
    } else if (
      (nextArea.kind === 'municipality' && area.kind !== 'municipality') ||
      (nextArea.kind === 'neighborhood' && (area.kind !== 'neighborhood' || area.name !== nextArea.name))
    ) {
      handleNeighborhoodChange(nextArea.kind === 'neighborhood' ? nextArea.name : '');
    }
    handleMapClick();
    setFiltersOpen(false);
  };
  const removeFilter = (key: keyof FilterDraft) => {
    applyFilters({ ...appliedFilters, [key]: clearedFilters[key] });
  };
  const [nearbyBusy, setNearbyBusy] = useState(false);
  const quickFilters = {
    nearbyBusy,
    onToggleNearby: () => {
      void Haptics.selectionAsync();
      closeSearch();
      if (area.kind === 'radius') { applyFilters({ ...appliedFilters, area: { kind: 'municipality' } }); return; }
      setNearbyBusy(true);
      void captureLocation(false, false).then((location) => {
        setNearbyBusy(false);
        if (location) applyFilters({ ...appliedFilters, area: { kind: 'radius', radiusMeters: 1000 } }, location);
      });
    },
    onToggleTheme: (id: string) => {
      void Haptics.selectionAsync();
      closeSearch();
      applyFilters({ ...appliedFilters, macroTheme: macroTheme === id ? 'all' : id, serviceType: 'all' });
    },
  };
  const openFilters = useCallback(() => {
    closeSearch();
    void Haptics.selectionAsync();
    setFiltersOpen(true);
  }, [closeSearch, setFiltersOpen]);
  const filterPills = showAppliedFilters
    ? <AppliedTerritoryFilters filters={appliedFilters} onRemove={removeFilter} onOpenFilters={openFilters} quick={quickFilters} />
    : null;

  const clusterSnapPoints = useMemo(() => ['50%', '85%'], []);
  const clusterEntries = useMemo<Entry[]>(() => clusterCell
    ? (clusterCalls.data?.calls ?? []).filter((item) => belongsToSpatialCluster(item, clusterCell))
      .map((item) => ({ type: 'official', item }))
    : selectedClusterEntries, [clusterCell, clusterCalls.data?.calls, selectedClusterEntries]);

  const { fetchNextPage: fetchMoreCluster, hasNextPage: clusterHasMore, isFetching: clusterFetching, isError: clusterError } = clusterCalls;
  useEffect(() => {
    if (showCarousel && clusterCell && !offline && clusterEntries.length < clusterTotal && clusterHasMore && !clusterFetching && !clusterError) {
      void fetchMoreCluster();
    }
  }, [showCarousel, clusterCell, offline, clusterEntries.length, clusterTotal, clusterHasMore, clusterFetching, clusterError, fetchMoreCluster]);

  // O sheet sobe da base da tela por cima da barra de abas.
  const navigation = useNavigation();
  const hideTabBar = isFocused && showClusterSheet;
  useEffect(() => {
    navigation.setOptions({ tabBarStyle: hideTabBar ? { display: 'none' } : undefined });
  }, [navigation, hideTabBar]);

  useEffect(() => {
    if (!isFocused || !mapAvailable || filtersOpen || (!resultsOpen && !showClusterSheet && !showCards)) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (resultsOpen) closeResults();
      else if (showCluster && pickedEntry) setPickedEntry(null);
      else handleMapClick();
      return true;
    });
    return () => subscription.remove();
  }, [closeResults, isFocused, mapAvailable, filtersOpen, showClusterSheet, showCards, showCluster, pickedEntry, setPickedEntry, resultsOpen, handleMapClick]);

  // Grupos grandes aproximam o mapa em vez de abrir uma lista enorme.
  const zoomIntoCluster = useCallback((point: { latitude: number; longitude: number; count: number }) => {
    const zoom = viewportRef.current.zoom;
    if (clusterAction(point.count, zoom) !== 'zoom') return false;
    void Haptics.selectionAsync();
    updateCameraRegion((prev) => ({
      ...prev,
      latitude: point.latitude,
      longitude: point.longitude,
      zoom: clusterZoomTarget(zoom),
      bounds: undefined,
    }));
    setHasMovedCamera(true);
    return true;
  }, [setHasMovedCamera, updateCameraRegion, viewportRef]);

  const locateListEntry = useCallback((entry: Parameters<typeof handleLocateEntry>[0]) => {
    closeResults();
    handleLocateEntry(entry);
  }, [closeResults, handleLocateEntry]);

  const cameraPadding = useMemo<CameraPadding>(() => [
    topInset + appliedInset + spacing.lg,
    spacing.xxl,
    floatBottom + spacing.lg,
    spacing.xxl,
  ], [topInset, floatBottom, appliedInset]);
  const openList = useCallback(() => {
    closeSearch();
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    restoreListOffsetRef.current = true;
    router.setParams({ territoryResults: 'list' });
  }, [restoreListOffsetRef, closeSearch]);

  const territoryList = (
    <TerritoryListView
          visible={isFocused}
          onBackToMap={resultsOpen ? closeResults : undefined}
          onTapOutsideSearch={closeSearch}
          onRetryMap={mapFailed ? () => setMapFailed(false) : undefined}
          listRef={listRef}
          listOffsetRef={listOffsetRef}
          restoreListOffsetRef={restoreListOffsetRef}
          listed={listed} unlocatedCount={unlocated.length} areaOnly={areaOnly}
          layers={layers} totalCalls={totalCalls} hasMoreCalls={hasMoreCalls}
          offline={offline}
          dataReady={dataReady} refreshing={refreshing}
          onRefresh={() => { void refreshAll(); }} onOpenEntry={openEntry}
          onLocateEntry={mapAvailable ? locateListEntry : undefined} onResetFilters={() => applyFilters(clearedFilters)}
          appliedFilters={filterPills}
          officialQuery={{
            isLoading: officialCalls.isLoading, isFetching: officialCalls.isFetching,
            isFetchingNextPage: officialCalls.isFetchingNextPage, error: officialCalls.error,
            fetchStatus: officialCalls.fetchStatus, refetch: () => { void officialCalls.refetch(); },
            fetchNextPage: () => { void officialCalls.fetchNextPage(); },
          }}
        />
  );

  return (
    <Animated.View
      style={[styles.container, keyboardPadding, !isFocused && mapPerformanceVariant !== 'visible-surface' && { display: 'none' }]}
    >
      <View style={styles.container}>
      <AppToast
        message={toastMessage}
        onDismiss={() => setToastMessage(null)}
        topOffset={topInset + spacing.xs}
        type={locationError ? 'warning' : 'info'}
      />

      <View
        style={StyleSheet.absoluteFill}
        accessibilityElementsHidden={resultsOpen}
        importantForAccessibility={resultsOpen ? 'no-hide-descendants' : 'auto'}
        pointerEvents={resultsOpen ? 'none' : 'box-none'}
      >
      {mapAvailable && (
        <View style={StyleSheet.absoluteFill}>
          <MapboxMapView
            style={StyleSheet.absoluteFill}
            region={region}
            markers={searchPending ? [] : allMapMarkers}
            spatialCells={layers.includes('official') ? (searchPending ? [] : spatialMap.data?.cells ?? []) : undefined}
            onSpatialCellPress={(cell) => {
              closeSearch();
              clearMapSelection();
              if (zoomIntoCluster(cell)) { setClusterCell(null); return; }
              setClusterCell(cell);
            }}
            onSpatialSelectionError={() => setToastMessage('Não conseguimos abrir estes pontos. Tente de novo.')}
            boundary={boundary.data?.geometry}
            searchArea={mapOverlay.searchArea}
            deviceLocation={mapOverlay.deviceLocation}
            fitSearchArea={!focusId}
            selectedId={selectedId}
            selectedClusterIds={selectedCluster?.ids || null}
            isDark={mode === 'dark'}
            cameraPadding={cameraPadding}
            maxBounds={mapBounds}
            accessibilityLabel={`Mapa de chamados. ${summaryLabel}`}
            accessibilityHint="Para navegar pelos resultados com leitor de tela, use o botão Ver lista, acima da barra de abas"
            performanceDiagnostics={mapPerformanceEnabled}
            diagnosticTrace={visitTrace}
            onMarkerClick={(id) => {
              closeSearch();
              setClusterCell(null);
              handleMarkerClick(id);
            }}
            onClusterClick={(cluster) => {
              closeSearch();
              setClusterCell(null);
              if (zoomIntoCluster(cluster)) { clearMapSelection(); return; }
              handleClusterClick(cluster);
            }}
            onMapClick={() => { closeSearch(); handleMapClick(); }}
            onInitialLoadError={() => {
              setMapFailed(true);
              closeResults();
            }}
            onRegionChange={handleRegionChange}
          />

          {/* Sem faixa sob a barra de status: o mapa segue até o topo. O estilo dos ícones
              acompanha o tema, que também escolhe o estilo claro ou escuro do mapa. */}
        </View>
      )}

      {mapAvailable && !resultsOpen && (
        <View pointerEvents="box-none" style={[styles.topMapControls, { top: topInset + spacing.sm }]}>
          {/* Filtros primeiro: o botão de área e o aviso de carregamento aparecem e somem
              embaixo deles, sem deslocar a fileira. */}
          {filterPills}
          {areaFeedback && (
            <MapAreaSearchControl feedback={areaFeedback}
              onSearch={() => { closeSearch(); handleMapClick(); searchVisibleArea(); }}
              onRetry={() => {
                void spatialMap.refetch();
                // A lista e o total do atalho vêm de outra consulta; recarregue-a junto se falhou.
                if (officialCalls.error) void officialCalls.refetch();
              }}
            />
          )}
          {!areaFeedback && !showClusterSheet && !offline && layers.includes('official') && (spatialMap.isFetching || searchPending) && (
            <View accessibilityLiveRegion="polite" style={styles.loadingPill}>
              <ActivityIndicator size="small" color={colors.onFloatingInk} />
              <AppText variant="caption" style={{ color: colors.onFloatingInk, fontWeight: '600' }}>
                Carregando chamados…
              </AppText>
            </View>
          )}
        </View>
      )}
      {showMapControls && !showCards && !showClusterSheet && (
        <View pointerEvents="box-none" style={[styles.listPillRow, { bottom: floatBottom + spacing.sm }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Ver lista. ${summaryLabel}`}
            accessibilityHint={summarySubLabel || undefined}
            accessibilityLiveRegion="polite"
            onPress={openList}
            style={({ pressed }) => [styles.listPill, { backgroundColor: colors.surfaceFloating }, pressed && styles.buttonPressed]}
          >
            <Ionicons name="list" size={layout.iconSize.md} color={colors.ink} />
            <AppText variant="label" numberOfLines={1} style={styles.listPillText}>{summaryLabel}</AppText>
          </Pressable>
        </View>
      )}
      {showMapControls && (
        <View style={[styles.rightMapDock, showClusterSheet
          ? { top: topInset + spacing.sm, flexDirection: 'row' }
          : { bottom: showCards ? floatBottom + spacing.md + carouselHeight + spacing.sm : floatBottom + spacing.sm }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Minha posição"
            accessibilityState={{ disabled: locating, busy: locating }}
            disabled={locating}
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              closeSearch();
              handleMapClick();
              void locate();
            }}
            style={({ pressed }) => [styles.dockCircleButton, { backgroundColor: colors.surfaceFloating }, pressed && styles.buttonPressed]}
          >
            <Ionicons name="locate" size={layout.iconSize.md} color={locating ? colors.accent : colors.ink} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ver a cidade toda"
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              closeSearch();
              if (area.kind !== 'municipality') handleNeighborhoodChange('');
              updateCameraRegion({
                ...municipalOverviewRegion,
                bounds: mapBounds ? { ...mapBounds } : municipalOverviewRegion.bounds,
              });
              handleMapClick();
              setHasMovedCamera(false);
            }}
            style={({ pressed }) => [styles.dockCircleButton, { backgroundColor: colors.surfaceFloating }, pressed && styles.buttonPressed]}
          >
            <Ionicons name="expand-outline" size={layout.iconSize.md} color={colors.ink} />
          </Pressable>
        </View>
      )}


      {showCards && (
        <TerritoryClusterCarousel
          key={showSingleCard ? `call:${singleEntry?.item.id ?? selectedId}` : clusterKey}
          entries={showSingleCard ? (singleEntry ? [singleEntry] : []) : clusterEntries}
          total={showSingleCard ? 1 : clusterTotal}
          loading={showSingleCard ? selectedCallQuery.isFetching : Boolean(clusterCell && clusterFetching)}
          error={showSingleCard ? selectedCallQuery.isError : Boolean(clusterCell && clusterError)}
          offline={offline}
          bottomOffset={floatBottom + spacing.md}
          onHeightChange={setCarouselHeight}
          onOpen={openEntry}
          onClose={handleMapClick}
          onBack={pickedEntry ? () => setPickedEntry(null) : undefined}
          onRetry={() => { void (showSingleCard ? selectedCallQuery.refetch() : clusterCalls.refetch()); }}
        />
      )}
      {showClusterSheet && (
        <BottomSheet
          key={`cluster:${clusterKey}`}
          ref={panel}
          index={0}
          snapPoints={clusterSnapPoints}
          enableDynamicSizing={false}
          enablePanDownToClose
          onClose={handleMapClick}
          backgroundStyle={styles.sheetBackground}
          handleIndicatorStyle={{ backgroundColor: colors.muted }}
        >
          <TerritoryClusterList
            entries={clusterEntries}
            offline={offline}
            total={clusterTotal}
            loading={Boolean(clusterCell && clusterCalls.isLoading)}
            loadingMore={Boolean(clusterCell && clusterCalls.isFetchingNextPage)}
            error={Boolean(clusterCell && clusterCalls.isError)}
            onOpen={setPickedEntry}
            onClose={handleMapClick}
            onLoadMore={!offline && clusterCell && clusterCalls.hasNextPage && !clusterCalls.isFetching
              ? () => { void clusterCalls.fetchNextPage(); }
              : undefined}
            onRetry={() => { void clusterCalls.refetch(); }}
          />
        </BottomSheet>
      )}
      </View>
      {(!mapAvailable || resultsOpen) && territoryList}

      {filtersOpen && (
        <TerritoryFilterModal
          initial={appliedFilters}
          canUseViewport={mapAvailable && visibleViewport !== null}
          onClose={() => setFiltersOpen(false)}
          onApply={applyFilters}
          onLocate={() => captureLocation(false, false)}
          locationError={locationError}
          serviceTypeOptions={serviceTypeOptions}
          periodOptions={startDate || endDate
            ? [...TERRITORY_PERIOD_OPTIONS, { value: 'dates', label: 'Período personalizado' }]
            : TERRITORY_PERIOD_OPTIONS}
        />
      )}
      </View>
    </Animated.View>
  );
}

const createStyles = (colors: ThemeColors, elevation?: ElevationTokens) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.canvas },
    loadingPill: {
      ...elevation?.floating,
      alignSelf: 'center', flexDirection: 'row', alignItems: 'center',
      gap: 8, backgroundColor: colors.floatingInk, paddingHorizontal: 14, paddingVertical: 8,
      borderRadius: layout.radius.control, zIndex: 40,
    },
    listPillRow: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 40 },
    listPill: {
      ...elevation?.floating,
      flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
      minHeight: layout.touchTarget.minHeight, maxWidth: '55%',
      paddingHorizontal: spacing.md, borderRadius: layout.radius.control,
    },
    listPillText: { flexShrink: 1 },
    rightMapDock: { position: 'absolute', right: spacing.md, zIndex: 40, gap: 10 },
    topMapControls: { position: 'absolute', left: 0, right: 0, zIndex: 70, gap: spacing.xs },
    dockCircleButton: {
      ...elevation?.floating,
      width: layout.touchTarget.minWidth, height: layout.touchTarget.minHeight, borderRadius: layout.radius.control, alignItems: 'center', justifyContent: 'center',
    },
    sheetBackground: {
      ...elevation?.floating,
      backgroundColor: colors.surfaceFloating,
      borderTopLeftRadius: layout.radius.sheet,
      borderTopRightRadius: layout.radius.sheet,
    },
    buttonPressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  });
