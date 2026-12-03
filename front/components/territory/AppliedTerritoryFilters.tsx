import { Pressable, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { CIVIC_MACRO_THEMES } from '@/features/city/officialCategoryThemes';
import { filterAreaLabel, FILTER_STATUS_OPTIONS, type FilterDraft } from '@/features/territory/filterDraft';
import { TERRITORY_PERIOD_OPTIONS } from '@/features/territory/selectors';
import { layout, spacing, useTheme } from '@/theme';

/** Categorias com atalho na fileira do topo, na ordem em que aparecem. */
export const QUICK_THEME_IDS = ['lighting', 'road', 'cleaning', 'drainage'] as const;

export type QuickFilters = {
  /** Liga ou desliga "Perto de mim" (1 km da posição atual). */
  onToggleNearby: () => void;
  nearbyBusy?: boolean;
  /** Liga a categoria ou volta para todas quando ela já está ligada. */
  onToggleTheme: (id: string) => void;
};

export function AppliedTerritoryFilters({ filters, onRemove, onOpenFilters, quick }: {
  filters: FilterDraft;
  onRemove: (key: keyof FilterDraft) => void;
  /** Mostra o chip Filtros no início da fileira, visível mesmo sem filtro aplicado. */
  onOpenFilters?: () => void;
  /** Atalhos de um toque depois dos filtros aplicados. */
  quick?: QuickFilters;
}) {
  const { colors, elevation } = useTheme();
  const { width } = useWindowDimensions();
  const nearbyOn = filters.area.kind === 'radius';
  const quickTheme = (QUICK_THEME_IDS as readonly string[]).includes(filters.macroTheme);
  const labels: [keyof FilterDraft, string | null][] = [
    ['area', filters.area.kind === 'municipality' || (quick && nearbyOn) ? null : filterAreaLabel(filters.area)],
    ['status', filters.status === 'all' ? null : FILTER_STATUS_OPTIONS.find((o) => o.value === filters.status)?.label ?? filters.status],
    ['macroTheme', quick && quickTheme ? null : CIVIC_MACRO_THEMES.find((o) => o.id === filters.macroTheme && o.id !== 'all')?.label ?? null],
    ['period', filters.period === 'all' ? null : TERRITORY_PERIOD_OPTIONS.find((o) => o.value === filters.period)?.label ?? 'Período personalizado'],
    ['serviceType', filters.serviceType === 'all' ? null : filters.serviceType],
  ];
  // Mesma sombra dos demais controles flutuantes sobre o mapa.
  const chipStyle = (selected: boolean) => [styles.chip, elevation.floating, {
    backgroundColor: selected ? colors.primaryContainer : colors.surfaceFloating,
    borderColor: selected ? colors.primary : colors.divider,
  }];
  const quickChip = (key: string, label: string, selected: boolean, onPress: () => void, busy = false) => (
    <Pressable key={key} accessibilityRole="button" accessibilityLabel={`Filtro rápido ${label}`}
      accessibilityState={{ selected, busy, disabled: busy }} disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [chipStyle(selected), (pressed || busy) && styles.pressed]}>
      {selected ? <Ionicons name="checkmark" size={layout.iconSize.sm} color={colors.primary} /> : null}
      <AppText variant="meta" numberOfLines={1} color={selected ? colors.primary : colors.ink}>{label}</AppText>
    </Pressable>
  );
  return (
    <ScrollView horizontal keyboardShouldPersistTaps="always" showsHorizontalScrollIndicator={false}
      style={styles.scroll} contentContainerStyle={styles.row}>
      {onOpenFilters ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Filtros de chamados"
          onPress={onOpenFilters}
          style={({ pressed }) => [chipStyle(false), pressed && styles.pressed]}>
          <Ionicons name="options-outline" size={layout.iconSize.sm} color={colors.ink} />
          <AppText variant="meta" numberOfLines={1} color={colors.ink}>Filtros</AppText>
        </Pressable>
      ) : null}
      {labels.map(([key, label]) => label && (
        <Pressable key={key} accessibilityRole="button" accessibilityLabel={`Remover filtro ${label}`}
          onPress={() => onRemove(key)}
          style={({ pressed }) => [chipStyle(false), { maxWidth: width - spacing.md * 2 }, pressed && styles.pressed]}>
          <AppText variant="meta" numberOfLines={1} style={styles.label} color={colors.primary}>{label}</AppText>
          <Ionicons name="close" size={layout.iconSize.sm} color={colors.primary} />
        </Pressable>
      ))}
      {quick ? (
        <>
          {quickChip('nearby', nearbyOn ? filterAreaLabel(filters.area) : 'Perto de mim', nearbyOn, quick.onToggleNearby, quick.nearbyBusy)}
          {QUICK_THEME_IDS.map((id) => {
            const theme = CIVIC_MACRO_THEMES.find((o) => o.id === id);
            return theme ? quickChip(id, theme.label, filters.macroTheme === id, () => quick.onToggleTheme(id)) : null;
          })}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Sem flexGrow, a fileira não estica quando a tela abaixo dela está vazia. A folga
  // vertical (compensada pela margem negativa) cobre a sombra inteira (até 24 abaixo
  // do chip); com menos, a rolagem a cortaria numa linha reta.
  scroll: { flexGrow: 0, flexShrink: 0, marginTop: -spacing.xs, marginBottom: -spacing.xxl },
  row: {
    gap: spacing.xs, paddingHorizontal: spacing.md,
    paddingTop: spacing.xs, paddingBottom: spacing.xxl, alignItems: 'center',
  },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xxs,
    minHeight: layout.touchTarget.minHeight, borderRadius: layout.radius.pill,
    borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: spacing.sm,
  },
  label: { flexShrink: 1 },
  pressed: { opacity: 0.75 },
});
