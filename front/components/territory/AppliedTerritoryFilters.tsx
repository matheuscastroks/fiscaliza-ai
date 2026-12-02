import { Pressable, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { CIVIC_MACRO_THEMES } from '@/features/city/officialCategoryThemes';
import { filterAreaLabel, FILTER_STATUS_OPTIONS, type FilterDraft } from '@/features/territory/filterDraft';
import { TERRITORY_PERIOD_OPTIONS } from '@/features/territory/selectors';
import { layout, spacing, useTheme } from '@/theme';

export function AppliedTerritoryFilters({ filters, onRemove, onOpenFilters }: {
  filters: FilterDraft;
  onRemove: (key: keyof FilterDraft) => void;
  /** Mostra o chip Filtros no início da fileira, visível mesmo sem filtro aplicado. */
  onOpenFilters?: () => void;
}) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const labels: [keyof FilterDraft, string | null][] = [
    ['area', filters.area.kind === 'municipality' ? null : filterAreaLabel(filters.area)],
    ['status', filters.status === 'all' ? null : FILTER_STATUS_OPTIONS.find((o) => o.value === filters.status)?.label ?? filters.status],
    ['macroTheme', CIVIC_MACRO_THEMES.find((o) => o.id === filters.macroTheme && o.id !== 'all')?.label ?? null],
    ['period', filters.period === 'all' ? null : TERRITORY_PERIOD_OPTIONS.find((o) => o.value === filters.period)?.label ?? 'Período personalizado'],
    ['serviceType', filters.serviceType === 'all' ? null : filters.serviceType],
  ];
  return (
    <ScrollView horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}>
      {onOpenFilters ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Filtros de chamados"
          onPress={onOpenFilters}
          style={({ pressed }) => [styles.chip, {
            backgroundColor: colors.surfaceFloating, borderColor: colors.divider,
          }, pressed && styles.pressed]}>
          <Ionicons name="options-outline" size={layout.iconSize.sm} color={colors.ink} />
          <AppText variant="meta" numberOfLines={1} color={colors.ink}>Filtros</AppText>
        </Pressable>
      ) : null}
      {labels.map(([key, label]) => label && (
        <Pressable key={key} accessibilityRole="button" accessibilityLabel={`Remover filtro ${label}`}
          onPress={() => onRemove(key)}
          style={({ pressed }) => [styles.chip, {
            maxWidth: width - spacing.md * 2, backgroundColor: colors.surfaceFloating, borderColor: colors.divider,
          }, pressed && styles.pressed]}>
          <AppText variant="meta" numberOfLines={1} style={styles.label} color={colors.primary}>{label}</AppText>
          <Ionicons name="close" size={layout.iconSize.sm} color={colors.primary} />
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.xs, paddingHorizontal: spacing.md },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xxs,
    minHeight: layout.touchTarget.minHeight, borderRadius: layout.radius.pill,
    borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: spacing.sm,
  },
  label: { flexShrink: 1 },
  pressed: { opacity: 0.75 },
});
