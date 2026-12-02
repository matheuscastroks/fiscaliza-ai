import React from 'react';
import { MAP_LAYER_GLOW, mapPalette } from '@/theme/map';
import { MAP_CELL_POINTS_MAX } from '@/shared/official-map';
import type { buildMarkersFeatureCollection } from '@/features/territory/mapboxGeometry';

type Props = {
  Mapbox: Record<string, React.ComponentType<any>>;
  shapeSourceRef: React.Ref<any>;
  markersShape: ReturnType<typeof buildMarkersFeatureCollection>;
  selectedMarkerShape: ReturnType<typeof buildMarkersFeatureCollection> | null;
  handleShapePress: (event: any) => void;
  isDark: boolean;
};
export function MapMarkerLayers({ Mapbox, shapeSourceRef, markersShape, selectedMarkerShape, handleShapePress, isDark }: Props) {
  const palette = mapPalette(isDark);
  return <>
        <Mapbox.ShapeSource
          ref={shapeSourceRef}
          id="markers-source"
          shape={markersShape}
          cluster
          clusterRadius={48}
          clusterMaxZoomLevel={15}
          clusterMinPoints={MAP_CELL_POINTS_MAX + 1}
          onPress={handleShapePress}
        >
          <Mapbox.CircleLayer
            id="clusters-circle"
            filter={['has', 'point_count']}
            style={{ ...MAP_LAYER_GLOW.circle,
              circleColor: palette.cluster,
              circleRadius: [
                'step',
                ['get', 'point_count'],
                20,
                10,
                23,
                50,
                26,
              ],
              circleStrokeWidth: 2.5,
              circleStrokeColor: palette.clusterStroke,
            }}
          />
          <Mapbox.SymbolLayer
            id="clusters-count"
            filter={['has', 'point_count']}
            style={{ ...MAP_LAYER_GLOW.symbol,
              textField: ['get', 'point_count_abbreviated'],
              textSize: 13,
              textColor: palette.clusterText,
              textIgnorePlacement: true,
              textAllowOverlap: true,
            }}
          />
          <Mapbox.CircleLayer
            id="unclustered-point"
            filter={['all', ['!', ['has', 'point_count']], ['!', ['has', 'icon']]]}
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
            filter={['all', ['!', ['has', 'point_count']], ['has', 'icon']]}
            style={{ ...MAP_LAYER_GLOW.symbol, iconImage: ['get', 'icon'], iconAllowOverlap: true, iconIgnorePlacement: true }}
          />
        </Mapbox.ShapeSource>

        {selectedMarkerShape && (
          <Mapbox.ShapeSource
            id="selected-marker-source"
            shape={selectedMarkerShape}
          >
            <Mapbox.CircleLayer
              id="selected-marker-halo"
              style={{ ...MAP_LAYER_GLOW.circle,
                circleColor: ['get', 'color'],
                circleOpacity: ['case', ['has', 'icon'], 0.3, 1],
                circleRadius: ['case', ['has', 'icon'], 24, 13],
                circleStrokeWidth: 3.5,
                circleStrokeColor: palette.markerStroke,
              }}
            />
            {/* O selecionado repete o ícone, maior, acima do halo. */}
            <Mapbox.SymbolLayer
              id="selected-marker-icon"
              filter={['has', 'icon']}
              style={{ ...MAP_LAYER_GLOW.symbol, iconImage: ['get', 'icon'], iconSize: 1.25, iconAllowOverlap: true, iconIgnorePlacement: true }}
            />
          </Mapbox.ShapeSource>
        )}

  </>;
}
