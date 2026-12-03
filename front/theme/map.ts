import { darkColors, lightColors, type ThemeColors } from './colors';

/**
 * Estilos base do Mapbox: o mapa acompanha o tema do app. No escuro usamos o Standard com
 * a luz noturna (cores e nomes de bairros, ruas e pontos), não o dark-v11 monocromático.
 */
export const MAPBOX_STYLE_LIGHT = 'mapbox://styles/mapbox/streets-v12';
export const MAPBOX_STYLE_DARK = 'mapbox://styles/mapbox/standard';

/** Configuração do Standard no modo escuro (import "basemap"). */
export const MAPBOX_STANDARD_NIGHT = {
  lightPreset: 'night',
  theme: 'default',
  showPlaceLabels: true,
  showRoadLabels: true,
  showPointOfInterestLabels: true,
  showTransitLabels: true,
  show3dObjects: false,
} as const;

/**
 * O Standard aplica a luz do preset às camadas do app; com a luz noturna, marcadores e
 * contornos ficariam apagados. Brilho próprio mantém as cores dos tokens. No streets-v12,
 * sem luzes, as propriedades não têm efeito.
 */
export const MAP_LAYER_GLOW = {
  circle: { circleEmissiveStrength: 1 },
  symbol: { iconEmissiveStrength: 1, textEmissiveStrength: 1 },
  line: { lineEmissiveStrength: 1 },
  fill: { fillEmissiveStrength: 1 },
} as const;

export const MAP_PIN_TIP_RADIUS = 2;
export const MAP_PIN_SHADOW_INSET = 4;
/** Opacidade da sombra do pin branco; mais densa no mapa escuro para manter o relevo. */
export const MAP_PIN_SHADOW_ALPHA = { light: 0.38, dark: 0.6 } as const;

export interface MapPalette {
  styleUrl: string;
  /** Fundo enquanto os blocos do mapa carregam. */
  background: string;
  boundary: string;
  cluster: string;
  clusterText: string;
  clusterStroke: string;
  markerStroke: string;
  area: string;
  position: string;
  label: string;
  labelHalo: string;
}

function build(colors: ThemeColors, styleUrl: string): MapPalette {
  return {
    styleUrl,
    background: colors.surfaceSubdued,
    boundary: colors.primary,
    cluster: colors.primary,
    clusterText: colors.onPrimary,
    clusterStroke: colors.canvas,
    markerStroke: colors.white,
    area: colors.ink,
    position: colors.info,
    label: colors.ink,
    labelHalo: colors.surface,
  };
}

const lightMap = build(lightColors, MAPBOX_STYLE_LIGHT);
const darkMap = build(darkColors, MAPBOX_STYLE_DARK);

export function mapPalette(isDark: boolean): MapPalette {
  return isDark ? darkMap : lightMap;
}
