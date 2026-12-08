import React, { useMemo } from 'react';
import { StyleSheet, Pressable, type StyleProp, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { useTheme, useThemedStyles } from '@/theme/useTheme';
import type { ThemeColors } from '@/theme/colors';
import { useMunicipalityMapBounds } from '@/features/city/municipality';
import { MapboxMapView, type MarkerKind } from './MapboxMapView';

export interface ItemLocationMapProps {
  id?: string;
  latitude?: number | null;
  longitude?: number | null;
  address?: string;
  neighborhood?: string;
  title?: string;
  kind?: MarkerKind;
  color?: string;
  /** Imagem da categoria do chamado (ver `markerIcons`). */
  icon?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
}

/** Valida o ponto antes de desenhar o mapa; ponto ausente ou nulo não ganha mapa. */
export function hasMapPoint(latitude?: number | null, longitude?: number | null): boolean {
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180 &&
    (latitude !== 0 || longitude !== 0)
  );
}

/** Abre o ponto no mapa do Explorar, voltando ao mapa existente em vez de empilhar outro. */
export function openItemOnMap({ id, latitude, longitude, neighborhood }: {
  id?: string; latitude?: number | null; longitude?: number | null; neighborhood?: string;
}) {
  router.dismissTo({
    pathname: '/(tabs)/TerritoryScreen',
    params: {
      focusId: id,
      lat: latitude != null ? String(latitude) : undefined,
      lng: longitude != null ? String(longitude) : undefined,
      neighborhood: neighborhood || undefined,
    },
  });
}

/**
 * Mapa do ponto de um item, sem moldura: ocupa a largura toda (no topo do detalhe,
 * inclusive atrás da barra de status). Um toque abre o ponto no mapa do Explorar.
 */
export function ItemLocationMap({
  id,
  latitude,
  longitude,
  address,
  neighborhood,
  title,
  kind = 'official',
  color,
  icon,
  height = 190,
  style,
}: ItemLocationMapProps) {
  const { colors, mode } = useTheme();
  const styles = useThemedStyles(createStyles);
  const mapBounds = useMunicipalityMapBounds();

  const handleOpenMap = () => openItemOnMap({ id, latitude, longitude, neighborhood });

  const valid = hasMapPoint(latitude, longitude);
  const formattedAddress = address || neighborhood || 'Localização na cidade';
  const markers = useMemo(() => valid && latitude != null && longitude != null ? [{
    id: id || 'item-pin',
    latitude,
    longitude,
    title: title || formattedAddress,
    color: color || colors.accent,
    icon,
    kind,
  }] : [], [valid, id, latitude, longitude, title, formattedAddress, color, colors.accent, icon, kind]);

  if (!valid || latitude == null || longitude == null) {
    return null;
  }

  return (
    <Pressable
      onPress={handleOpenMap}
      accessibilityRole="button"
      accessibilityLabel={`Mapa do local: ${formattedAddress}`}
      accessibilityHint="Abre o ponto no mapa do Explorar"
      style={[styles.frame, { height }, style]}
      collapsable={false}
    >
      <MapboxMapView
        style={styles.map}
        region={{ latitude, longitude, zoom: 16 }}
        markers={markers}
        isDark={mode === 'dark'}
        interactive={false}
        zoomOutBounds={mapBounds}
        onMarkerClick={handleOpenMap}
        onMapClick={handleOpenMap}
      />
    </Pressable>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    frame: {
      width: '100%',
      overflow: 'hidden',
      backgroundColor: colors.surfaceSubdued,
    },
    map: {
      width: '100%',
      height: '100%',
    },
  });
