import { IconButton } from '@/components/ui/IconButton';

import { useMenu } from '@/components/ui/SideMenu';

import { useTheme, useThemedStyles } from '@/theme/useTheme';

import type { ThemeColors } from '@/theme/colors';
import type { ElevationTokens } from '@/theme/elevation';

import { memo, useState } from 'react';

import { View, StyleSheet, Pressable } from 'react-native';
import * as Haptics from 'expo-haptics';

import { Ionicons } from '@expo/vector-icons';

import { AppText } from '@/components/ui/AppText';

import { CitySearch } from '@/components/ui/CitySearch';

import { layout, spacing } from '@/theme';

import { PlaceSelector } from '@/features/places/PlaceSelector';

import type { RadiusMeters } from '@/features/places/types';

import { fontSizes } from '@/theme/typography';


import type { TerritoryLayer } from '@/features/territory/selectors';


export type { TerritoryLayer };

export interface TerritoryFilterBarProps {
  search: string;
  searchFocusRequest?: string;
  onSearchChange: (value: string) => void;
  onOpenFilters: () => void;
  filtersOpen: boolean;
  filterCount: number;
  bairroOptions: string[];
  neighborhood: string;
  neighborhoodId?: string;
  onNeighborhoodChange: (value: string) => void;
  serviceType: string;
  serviceTypeOptions: { value: string; label: string }[];
  onServiceTypeChange: (value: string) => void;
  period: string;
  periodOptions: { value: string; label: string }[];
  onPeriodChange: (value: string) => void;
  status: string;
  statusOptions: { value: string; label: string }[];
  onStatusChange: (value: string) => void;
  layers: TerritoryLayer[];
  onLayersChange: (layers: TerritoryLayer[]) => void;
  startDate?: string;
  endDate?: string;
  totalCalls: number;
  officialCallsStatus: {
    isLoading: boolean;
    error: unknown;
    displayedCount: number;
    total: number | null;
    territoryConfirmed?: boolean;
    sourceState?: string;
  };
  padded?: boolean;
  showMenu?: boolean;
  radiusMeters?: RadiusMeters;
  onRadiusChange?: (radius: RadiusMeters) => void;
  radiusLabel?: string;
  areaOnly?: boolean;
  onClearAreaOnly?: () => void;
  macroTheme?: string;
  onMacroThemeChange?: (value: string) => void;
  onResetFilters?: () => void;
}

function TerritoryFilterBarComponent({
  search,
  searchFocusRequest,
  onSearchChange,
  onOpenFilters,
  filtersOpen,
  filterCount,
  neighborhood,
  padded = false,
  showMenu = true,
  areaOnly = false,
  onClearAreaOnly,
}: TerritoryFilterBarProps) {
  const { colors, isDark } = useTheme();
  const styles = useThemedStyles(createStyles);

  // A busca começa recolhida para o bairro caber inteiro; abre por toque ou com texto.
  const [searchOpen, setSearchOpen] = useState(false);
  const [dismissedRequest, setDismissedRequest] = useState<string>();
  const requestedSearch = Boolean(searchFocusRequest) && dismissedRequest !== searchFocusRequest;
  const searchCollapsed = !searchOpen && !search && !requestedSearch;

  const locationTrigger = (
    <PlaceSelector
      prompt={false}
      areaOnly={areaOnly}
      onClearAreaOnly={onClearAreaOnly}
      renderTrigger={({ onPress, summary, shortSummary, iconName }) => (
        <Pressable
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onPress();
          }}
          accessibilityRole="button"
          accessibilityLabel={`Área atual: ${summary}. Toque para alterar.`}
          style={({ pressed }) => [
            styles.unifiedLocationPill,
            pressed && { opacity: 0.75 },
          ]}
        >
          <View
            style={[
              styles.unifiedLocationIconBadge,
              { backgroundColor: isDark ? colors.surfaceSubdued : colors.canvas },
            ]}
          >
            <Ionicons name={iconName} size={layout.iconSize.sm} color={colors.primary} />
          </View>
          <AppText
            variant="caption"
            numberOfLines={1}
            style={styles.unifiedLocationText}
          >
            {shortSummary}
          </AppText>
          <Ionicons name="chevron-down" size={layout.iconSize.sm} color={colors.muted} />
          <View
            style={[styles.unifiedDivider, { backgroundColor: colors.dividerSubtle }]}
          />
        </Pressable>
      )}
    />
  );

  return (
    <View style={[styles.wrapper, padded && styles.paddedWrapper]}>
      {/* Linha 1: Barra Unificada de Busca (Cápsula de Local + Input + Filtros) */}
      <View style={[styles.searchRow, padded && styles.paddedSection]}>
        {showMenu && <IconButton
          icon="menu"
          variant="floating"
          accessibilityLabel="Abrir menu"
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            useMenu.getState().setOpen(true);
          }}
        />}
        <View style={styles.searchGrow}>
        <CitySearch
          floating={!padded}
          key={searchFocusRequest}
          leftElement={locationTrigger}
          searchLabel="Buscar chamado"
          searchPlaceholder="Assunto ou protocolo"
          value={search}
          onChangeText={onSearchChange}
          searchCollapsed={searchCollapsed}
          autoFocus={searchOpen || requestedSearch}
          onExpandSearch={() => setSearchOpen(true)}
          onCollapseSearch={() => {
            setSearchOpen(false);
            setDismissedRequest(searchFocusRequest);
            onSearchChange('');
          }}
          onFilters={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onOpenFilters();
          }}
          filterCount={filterCount}
          expanded={filtersOpen}
        />
        </View>
      </View>

    </View>
  );
}

export const TerritoryFilterBar = memo(TerritoryFilterBarComponent);

const createStyles = (colors: ThemeColors, elevation?: ElevationTokens) =>
  StyleSheet.create({
    searchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    searchGrow: { flex: 1 },
    wrapper: {
      gap: 0,
    },
    paddedWrapper: {
      paddingBottom: spacing.xs,
      backgroundColor: colors.canvas,
      zIndex: 10,
    },
    paddedSection: {
      paddingHorizontal: spacing.md,
    },
    unifiedLocationPill: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 44,
      paddingLeft: 4,
      paddingRight: 6,
      gap: 4,
    },
    unifiedLocationIconBadge: {
      width: 24,
      height: 24,
      borderRadius: layout.radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    unifiedLocationText: {
      fontSize: fontSizes.meta,
      fontWeight: '600',
      color: colors.ink,
      flexShrink: 1,
    },
    unifiedDivider: {
      width: 1,
      height: 20,
      marginLeft: 'auto',
    },
    activeFilterPill: {
      flexDirection: 'row',
      alignItems: 'center',
      flexShrink: 0,
      gap: 4,
      minHeight: 36,
      paddingHorizontal: spacing.sm,
      borderRadius: layout.radius.compact,
      backgroundColor: colors.surfaceRaised,
      ...elevation?.subtle,
    },
    activeFilterText: {
      fontWeight: '600',
      fontSize: fontSizes.caption,
      color: colors.ink,
    },
  });

export { TerritoryFilterModal, type TerritoryFilterModalProps } from './TerritoryFilterModal';
