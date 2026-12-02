import React from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { OFFICIAL_CATEGORIES_THEMES } from '@/features/city/officialCategoryThemes';
import { layout, spacing, useTheme } from '@/theme';
import { styles as shared } from './onboardingStyles';

const PINS: { id: keyof typeof OFFICIAL_CATEGORIES_THEMES; top: DimensionValue; left: DimensionValue }[] = [
  { id: 'road', top: '18%', left: '14%' },
  { id: 'cleaning', top: '46%', left: '70%' },
  { id: 'lighting', top: '12%', left: '52%' },
];

/** Mapa ilustrado com um chamado de exemplo, montado com os mesmos elementos do app. */
function ExampleMap({ height }: { height: number }) {
  const { colors, elevation } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel="Exemplo: no mapa, um chamado de poste apagado em Copacabana, em andamento, com prazo de 4 dias."
      style={[styles.map, { height, backgroundColor: colors.surfaceRecessed }]}
    >
      <View style={[styles.streetH, { backgroundColor: colors.surface }]} />
      <View style={[styles.streetV, { backgroundColor: colors.surface }]} />
      {PINS.map(({ id, top, left }) => {
        const theme = OFFICIAL_CATEGORIES_THEMES[id];
        return (
          <View key={id} style={[styles.pin, { top, left, backgroundColor: colors.surface }, elevation.subtle]}>
            <View style={[styles.pinInner, { backgroundColor: theme.color }]}>
              <Ionicons name={theme.icon} size={layout.iconSize.sm} color={colors.surface} />
            </View>
          </View>
        );
      })}
      <View style={[styles.tag, { backgroundColor: colors.surface }]}>
        <AppText variant="caption" color="muted">Exemplo</AppText>
      </View>
      <View style={[styles.preview, { backgroundColor: colors.surfaceFloating }, elevation.raised]}>
        <AppText variant="label" numberOfLines={1}>Poste apagado</AppText>
        <AppText variant="meta" color="muted" numberOfLines={1}>Rua Barata Ribeiro · Copacabana</AppText>
        <AppText variant="meta" numberOfLines={1}>
          <AppText variant="meta" color="primary">Em andamento</AppText>
          <AppText variant="meta" color="muted">{' · '}</AppText>
          <AppText variant="meta" color="attention">Faltam 4 dias</AppText>
        </AppText>
      </View>
    </View>
  );
}

export function PurposeStep({ height }: { height: number }) {
  return (
    <View style={shared.stepBody}>
      <ExampleMap height={Math.max(180, Math.min(260, Math.round(height * 0.3)))} />
      <View style={shared.copyBlock}>
        <AppText variant="screenTitle" accessibilityRole="header">
          Veja o que já foi pedido à Prefeitura perto de você
        </AppText>
        <AppText color="muted">
          Poste apagado, buraco, lixo na calçada, bueiro entupido: o Fiscaliza aí mostra os chamados do 1746 da sua região, em que situação estão e o prazo de cada um.
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  map: {
    width: '100%',
    borderRadius: layout.radius.panel,
    overflow: 'hidden',
  },
  streetH: { position: 'absolute', left: 0, right: 0, top: '38%', height: spacing.md },
  streetV: { position: 'absolute', top: 0, bottom: 0, left: '36%', width: spacing.sm },
  pin: {
    position: 'absolute',
    width: spacing.xxl,
    height: spacing.xxl,
    borderRadius: layout.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinInner: {
    width: spacing.xl,
    height: spacing.xl,
    borderRadius: layout.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tag: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: layout.radius.pill,
  },
  preview: {
    position: 'absolute',
    left: spacing.sm,
    right: spacing.sm,
    bottom: spacing.sm,
    borderRadius: layout.radius.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.xxs,
  },
});
