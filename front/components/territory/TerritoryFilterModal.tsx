import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Pressable, View, useWindowDimensions } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { AppButton } from '@/components/ui/AppButton';
import { AppSelect } from '@/components/ui/AppSelect';
import { Chip } from '@/components/ui/Chip';
import type { TerritoryFilterPanel } from '@/stores/territoryStore';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { OFFICIAL_SITUATION_DETAILS, OPEN_STATUS, type OfficialSituationDetail } from '@/shared/official-call-situation';
import {
  AppBottomSheetModal,
  BottomSheetFooter,
  BottomSheetScrollView,
  type BottomSheetFooterProps,
} from '@/components/ui/AppBottomSheetModal';
import { CIVIC_MACRO_THEMES, matchesMacroTheme } from '@/features/city/officialCategoryThemes';
import { MapAreaFilterFields } from '@/features/location/MapAreaFilterFields';
import { RadiusControl } from '@/features/location/RadiusControl';
import { clearedFilters, filterAreaLabel, FILTER_STATUS_OPTIONS, type FilterArea, type FilterDraft, type FilterLocation } from '@/features/territory/filterDraft';
import { layout, spacing, useTheme, useThemedStyles } from '@/theme';
import { createStyles } from './TerritoryFilterModal.styles';

export interface TerritoryFilterModalProps {
  initial: FilterDraft;
  panel?: TerritoryFilterPanel;
  canUseViewport: boolean;
  onClose: () => void;
  onApply: (draft: FilterDraft, location?: FilterLocation, reselectViewport?: boolean) => void;
  onLocate: () => Promise<FilterLocation | null>;
  locationError: string | null;
  situationDetails?: readonly OfficialSituationDetail[];
  serviceTypeOptions: { value: string; label: string }[];
  periodOptions: { value: string; label: string }[];
}

