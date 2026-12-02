import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ServiceCategoryTheme } from '@/features/city/officialCategoryThemes';
import { useTheme } from '@/theme/useTheme';
import { layout } from '@/theme/layout';
import { mapPalette } from '@/theme/map';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const SIZE = layout.iconSize.lg;

/**
 * Ícone da categoria nos cards, igual ao marcador do mapa (círculo na cor da categoria
 * com o ícone preenchido), para o mesmo chamado ser reconhecido nos dois lugares.
 */
export function CategoryIconBadge({ theme }: { theme: Pick<ServiceCategoryTheme, 'color' | 'icon'> }) {
  const { isDark } = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: theme.color }]} accessible={false}>
      <Ionicons
        name={theme.icon.replace(/-outline$/, '') as IconName}
        size={layout.iconSize.sm}
        color={mapPalette(isDark).markerStroke}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: SIZE,
    height: SIZE,
    borderRadius: layout.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
