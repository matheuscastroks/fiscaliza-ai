import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { OFFICIAL_CATEGORIES_THEMES } from '@/features/city/officialCategoryThemes';
import { markerIconName } from '@/features/territory/markerIcons';
import type { ServiceThemeId } from '@/shared/service-themes';
import { layout } from '@/theme/layout';
import { mapPalette } from '@/theme/map';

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
      {Object.values(OFFICIAL_CATEGORIES_THEMES).map((theme) => (
        <Mapbox.Image key={theme.id} name={markerIconName(theme.id as ServiceThemeId)}>
          {/* O Mapbox exige uma única view filha: sem `collapsable`, o React Native
              achataria o círculo e entregaria o ícone como segunda filha. */}
          <View collapsable={false} style={[styles.marker, { backgroundColor: theme.color, borderColor: palette.markerStroke }]}>
            {/* Ícone preenchido da mesma família: o contorno some em 16 pt sobre a cor. */}
            <Ionicons
              name={theme.icon.replace(/-outline$/, '') as IconName}
              size={layout.iconSize.sm}
              color={palette.markerStroke}
            />
          </View>
        </Mapbox.Image>
      ))}
    </Mapbox.Images>
  );
}

const styles = StyleSheet.create({
  marker: {
    width: CALL_MARKER_SIZE,
    height: CALL_MARKER_SIZE,
    borderRadius: layout.radius.pill,
    borderWidth: layout.borderWidth.focus,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
