import React from 'react';
import { MAP_LAYER_GLOW, MAP_PIN_SHADOW_INSET, mapPalette } from '@/theme/map';
import type { buildMarkersFeatureCollection } from '@/features/territory/mapboxGeometry';

const EMPTY_MARKERS = { type: 'FeatureCollection', features: [] };

type Props = {
  Mapbox: Record<string, React.ComponentType<any>>;
  markersShape: ReturnType<typeof buildMarkersFeatureCollection>;
  selectedMarkerShape: ReturnType<typeof buildMarkersFeatureCollection> | null;
  handleShapePress: (event: any) => void;
  isDark: boolean;
};
export function MapMarkerLayers({ Mapbox, markersShape, selectedMarkerShape, handleShapePress, isDark }: Props) {
  const palette = mapPalette(isDark);
  const visiblePoint = ['!=', ['get', 'id'], selectedMarkerShape?.features[0]?.properties.id ?? ''];
  return <>
        <Mapbox.ShapeSource
          id="markers-source"
          shape={markersShape}
          onPress={handleShapePress}
        >
          <Mapbox.CircleLayer
            id="unclustered-point"
            filter={['all', visiblePoint, ['!', ['has', 'icon']]]}
            style={{ ...MAP_LAYER_GLOW.circle,
              circleColor: ['get', 'color'],
              circleRadius: 8,
              circleStrokeWidth: 2,
              circleStrokeColor: palette.markerStroke,
            }}
          />
          {/* Ponto com categoria: ícone da categoria geral do tipo. */}
          <Mapbox.SymbolLayer
            id="unclustered-icon"
            filter={['all', visiblePoint, ['has', 'icon']]}
            style={{ ...MAP_LAYER_GLOW.symbol,
              iconImage: ['get', 'icon'], iconAnchor: 'bottom', iconOffset: [0, MAP_PIN_SHADOW_INSET],
              iconAllowOverlap: true, iconIgnorePlacement: true,
            }}
          />
        </Mapbox.ShapeSource>

        <Mapbox.ShapeSource id="selected-marker-source" shape={selectedMarkerShape ?? EMPTY_MARKERS}>
          <Mapbox.SymbolLayer
            id="selected-marker-pin"
            style={{
              ...MAP_LAYER_GLOW.symbol,
              iconImage: ['concat', 'selected-', ['coalesce', ['get', 'icon'], 'call-theme-general']],
              iconAnchor: 'bottom',
              iconOffset: [0, MAP_PIN_SHADOW_INSET],
              iconAllowOverlap: true,
              iconIgnorePlacement: true,
            }}
          />
        </Mapbox.ShapeSource>

  </>;
}
