import React, { useCallback, useMemo } from 'react';
import { MAP_CELL_POINTS_MAX, type OfficialMapCell } from '@/shared/official-map';
import { clusterSpatialCells, expandSmallCells, spatialCircleRadius, spatialFeatures, spatialSelectionAtPress, spatialSelectionKey, type SpatialClusterSelection, type SpatialPressEvent } from '@/features/territory/spatialFeatures';
import { spatialCellIcon, type TypedMapCell } from '@/features/territory/markerIcons';
import { MAP_LAYER_GLOW, MAP_PIN_SHADOW_INSET, mapPalette } from '@/theme/map';

const NO_ICONS: ReadonlyMap<string, string> = new Map();
const NO_CELLS: OfficialMapCell[] = [];

export function SpatialCallLayers({ Mapbox, cells, zoom, isDark, knownIcons = NO_ICONS, selectedId, onSelect, onSelectionError }: {
  Mapbox: Record<string, React.ComponentType<any>>; cells: OfficialMapCell[]; zoom: number;
  isDark: boolean; onSelect: (cell: SpatialClusterSelection) => void;
  /** Ícone por id dos chamados já carregados, para células de um só registro. */
  knownIcons?: ReadonlyMap<string, string>;
  selectedId?: string | null;
  onSelectionError?: () => void;
}) {
  const iconFor = useCallback((cell: TypedMapCell) => spatialCellIcon(cell, knownIcons), [knownIcons]);
  const visibleCells = cells.length ? cells : NO_CELLS;
  const points = useMemo(() => expandSmallCells(visibleCells), [visibleCells]);
  const features = useMemo(() => clusterSpatialCells(points, zoom, iconFor, MAP_CELL_POINTS_MAX), [points, zoom, iconFor]);
  const shape = useMemo(() => spatialFeatures(features, iconFor), [features, iconFor]);
  // Mesma chave que spatialFeatures grava na feição: célula, contagem e posição.
  const cellsByKey = useMemo(() => new Map(features.map((cell) => [spatialSelectionKey(cell), cell])), [features]);
  const palette = mapPalette(isDark);
  const visiblePoint = ['!=', ['get', 'id'], selectedId ?? ''];
  function selectAtPress(event: SpatialPressEvent) {
    const cell = spatialSelectionAtPress(event, cellsByKey, zoom, iconFor);
    if (cell) onSelect(cell);
    else onSelectionError?.();
  }
  return <Mapbox.ShapeSource id="official-spatial-source" shape={shape} maxZoomLevel={21}
    onPress={selectAtPress}>
    {/* Grupos e pontos sem categoria conhecida continuam como círculos. */}
    <Mapbox.CircleLayer id="official-spatial-circles"
      filter={['any', ['>', ['get', 'count'], 1], ['all', visiblePoint, ['!', ['has', 'icon']]]]} style={{ ...MAP_LAYER_GLOW.circle,
      circleColor: palette.cluster, circleStrokeColor: palette.clusterStroke, circleStrokeWidth: 2,
      circleRadius: spatialCircleRadius,
    }} />
    <Mapbox.SymbolLayer id="official-spatial-counts" filter={['>', ['get', 'count'], 1]} style={{ ...MAP_LAYER_GLOW.symbol,
      textField: ['to-string', ['get', 'count']], textSize: 13, textColor: palette.clusterText,
      textAllowOverlap: true, textIgnorePlacement: true,
    }} />
    {/* Chamado único: ícone da categoria geral do tipo. */}
    <Mapbox.SymbolLayer id="official-spatial-icons"
      filter={['all', ['==', ['get', 'count'], 1], visiblePoint, ['has', 'icon']]} style={{ ...MAP_LAYER_GLOW.symbol,
      iconImage: ['get', 'icon'], iconAnchor: 'bottom', iconOffset: [0, MAP_PIN_SHADOW_INSET],
      iconAllowOverlap: true, iconIgnorePlacement: true,
    }} />
  </Mapbox.ShapeSource>;
}
