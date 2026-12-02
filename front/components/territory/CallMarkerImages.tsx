import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { OFFICIAL_CATEGORIES_THEMES } from '@/features/city/officialCategoryThemes';
import { markerIconName } from '@/features/territory/markerIcons';
import type { ServiceThemeId } from '@/shared/service-themes';
import { layout } from '@/theme/layout';
import { mapPalette, SELECTED_MAP_PIN } from '@/theme/map';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/** Diâmetro do marcador com ícone, em pontos (alvo visual; o toque usa a camada do mapa). */
export const CALL_MARKER_SIZE = 30;

/**
 * Registra no mapa uma imagem por categoria (círculo na cor da categoria com o ícone
 * dela). As camadas de símbolo escolhem a imagem pela propriedade `icon` do ponto, e a
 * GPU desenha todos os pontos, sem uma view nativa por chamado.
 */
export function CallMarkerImages({ Mapbox, isDark }: {
  Mapbox: Record<string, React.ComponentType<any>>;
  isDark: boolean;
}) {
  const palette = mapPalette(isDark);
  return (
    <Mapbox.Images>
      {Object.values(OFFICIAL_CATEGORIES_THEMES).flatMap((theme) => {
        const icon = markerIconName(theme.id as ServiceThemeId);
        const glyph = theme.icon.replace(/-outline$/, '') as IconName;
        const pinColor = { backgroundColor: palette.cluster, borderColor: palette.markerStroke };
        return [
          <Mapbox.Image key={icon} name={icon}>
          {/* O Mapbox exige uma única view filha: sem `collapsable`, o React Native
              achataria o círculo e entregaria o ícone como segunda filha. */}
          <View collapsable={false} style={[styles.marker, { backgroundColor: theme.color, borderColor: palette.markerStroke }]}>
            {/* Ícone preenchido da mesma família: o contorno some em 16 pt sobre a cor. */}
            <Ionicons
              name={glyph}
              size={layout.iconSize.sm}
              color={palette.markerStroke}
            />
          </View>
          </Mapbox.Image>,
          <Mapbox.Image key={`selected-${icon}`} name={`selected-${icon}`}>
          <View collapsable={false} style={styles.pinCanvas}>
            <View style={[styles.pinTail, pinColor]} />
            <View style={[styles.pinFace, pinColor]}>
              <Ionicons name={glyph} size={layout.iconSize.md} color={palette.clusterText} />
            </View>
          </View>
          </Mapbox.Image>,
        ];
      })}
    </Mapbox.Images>
  );
}

const styles = StyleSheet.create({
  pinCanvas: { width: SELECTED_MAP_PIN.width, height: SELECTED_MAP_PIN.height, alignItems: 'center' },
  pinFace: {
    width: SELECTED_MAP_PIN.width, height: SELECTED_MAP_PIN.faceHeight,
    borderWidth: layout.borderWidth.focus, borderRadius: SELECTED_MAP_PIN.radius,
    alignItems: 'center', justifyContent: 'center',
  },
  pinTail: {
    position: 'absolute', bottom: 3, width: SELECTED_MAP_PIN.tip, height: SELECTED_MAP_PIN.tip,
    borderBottomWidth: layout.borderWidth.focus, borderRightWidth: layout.borderWidth.focus,
    transform: [{ rotate: '45deg' }],
  },
  marker: {
    width: CALL_MARKER_SIZE,
    height: CALL_MARKER_SIZE,
    borderRadius: layout.radius.pill,
    borderWidth: layout.borderWidth.focus,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
