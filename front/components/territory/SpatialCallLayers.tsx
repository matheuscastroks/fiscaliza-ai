import React, { useMemo, useRef } from 'react';
import type { ShapeSource } from '@rnmapbox/maps';
import type { Feature } from 'geojson';
import { MAP_CELL_POINTS_MAX, type OfficialMapCell } from '@/shared/official-map';
import { expandSmallCells, spatialFeatures, spatialClusterProperties, spatialSelection, type SpatialClusterSelection } from '@/features/territory/spatialFeatures';
import { spatialCellIcon } from '@/features/territory/markerIcons';
import { MAP_LAYER_GLOW, MAP_PIN_SHADOW_INSET, mapPalette } from '@/theme/map';

const NO_ICONS: ReadonlyMap<string, string> = new Map();

export function SpatialCallLayers({ Mapbox, cells, isDark, knownIcons = NO_ICONS, selectedId, onSelect, onSelectionError }: {
  Mapbox: Record<string, React.ComponentType<any>>; cells: OfficialMapCell[];
  isDark: boolean; onSelect: (cell: SpatialClusterSelection) => void;
  /** Ícone por id dos chamados já carregados, para células de um só registro. */
  knownIcons?: ReadonlyMap<string, string>;
  selectedId?: string | null;
  onSelectionError?: () => void;
}) {
  const source = useRef<ShapeSource>(null);
  const selectionRequest = useRef(0);
  const features = useMemo(() => expandSmallCells(cells), [cells]);
  const shape = useMemo(() => spatialFeatures(features, (cell) => spatialCellIcon(cell, knownIcons)), [features, knownIcons]);
  const cellsByKey = useMemo(() => new Map(features.map((cell) => [cell.key, cell])), [features]);
  const palette = mapPalette(isDark);
  const visiblePoint = ['!=', ['get', 'id'], selectedId ?? ''];
  async function selectFeature(feature: Feature | undefined) {
    const request = ++selectionRequest.current;
    if (!feature || feature.geometry.type !== 'Point') return;
    const cell = spatialSelection({ geometry: feature.geometry, properties: feature.properties ?? undefined });
    if (!cell) return;
    if (!feature.properties?.cluster) {
      onSelect(cell);
      return;
    }
    try {
      const collection = await source.current?.getClusterLeaves(feature, features.length, 0) as
        { features: Feature[] } | undefined;
      if (request !== selectionRequest.current || !source.current) return;
      const members = collection?.features.flatMap((leaf) => {
        const member = cellsByKey.get(leaf.properties?.key);
        return member ? [member] : [];
      }) ?? [];
      if (members.reduce((total, member) => total + member.count, 0) !== cell.count) {
        onSelectionError?.();
        return;
      }
      onSelect({ ...cell, members });
    } catch {
      if (request === selectionRequest.current && source.current) onSelectionError?.();
    }
  }
  return <Mapbox.ShapeSource ref={source} id="official-spatial-source" shape={shape}
    cluster clusterRadius={64} clusterMaxZoomLevel={17} maxZoomLevel={21}
    clusterMinPoints={MAP_CELL_POINTS_MAX + 1}
    clusterProperties={spatialClusterProperties}
    onPress={(event: { features?: Feature[] }) => { void selectFeature(event.features?.[0]); }}>
    {/* Grupos e pontos sem categoria conhecida continuam como círculos. */}
    <Mapbox.CircleLayer id="official-spatial-circles"
      filter={['any', ['>', ['get', 'count'], 1], ['all', visiblePoint, ['!', ['has', 'icon']]]]} style={{ ...MAP_LAYER_GLOW.circle,
      circleColor: palette.cluster, circleStrokeColor: palette.clusterStroke, circleStrokeWidth: 2,
      circleRadius: ['step', ['get', 'count'], 8, 2, 14, MAP_CELL_POINTS_MAX + 1, 21, 20, 24],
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
