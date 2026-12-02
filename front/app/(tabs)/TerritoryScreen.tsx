import BottomSheet, { BottomSheetView } from '@gorhom/bottom-sheet';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CameraPadding } from '@/features/territory/useMapCamera';
import { useTabBarInset } from '@/hooks/useTabBarInset';
import { mapPerformanceEnabled, mapPerformanceVariant } from '@/features/territory/mapPerformance';

import { TerritoryFilterBar, TerritoryFilterModal } from '@/components/territory/TerritoryFilterBar';

import { TerritoryListView } from '@/components/territory/TerritoryListView';

import { computeRegionBounds, TERRITORY_PERIOD_OPTIONS } from '@/features/territory/selectors';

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
import { openExternal } from '@/services/openExternal';
import { OFFICIAL_WHATSAPP_URL } from '@/features/city/OfficialChannel';

import { spacing } from '@/theme/spacing';

import { MapboxMapView } from '@/components/ui/MapboxMapView';

import { TerritoryCallSummary } from '@/components/territory/TerritoryCallSummary';
import { TerritoryClusterList } from '@/components/territory/TerritoryClusterList';
import { clusterAction, clusterZoomTarget } from '@/features/territory/clusterAction';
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
  const [headerHeight, setHeaderHeight] = useState(112);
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
    setAreaOnly,
    setAppliedBounds,
    hasMovedCamera,
    setHasMovedCamera,
    serviceType,
    macroTheme,
    period,
    status,
    setServiceType,
    setMacroTheme,
    setPeriod,
    setStatus,
    visitTrace,
    officialCalls,
    spatialMap,
    searchPending,
    clusterCell,
    setClusterCell,
    clusterCalls,
    setSearchFocusRequest,
    serviceTypeOptions,
    filtersOpen,
    setFiltersOpen,
    selectedId,
    setSelectedId,
    selectedCluster,
    setSelectedCluster,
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
    resetFilters,
    locate,
    refreshing,
    refreshAll,
    filterBarProps,
    summaryLabel,
    offline,
    waitingForLocation,
    summarySubLabel,
  } = useTerritoryController();

  // O mapa ocupa a tela; tocar num ponto ou grupo abre um sheet por cima dele.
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
  const clusterKey = clusterCell ? `cell:${clusterCell.key}:${clusterCell.latitude}:${clusterCell.longitude}` : selectedCluster?.ids.join(',');
  const pickedEntry = picked && picked.cluster === clusterKey ? picked.entry : null;
  const setPickedEntry = useCallback(
    (entry: Entry | null) => setPicked(entry ? { cluster: clusterKey, entry } : null),
    [clusterKey],
  );
  const summaryEntry = showCluster ? pickedEntry : selectedEntry;
  const sheetMode: 'call' | 'cluster' | null = !mapAvailable || resultsOpen ? null
    : summaryEntry ? 'call' : showCluster ? 'cluster' : null;
  const handleMapClick = useCallback(() => {
    setPicked(null);
    setClusterCell(null);
    clearMapSelection();
  }, [clearMapSelection, setClusterCell]);
  const clusterSnapPoints = useMemo(() => ['50%', '85%'], []);
  const clusterEntries = useMemo<Entry[]>(() => clusterCell
    ? (clusterCalls.data?.calls ?? []).filter((item) => belongsToSpatialCluster(item, clusterCell))
      .map((item) => ({ type: 'official', item }))
    : selectedClusterEntries, [clusterCell, clusterCalls.data?.calls, selectedClusterEntries]);

  // O sheet sobe da base da tela por cima da barra de abas.
  const navigation = useNavigation();
  const hideTabBar = isFocused && sheetMode !== null;
  useEffect(() => {
    navigation.setOptions({ tabBarStyle: hideTabBar ? { display: 'none' } : undefined });
  }, [navigation, hideTabBar]);

  useEffect(() => {
    if (!isFocused || !mapAvailable || filtersOpen || (!resultsOpen && !sheetMode)) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (resultsOpen) closeResults();
      else if (showCluster && pickedEntry) setPickedEntry(null);
      else handleMapClick();
      return true;
    });
    return () => subscription.remove();
  }, [closeResults, isFocused, mapAvailable, filtersOpen, sheetMode, showCluster, pickedEntry, setPickedEntry, resultsOpen, handleMapClick]);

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
    return true;
  }, [updateCameraRegion, viewportRef]);

  const locateListEntry = useCallback((entry: Parameters<typeof handleLocateEntry>[0]) => {
    closeResults();
    handleLocateEntry(entry);
  }, [closeResults, handleLocateEntry]);

  const cameraPadding = useMemo<CameraPadding>(() => [
    headerHeight + spacing.lg,
    spacing.xxl,
    floatBottom + spacing.lg,
    spacing.xxl,
  ], [headerHeight, floatBottom]);
  const openList = useCallback(() => {
    Keyboard.dismiss();
    setSearchFocusRequest(undefined);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    restoreListOffsetRef.current = true;
    router.setParams({ territoryResults: 'list' });
  }, [restoreListOffsetRef, setSearchFocusRequest]);

  const territoryList = (
    <TerritoryListView
          locationPrompt={waitingForLocation ? { onUseLocation: () => { void locate(); } } : undefined}
          visible={isFocused}
          onBackToMap={resultsOpen ? closeResults : undefined}
          onRetryMap={mapFailed ? () => setMapFailed(false) : undefined}
          listRef={listRef}
          listOffsetRef={listOffsetRef}
          restoreListOffsetRef={restoreListOffsetRef}
          listed={listed} unlocatedCount={unlocated.length} areaOnly={areaOnly}
          layers={layers} totalCalls={totalCalls} hasMoreCalls={hasMoreCalls}
          offline={offline}
          dataReady={dataReady} refreshing={refreshing}
          onRefresh={() => { void refreshAll(); }} onOpenEntry={openEntry}
          onLocateEntry={mapAvailable ? locateListEntry : undefined} onResetFilters={resetFilters}
          officialQuery={{
            isLoading: officialCalls.isLoading, isFetching: officialCalls.isFetching,
            isFetchingNextPage: officialCalls.isFetchingNextPage, error: officialCalls.error,
            fetchStatus: officialCalls.fetchStatus, refetch: () => { void officialCalls.refetch(); },
            fetchNextPage: () => { void officialCalls.fetchNextPage(); },
          }}
          filterBarProps={filterBarProps}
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
        topOffset={headerHeight + spacing.xs}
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
            accessibilityHint="Para navegar pelos resultados com leitor de tela, use o botão Ver lista, junto aos botões do mapa"
            performanceDiagnostics={mapPerformanceEnabled}
            diagnosticTrace={visitTrace}
            onMarkerClick={(id) => {
              setClusterCell(null);
              handleMarkerClick(id);
            }}
            onClusterClick={(cluster) => {
              setClusterCell(null);
              if (zoomIntoCluster(cluster)) { clearMapSelection(); return; }
              handleClusterClick(cluster);
            }}
            onMapClick={handleMapClick}
            onInitialLoadError={() => {
              setMapFailed(true);
              closeResults();
            }}
            onRegionChange={handleRegionChange}
          />

          {!offline && officialCalls.isLoading && (
            <View
              accessibilityLiveRegion="polite"
              style={[styles.loadingPill, { top: headerHeight + spacing.sm }]}
            >
              <ActivityIndicator size="small" color={colors.onFloatingInk} />
              <AppText variant="caption" style={{ color: colors.onFloatingInk, fontWeight: '600' }}>
                Carregando chamados…
              </AppText>
            </View>
          )}
          {/* Sem faixa sob a barra de status: o mapa segue até o topo. O estilo dos ícones
              acompanha o tema, que também escolhe o estilo claro ou escuro do mapa. */}
        </View>
      )}

      {mapAvailable && !resultsOpen && (
        <View
          onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}
          style={[styles.topFloatingHeader, { paddingTop: insets.top + spacing.md }]}
        >
          <TerritoryFilterBar
            {...filterBarProps}
            onSearchChange={(value) => {
              handleMapClick();
              filterBarProps.onSearchChange(value);
            }}
          />
        </View>
      )}

      {/* Botão Contextual Flutuante: Buscar Nesta Área (só aparece se moveu a câmera ou se área estiver ativa) */}
      {mapAvailable && !sheetMode && (hasMovedCamera || areaOnly) && (
        <View style={[styles.contextualAreaPillContainer, { top: headerHeight + spacing.xs }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={areaOnly ? 'Voltar à área escolhida' : 'Buscar nesta área'}
            style={({ pressed }) => [styles.areaPillButton, { backgroundColor: colors.surfaceFloating }, pressed && styles.buttonPressed]}
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              if (areaOnly) { setAreaOnly(false); setAppliedBounds(null); setHasMovedCamera(false); }
              else { setAppliedBounds(computeRegionBounds(viewportRef.current)); setAreaOnly(true); }
            }}
          >
            <Ionicons name={areaOnly ? 'globe-outline' : 'scan-outline'} size={layout.iconSize.sm} color={colors.ink} />
            <AppText variant="caption" style={{ fontWeight: '600' }}>
              {areaOnly ? 'Voltar à área' : 'Buscar nesta área'}
            </AppText>
          </Pressable>
        </View>
      )}

      {/* Solicitar serviço: o app só abre o WhatsApp do 1746, que registra o pedido. */}
      {!keyboardVisible && !sheetMode && (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Solicitar serviço no WhatsApp do 1746"
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            void openExternal(OFFICIAL_WHATSAPP_URL).then((ok) => {
              if (!ok) setToastMessage('Não conseguimos abrir o WhatsApp. Ligue para o 1746.');
            });
          }}
          style={({ pressed }) => [styles.reportButton, { bottom: floatBottom + spacing.sm }, pressed && styles.buttonPressed]}
        >
          <Ionicons name="logo-whatsapp" size={layout.iconSize.md} color={colors.onAccent} />
          <AppText variant="label" style={{ color: colors.onAccent }}>Solicitar serviço</AppText>
        </Pressable>
      )}

      {/* Dock Vertical Direita: Controles Rápidos do Mapa (Posição e Enquadrar) */}
      {mapAvailable && !keyboardVisible && !sheetMode && (
        <View style={[styles.rightMapDock, { bottom: floatBottom + spacing.sm }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Ver lista. ${summaryLabel}`}
            accessibilityHint={summarySubLabel || undefined}
            accessibilityLiveRegion="polite"
            onPress={openList}
            style={({ pressed }) => [styles.dockCircleButton, { backgroundColor: colors.surfaceFloating }, pressed && styles.buttonPressed]}
          >
            <Ionicons name="list" size={layout.iconSize.md} color={colors.ink} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Minha posição"
            accessibilityState={{ disabled: locating, busy: locating }}
            disabled={locating}
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setHasMovedCamera(false);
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
              // Caixa nova: refaz o enquadramento mesmo se a região não mudou.
              updateCameraRegion({
                ...municipalOverviewRegion,
                bounds: municipalOverviewRegion.bounds ? { ...municipalOverviewRegion.bounds } : undefined,
              });
              setAreaOnly(false);
              setSelectedId(null);
              setSelectedCluster(null);
              setHasMovedCamera(false);
            }}
            style={({ pressed }) => [styles.dockCircleButton, { backgroundColor: colors.surfaceFloating }, pressed && styles.buttonPressed]}
          >
            <Ionicons name="expand-outline" size={layout.iconSize.md} color={colors.ink} />
          </Pressable>
        </View>
      )}


      {/* Ponto ou grupo escolhido: o sheet sobe por cima do mapa. Puxar para baixo fecha. */}
      {sheetMode && (
        <BottomSheet
          key={sheetMode === 'call' ? `call:${summaryEntry?.item.id}` : `cluster:${clusterKey}`}
          ref={panel}
          index={0}
          snapPoints={sheetMode === 'cluster' ? clusterSnapPoints : undefined}
          enableDynamicSizing={sheetMode === 'call'}
          enablePanDownToClose
          onClose={handleMapClick}
          backgroundStyle={styles.sheetBackground}
          handleIndicatorStyle={{ backgroundColor: colors.muted }}
        >
          {sheetMode === 'call' && summaryEntry ? (
            <BottomSheetView style={{ paddingBottom: insets.bottom + spacing.md }}>
              <TerritoryCallSummary
                entry={summaryEntry}
                onOpen={openEntry}
                onClose={handleMapClick}
                onBack={showCluster ? () => setPickedEntry(null) : undefined}
              />
            </BottomSheetView>
          ) : (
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
          )}
        </BottomSheet>
      )}
      </View>
      {(!mapAvailable || resultsOpen) && territoryList}

      <TerritoryFilterModal
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        onReset={resetFilters}
        neighborhood={neighborhood}
        macroTheme={macroTheme}
        onMacroThemeChange={(value) => { setMacroTheme(value); setSelectedId(null); }}
        serviceType={serviceType}
        serviceTypeOptions={serviceTypeOptions}
        onServiceTypeChange={(value) => { setServiceType(value); setSelectedId(null); }}
        status={status}
        onStatusChange={(value) => { setStatus(value); setSelectedId(null); }}
        period={period}
        periodOptions={TERRITORY_PERIOD_OPTIONS}
        onPeriodChange={(value) => { setPeriod(value); router.setParams({ startDate: undefined, endDate: undefined }); setSelectedId(null); }}
        areaOnly={areaOnly}
      />
      </View>
    </Animated.View>
  );
}

const createStyles = (colors: ThemeColors, elevation?: ElevationTokens) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.canvas },
    loadingPill: {
      ...elevation?.floating,
      position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center',
      gap: 8, backgroundColor: colors.floatingInk, paddingHorizontal: 14, paddingVertical: 8,
      borderRadius: layout.radius.control, zIndex: 40,
    },
    topFloatingHeader: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 50, paddingHorizontal: spacing.md, gap: 8 },
    contextualAreaPillContainer: { position: 'absolute', alignSelf: 'center', zIndex: 45 },
    reportButton: {
      ...elevation?.floating,
      position: 'absolute', left: spacing.md, zIndex: 40, flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
      minHeight: layout.touchTarget.minHeight, paddingHorizontal: spacing.md, borderRadius: layout.radius.pill,
      backgroundColor: colors.accent,
    },
    rightMapDock: { position: 'absolute', right: spacing.md, zIndex: 40, gap: 10 },
    bottomFloatingContainer: { position: 'absolute', left: spacing.md, right: spacing.md, zIndex: 40, gap: 8 },
    dockCircleButton: {
      ...elevation?.floating,
      width: layout.touchTarget.minWidth, height: layout.touchTarget.minHeight, borderRadius: layout.radius.control, alignItems: 'center', justifyContent: 'center',
    },
    areaPillButton: {
      ...elevation?.floating,
      flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: layout.touchTarget.minHeight, paddingHorizontal: spacing.md,
      borderRadius: layout.radius.control,
    },
    sheetBackground: {
      ...elevation?.floating,
      backgroundColor: colors.surfaceFloating,
      borderTopLeftRadius: layout.radius.sheet,
      borderTopRightRadius: layout.radius.sheet,
    },
    buttonPressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  });
