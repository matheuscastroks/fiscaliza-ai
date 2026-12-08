import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { CIVIC_MACRO_THEMES } from '@/features/city/officialCategoryThemes';
import { OFFICIAL_SITUATION_DETAILS } from '@/shared/official-call-situation';
import { filterAreaLabel, FILTER_STATUS_OPTIONS, type FilterDraft } from '@/features/territory/filterDraft';
import type { TerritoryFilterPanel } from '@/stores/territoryStore';
import { layout, spacing, useTheme } from '@/theme';

export function AppliedTerritoryFilters({ filters, onOpen, onLayout }: {
  filters: FilterDraft;
  onOpen: (panel: TerritoryFilterPanel) => void;
  onLayout?: (event: LayoutChangeEvent) => void;
}) {
  const { colors, elevation } = useTheme();
  const count = Number(filters.status !== 'all') + Number(filters.period !== 'all') + Number(filters.serviceType !== 'all');
  const situation = OFFICIAL_SITUATION_DETAILS.find((option) => option.id === filters.statusDetail)?.label
    ?? FILTER_STATUS_OPTIONS.find((option) => option.value === filters.status && option.value !== 'all')?.label;
  const filterLabel = count === 1 && situation ? situation : count ? String(count) : null;
  const controls = [
    { panel: 'area', title: 'Área', value: filters.area.kind === 'municipality' ? 'Rio inteiro' : filterAreaLabel(filters.area), active: filters.area.kind !== 'municipality' },
    { panel: 'category', title: 'Categoria', value: CIVIC_MACRO_THEMES.find((theme) => theme.id === filters.macroTheme && theme.id !== 'all')?.label ?? 'Todas', active: filters.macroTheme !== 'all' },
    { panel: 'filters', title: 'Filtros', value: filterLabel, active: count > 0 },
  ] as const;

  return (
    <View onLayout={onLayout} style={[styles.row, elevation.floating, { backgroundColor: colors.surfaceFloating }]}>
      {controls.map(({ panel, title, value, active }) => (
        <Pressable key={panel} accessibilityRole="button"
          accessibilityLabel={[title, value].filter(Boolean).join('. ')}
          onPress={() => onOpen(panel)}
          style={({ pressed }) => [styles.control, panel === 'filters' && styles.filters,
            active && { backgroundColor: colors.primaryContainer }, pressed && styles.pressed]}>
          <AppText variant="caption" numberOfLines={2}>{title}</AppText>
          {value && <AppText variant="meta" color={active ? 'primary' : 'muted'} numberOfLines={2}>{value}</AppText>}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', marginHorizontal: spacing.md, padding: spacing.xxs,
    gap: spacing.xxs, borderRadius: layout.radius.card,
  },
  control: {
    flex: 1, minWidth: 0, justifyContent: 'center', minHeight: layout.touchTarget.minHeight,
    borderRadius: layout.radius.card,
    paddingHorizontal: spacing.xs, paddingVertical: spacing.xs,
  },
  filters: { flex: 0, flexShrink: 1, minWidth: layout.touchTarget.minWidth, maxWidth: '40%', alignItems: 'center' },
  pressed: { opacity: 0.75 },
});