export function TerritoryFilterModal({
  initial, panel = 'filters', canUseViewport, onClose, onApply, onLocate, locationError,
  serviceTypeOptions, periodOptions, situationDetails,
}: TerritoryFilterModalProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(initial);
  const [reselectViewport, setReselectViewport] = useState(false);
  const [editingArea, setEditingArea] = useState(false);
  const showArea = panel === 'area' || editingArea;
  const showCategory = panel === 'category';
  const { height: windowHeight } = useWindowDimensions();
  const showForm = !showArea && !showCategory;
  const [headerHeight, setHeaderHeight] = useState<number>(layout.touchTarget.minHeight + spacing.sm);
  const [footerHeight, setFooterHeight] = useState<number>(layout.touchTarget.minHeight + spacing.lg + insets.bottom);
  const snapPoint = Math.round(windowHeight * (showCategory ? 0.72 : 0.82));
  const scrollHeight = Math.max(1, snapPoint - headerHeight - spacing.xxl - (showForm ? footerHeight : insets.bottom));
  const [showMore, setShowMore] = useState(false);
  const [applying, setApplying] = useState(false);
  const [failedLocation, setFailedLocation] = useState(false);
  const request = useRef(0);
  const locating = useRef(false);
  const { area, macroTheme, serviceType, status, statusDetail, period } = draft;
  const detailOptions = OFFICIAL_SITUATION_DETAILS.filter(
    (option) => option.situation === status && situationDetails?.includes(option.id),
  );
  const isOpen = status === OPEN_STATUS;
  const FormScroll = showArea ? BottomSheetScrollView : ScrollView;
  useEffect(() => () => { request.current += 1; }, []);

  const close = useCallback(() => {
    request.current += 1;
    Keyboard.dismiss();
    onClose();
  }, [onClose]);

  const apply = useCallback(async (nextDraft: FilterDraft, selectViewport = false) => {
    const { area: nextArea } = nextDraft;
    if (locating.current) return;
    if (nextArea.kind !== 'radius' || (panel === 'filters' && initial.area.kind === 'radius')) {
      if (nextArea.kind === 'viewport' && selectViewport) onApply(nextDraft, undefined, true);
      else onApply(nextDraft);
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
    if (location) onApply(nextDraft, location);
    else setFailedLocation(true);
  }, [initial.area.kind, onApply, onLocate, panel]);

  const selectArea = (nextArea: FilterArea) => {
    Keyboard.dismiss();
    if (panel === 'area') {
      void apply({ ...initial, area: nextArea }, nextArea.kind === 'viewport');
      return;
    }
    setDraft((current) => ({ ...current, area: nextArea }));
    setReselectViewport(nextArea.kind === 'viewport');
    setFailedLocation(false);
    setEditingArea(false);
  };

  const selectCategory = (value: string) => {
    const nextDraft = {
      ...draft,
      macroTheme: value,
      serviceType: value === 'all' || matchesMacroTheme(draft.serviceType, null, value)
        ? draft.serviceType : 'all',
    };
    if (showCategory) onApply(nextDraft);
    else setDraft(nextDraft);
  };

  const locationWarning = failedLocation && (
    <AppText color="risk" accessibilityRole="alert">
      {locationError || 'Não conseguimos obter sua localização. Tente de novo ou escolha um bairro.'}
    </AppText>
  );

  const filteredServiceOptions = useMemo(() => {
    if (macroTheme === 'all') return serviceTypeOptions;
    const matches = serviceTypeOptions.filter(
      (option) => option.value !== 'all' && matchesMacroTheme(option.value, null, macroTheme),
    );
    return [{ value: 'all', label: 'Todos os tipos' }, ...matches];
  }, [macroTheme, serviceTypeOptions]);

  const renderFooter = useCallback((props: BottomSheetFooterProps) => (
    <BottomSheetFooter {...props}>
      <View onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}
        style={[styles.modalFooter, { paddingBottom: insets.bottom + layout.tabBar.bottomGap }]}>
        <AppButton title="Limpar filtros" accessibilityLabel="Limpar todos os filtros" variant="quiet"
          disabled={applying} onPress={() => { setDraft(clearedFilters); setReselectViewport(false); setFailedLocation(false); }} />
        <AppButton title="Ver chamados" loading={applying} disabled={applying}
          style={styles.confirmButton} onPress={() => { void apply(draft, reselectViewport); }} />
      </View>
    </BottomSheetFooter>
  ), [apply, applying, draft, insets.bottom, reselectViewport, styles]);

  return (
    <AppBottomSheetModal
      visible
      onClose={close}
      title={showArea ? 'Onde buscar?' : showCategory ? 'Categoria' : 'Filtros'}
      snapPoints={[showArea ? '85%' : snapPoint]}
      onHeaderHeightChange={showArea ? undefined : setHeaderHeight}
      enableContentPanningGesture={showArea}
      keyboardBehavior={showArea ? 'fillParent' : undefined}
      keyboardBlurBehavior="restore"
      footerComponent={showForm ? renderFooter : undefined}
    >
      {showCategory ? (
        <ScrollView
          testID="territory-category-options"
          style={{ maxHeight: scrollHeight }}
          showsVerticalScrollIndicator
          contentContainerStyle={[styles.filterModalBody, styles.filterFormContainer, { paddingBottom: spacing.md }]}
        >
          {CIVIC_MACRO_THEMES.map((theme) => (
            <Pressable key={theme.id} accessibilityRole="button"
              accessibilityState={{ selected: macroTheme === theme.id }}
              style={styles.disclosureRow} onPress={() => selectCategory(theme.id)}>
              <AppText variant="label" style={styles.disclosureLabel}>
                {theme.id === 'all' ? 'Todas' : theme.label}
              </AppText>
              {macroTheme === theme.id && <Ionicons name="checkmark" size={layout.iconSize.sm} color={colors.primary} />}
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <FormScroll
          key={showArea ? 'area' : panel}
          style={showArea ? styles.filterModalScroll : { maxHeight: scrollHeight }}
          contentContainerStyle={[styles.filterModalBody, { paddingBottom: !showForm ? insets.bottom + spacing.md : spacing.md }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator
          pointerEvents={applying ? 'none' : 'auto'}
        >
          {showArea ? (
            <View style={styles.filterFormContainer}>
              {editingArea && (
                <AppButton title="Voltar aos filtros" variant="quiet"
                  onPress={() => { Keyboard.dismiss(); setEditingArea(false); }} />
              )}
              {applying && <AppText accessibilityLiveRegion="polite">Buscando sua localização…</AppText>}
              {panel === 'area' && locationWarning}
              <MapAreaFilterFields area={area} canUseViewport={canUseViewport} onChange={selectArea} />
            </View>
          ) : (
            <View style={styles.filterFormContainer}>
              <View style={styles.filterSection}>
                <SectionHeader title="Situação do chamado" />
                <View style={styles.segmentContainer}>
                  {FILTER_STATUS_OPTIONS.map((option) => (
                    <Pressable key={option.value} accessibilityRole="button"
                      accessibilityState={{ selected: option.value === status }}
                      style={[styles.segmentButton, option.value === status && styles.segmentButtonActive]}
                      onPress={() => setDraft((current) => current.status === option.value
                        ? current : { ...current, status: option.value, statusDetail: null })}>
                      <AppText variant="caption" style={[styles.segmentText, option.value === status && styles.segmentTextActive]}>
                        {option.label}
                      </AppText>
                    </Pressable>
                  ))}
                </View>
                {detailOptions.length > 0 && (
                  <View style={styles.statusDetails}>
                    <SectionHeader title={isOpen ? 'Etapa no 1746' : 'Desfecho no 1746'} />
                    <View style={styles.periodTrack}>
                      <Chip label={isOpen ? 'Qualquer etapa' : 'Qualquer desfecho'} selected={statusDetail === null}
                        onPress={() => setDraft((current) => ({ ...current, statusDetail: null }))} />
                      {detailOptions.map((option) => (
                        <Chip key={option.id} label={option.label} selected={statusDetail === option.id}
                          onPress={() => setDraft((current) => ({ ...current, statusDetail: option.id }))} />
                      ))}
                    </View>
                  </View>
                )}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Área. ${filterAreaLabel(area)}`}
                onPress={() => setEditingArea(true)}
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
              {area.kind === 'radius' && locationWarning}
              <View style={styles.filterSection}>
                <SectionHeader title="Categoria" />
                <AppSelect label="Categoria" placeholder="Buscar categoria…" defaultValue="all"
                  options={CIVIC_MACRO_THEMES.map((theme) => ({ value: theme.id, label: theme.id === 'all' ? 'Todas' : theme.label }))}
                  value={macroTheme}
                  onChange={selectCategory}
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
        </FormScroll>
      )}
    </AppBottomSheetModal>
  );
}
