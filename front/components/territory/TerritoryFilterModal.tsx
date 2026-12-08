import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { AppButton } from '@/components/ui/AppButton';
import { AppSelect } from '@/components/ui/AppSelect';
import { Chip } from '@/components/ui/Chip';
import { SectionHeader } from '@/components/ui/SectionHeader';
import {
  AppBottomSheetModal,
  BottomSheetFooter,
  BottomSheetScrollView,
  type BottomSheetFooterProps,
} from '@/components/ui/AppBottomSheetModal';
import { CIVIC_MACRO_THEMES, matchesMacroTheme } from '@/features/city/officialCategoryThemes';
import { MapAreaFilterFields } from '@/features/location/MapAreaFilterFields';
import { RadiusControl } from '@/features/location/RadiusControl';
import { clearedFilters, filterAreaLabel, FILTER_STATUS_OPTIONS, type FilterDraft, type FilterLocation } from '@/features/territory/filterDraft';
import { layout, spacing, useTheme, useThemedStyles } from '@/theme';
import { createStyles } from './TerritoryFilterModal.styles';

export interface TerritoryFilterModalProps {
  initial: FilterDraft;
  canUseViewport: boolean;
  onClose: () => void;
  onApply: (draft: FilterDraft, location?: FilterLocation, reselectViewport?: boolean) => void;
  onLocate: () => Promise<FilterLocation | null>;
  locationError: string | null;
  serviceTypeOptions: { value: string; label: string }[];
  periodOptions: { value: string; label: string }[];
}

