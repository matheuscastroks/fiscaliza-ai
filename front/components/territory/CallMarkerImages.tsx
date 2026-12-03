import React, { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import { OFFICIAL_CATEGORIES_THEMES } from '@/features/city/officialCategoryThemes';
import { markerIconName } from '@/features/territory/markerIcons';
import type { ServiceThemeId } from '@/shared/service-themes';
import { layout } from '@/theme/layout';
import { lightColors } from '@/theme/colors';
import { MAP_PIN_SHADOW_ALPHA, MAP_PIN_SHADOW_INSET, MAP_PIN_TIP_RADIUS } from '@/theme/map';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const PIN = { face: 30, height: 35, tip: 18, tipBottom: 4, inset: 26 };
const SELECTED_PIN = { face: 38, height: 45, tip: 24, tipBottom: 5, inset: 32 };

type MapImage = { refresh: () => void };

function CallPin({ glyph, fill, insetFill, iconColor, onIconReady, selected = false, reliefAlpha }: {
  glyph: IconName; fill: string; insetFill: string; iconColor: string;
  onIconReady: () => void; selected?: boolean; reliefAlpha: number;
}) {
  const size = selected ? SELECTED_PIN : PIN;
  const face = { width: size.face, height: size.face };
  const tail = { width: size.tip, height: size.tip, bottom: size.tipBottom };
  return (
    <View collapsable={false} style={[styles.pinCanvas, {
      width: size.face + MAP_PIN_SHADOW_INSET * 2, height: size.height + MAP_PIN_SHADOW_INSET,
    }]}>
      <View style={[styles.shadow, { width: size.face, height: size.height, opacity: reliefAlpha }]}>
        <View style={[styles.pinTail, tail, styles.shadowFill]} />
        <View style={[styles.circle, face, styles.shadowFill]} />
      </View>
      <View style={[styles.pinCanvas, { width: size.face, height: size.height }]}>
        <View style={[styles.pinTail, tail, { backgroundColor: fill }]} />
        <View style={[styles.circle, face, { backgroundColor: fill }]}>
          <View style={[styles.circle, { backgroundColor: insetFill, width: size.inset, height: size.inset }]}>
            <Ionicons name={glyph} size={selected ? layout.iconSize.md : layout.iconSize.sm} color={iconColor}
              onLayout={onIconReady} />
          </View>
        </View>
      </View>
    </View>
  );
}

/**
 * Registra um pin por categoria, com versões normal e selecionada.
 * As camadas de símbolo escolhem a imagem pela propriedade `icon` do ponto, e a
 * GPU desenha todos os pontos, sem uma view nativa por chamado.
 */
export function CallMarkerImages({ Mapbox, isDark }: {
  Mapbox: Record<string, React.ComponentType<any>>;
  isDark: boolean;
}) {
  // Pin branco nos dois temas; no mapa escuro a sombra fica mais densa para manter o relevo.
  const pinSurface = lightColors.white;
  const reliefAlpha = MAP_PIN_SHADOW_ALPHA[isDark ? 'dark' : 'light'];
  const images = useRef(new Map<string, MapImage>());
  const [iconsLoaded] = useFonts(Ionicons.font);
  if (!iconsLoaded) return null;
  // O Mapbox pode capturar a imagem antes de o glifo terminar o layout.
  const renderPin = (name: string, glyph: IconName, insetFill: string, iconColor: string, selected = false) => (
    <Mapbox.Image key={`${name}-${isDark ? 'dark' : 'light'}`} name={name} ref={(image: MapImage | null) => {
      if (image) images.current.set(name, image);
      else images.current.delete(name);
    }}>
      <CallPin glyph={glyph} fill={pinSurface} insetFill={insetFill} iconColor={iconColor} selected={selected}
        reliefAlpha={reliefAlpha} onIconReady={() => images.current.get(name)?.refresh()} />
    </Mapbox.Image>
  );
  return (
    <Mapbox.Images>
      {Object.values(OFFICIAL_CATEGORIES_THEMES).flatMap((theme) => {
        const icon = markerIconName(theme.id as ServiceThemeId);
        const glyph = theme.icon.replace(/-outline$/, '') as IconName;
        const iconColor = theme.id === 'lighting' ? lightColors.ink : lightColors.white;
        return [
          renderPin(icon, glyph, theme.color, iconColor),
          renderPin(`selected-${icon}`, glyph, theme.color, iconColor, true),
        ];
      })}
    </Mapbox.Images>
  );
}

const styles = StyleSheet.create({
  pinCanvas: { alignItems: 'center' },
  shadow: { position: 'absolute', top: 3, alignItems: 'center' },
  shadowFill: { backgroundColor: lightColors.shadow },
  pinTail: {
    position: 'absolute', borderRadius: MAP_PIN_TIP_RADIUS,
    transform: [{ rotate: '45deg' }],
  },
  circle: {
    borderRadius: layout.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