/** Montado a cada abertura. Nenhuma escolha do painel altera a busca até confirmar. */
export function TerritoryFilterModal({
  initial, canUseViewport, onClose, onApply, onLocate, locationError,
  serviceTypeOptions, periodOptions,
}: TerritoryFilterModalProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(initial);
  const [reselectViewport, setReselectViewport] = useState(false);
  const [showArea, setShowArea] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [applying, setApplying] = useState(false);
  const [failedLocation, setFailedLocation] = useState(false);
  const request = useRef(0);
  const locating = useRef(false);
  const { area, macroTheme, serviceType, status, period } = draft;
  useEffect(() => () => { request.current += 1; }, []);

  const close = useCallback(() => {
    request.current += 1;
    Keyboard.dismiss();
    onClose();
  }, [onClose]);

  const apply = useCallback(async () => {
    if (locating.current) return;
    if (area.kind !== 'radius' || initial.area.kind === 'radius') {
      if (area.kind === 'viewport' && reselectViewport) onApply(draft, undefined, true);
      else onApply(draft);
      return;
    }
    const attempt = ++request.current;
    locating.current = true;
    setApplying(true);
    setFailedLocation(false);
    const location = await onLocate();
    if (request.current !== attempt) return;
    locating.current = false;
    setApplying(false);
    if (location) onApply(draft, location);
    else setFailedLocation(true);
  }, [area.kind, draft, initial.area.kind, onApply, onLocate, reselectViewport]);

  const filteredServiceOptions = useMemo(() => {
    if (macroTheme === 'all') return serviceTypeOptions;
    const matches = serviceTypeOptions.filter(
      (option) => option.value !== 'all' && matchesMacroTheme(option.value, null, macroTheme),
    );
    return [{ value: 'all', label: 'Todos os tipos' }, ...matches];
  }, [macroTheme, serviceTypeOptions]);

  const renderFooter = useCallback((props: BottomSheetFooterProps) => (
    <BottomSheetFooter {...props}>
      <View style={[styles.modalFooter, { paddingBottom: insets.bottom + layout.tabBar.bottomGap }]}>
        <AppButton title="Limpar filtros" accessibilityLabel="Limpar todos os filtros" variant="quiet"
          disabled={applying} onPress={() => { setDraft(clearedFilters); setFailedLocation(false); }} />
        <AppButton title="Ver chamados" loading={applying} disabled={applying}
          style={styles.confirmButton} onPress={() => { void apply(); }} />
      </View>
    </BottomSheetFooter>
  ), [apply, applying, insets.bottom, styles]);

  return (
    <AppBottomSheetModal
      visible
      onClose={close}
      title={showArea ? 'Onde buscar?' : 'Filtros'}
      snapPoints={[showArea || showMore || area.kind === 'radius' ? '85%' : '64%']}
      keyboardBlurBehavior="restore"
      footerComponent={showArea ? undefined : renderFooter}
    >
      <BottomSheetScrollView
        key={showArea ? 'area' : 'filters'}
        style={styles.filterModalScroll}
        enableFooterMarginAdjustment={!showArea}
        contentContainerStyle={[styles.filterModalBody, { paddingBottom: showArea ? insets.bottom + spacing.md : spacing.md }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator
        pointerEvents={applying ? 'none' : 'auto'}
      >
        {showArea ? (
          <View style={styles.filterFormContainer}>
            <AppButton title="Voltar aos filtros" variant="quiet" onPress={() => { Keyboard.dismiss(); setShowArea(false); }} />
            <MapAreaFilterFields
              area={area}
              canUseViewport={canUseViewport}
              onChange={(nextArea) => {
                Keyboard.dismiss();
                setDraft((current) => ({ ...current, area: nextArea }));
                setReselectViewport(nextArea.kind === 'viewport');
                setFailedLocation(false);
                setShowArea(false);
              }}
            />
          </View>
        ) : (
          <View style={styles.filterFormContainer}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Área. ${filterAreaLabel(area)}`}
              onPress={() => setShowArea(true)}
              style={styles.disclosureRow}
            >
              <AppText variant="label">Área</AppText>
              <AppText variant="meta" color="muted" style={styles.areaValue}>{filterAreaLabel(area)}</AppText>
              <Ionicons name="chevron-forward" size={layout.iconSize.sm} color={colors.muted} />
            </Pressable>
            {area.kind === 'radius' && (
              <RadiusControl value={area.radiusMeters}
                onChange={(radiusMeters) => setDraft((current) => ({ ...current, area: { kind: 'radius', radiusMeters } }))} />
            )}
            {area.kind === 'radius' && failedLocation && (
              <AppText color="risk" accessibilityRole="alert">
                {locationError || 'Não conseguimos obter sua localização. Tente de novo ou escolha um bairro.'}
              </AppText>
            )}
            <View style={styles.filterSection}>
              <SectionHeader title="Situação do chamado" />
              <View style={styles.segmentContainer}>
                {FILTER_STATUS_OPTIONS.map((option) => (
                  <Pressable key={option.value} accessibilityRole="button"
                    accessibilityState={{ selected: option.value === status }}
                    style={[styles.segmentButton, option.value === status && styles.segmentButtonActive]}
                    onPress={() => setDraft((current) => ({ ...current, status: option.value }))}>
                    <AppText variant="caption" style={[styles.segmentText, option.value === status && styles.segmentTextActive]}>
                      {option.label}
                    </AppText>
                  </Pressable>
                ))}
              </View>
            </View>
            <View style={styles.filterSection}>
              <SectionHeader title="Categoria" />
              <AppSelect label="Categoria" placeholder="Buscar categoria…" defaultValue="all"
                options={CIVIC_MACRO_THEMES.map((theme) => ({ value: theme.id, label: theme.id === 'all' ? 'Todas' : theme.label }))}
                value={macroTheme}
                onChange={(value) => setDraft((current) => ({
                  ...current,
                  macroTheme: value,
                  serviceType: value === 'all' || matchesMacroTheme(current.serviceType, null, value)
                    ? current.serviceType : 'all',
                }))}
              />
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Mais filtros"
              accessibilityState={{ expanded: showMore }} style={styles.disclosureRow}
              onPress={() => setShowMore(!showMore)}>
              <AppText variant="label" style={styles.disclosureLabel}>Mais filtros</AppText>
              <Ionicons name={showMore ? 'chevron-up' : 'chevron-down'} size={layout.iconSize.sm} color={colors.muted} />
            </Pressable>
            {showMore && (
              <>
                <View style={styles.filterSection}>
                  <SectionHeader title="Quando foi aberto" />
                  <View style={styles.periodTrack}>
                    {periodOptions.map((option) => (
                      <Chip key={option.value} label={option.label} selected={period === option.value}
                        onPress={() => setDraft((current) => ({ ...current, period: option.value }))} />
                    ))}
                  </View>
                </View>
                <View style={styles.filterSection}>
                  <SectionHeader title="Tipo de serviço" />
                  <AppSelect label="Tipo de serviço 1746" placeholder="Buscar tipo de serviço…" defaultValue="all"
                    options={filteredServiceOptions} value={serviceType}
                    onChange={(value) => setDraft((current) => ({ ...current, serviceType: value }))} />
                </View>
              </>
            )}
          </View>
        )}
      </BottomSheetScrollView>
    </AppBottomSheetModal>
  );
}
