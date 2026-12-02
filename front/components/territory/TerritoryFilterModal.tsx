import { useThemedStyles } from '@/theme/useTheme';


import React, { memo, useCallback, useMemo, useState, type ReactNode } from 'react';

import { View, Pressable, useWindowDimensions } from 'react-native';
import * as Haptics from 'expo-haptics';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { AppButton } from '@/components/ui/AppButton';
import { Chip } from '@/components/ui/Chip';
import { SectionHeader } from '@/components/ui/SectionHeader';

import { AppSelect } from '@/components/ui/AppSelect';

import {
  AppBottomSheetModal,
  BottomSheetFooter,
  BottomSheetScrollView,
  type BottomSheetFooterProps,
} from '@/components/ui/AppBottomSheetModal';

import { spacing } from '@/theme';


import { CIVIC_MACRO_THEMES, matchesMacroTheme } from '@/features/city/officialCategoryThemes';



import { CLOSED_STATUS, OPEN_STATUS } from '@/features/city/callStatus';

import { createStyles } from './TerritoryFilterModal.styles';



export interface TerritoryFilterModalProps {
  visible: boolean;
  onClose: () => void;
  onReset: () => void;
  area?: ReactNode;
  applying?: boolean;
  onApply?: () => void;
  macroTheme: string;
  onMacroThemeChange: (value: string) => void;
  serviceType: string;
  serviceTypeOptions: { value: string; label: string }[];
  onServiceTypeChange: (value: string) => void;
  status: string;
  onStatusChange: (value: string) => void;
  period: string;
  periodOptions: { value: string; label: string }[];
  onPeriodChange: (value: string) => void;
}

function TerritoryFilterModalComponent({
  visible,
  onClose,
  onReset,
  area,
  applying,
  onApply,
  macroTheme,
  onMacroThemeChange,
  serviceType,
  serviceTypeOptions,
  onServiceTypeChange,
  status,
  onStatusChange,
  period,
  periodOptions,
  onPeriodChange,
}: TerritoryFilterModalProps) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [headerHeight, setHeaderHeight] = useState(0);
  const [bodyHeight, setBodyHeight] = useState(0);
  const [footerHeight, setFooterHeight] = useState(0);

  const filteredServiceOptions = useMemo(() => {
    if (macroTheme === 'all') return serviceTypeOptions;
    const matches = serviceTypeOptions.filter(
      (opt) => opt.value !== 'all' && matchesMacroTheme(opt.value, null, macroTheme),
    );
    const themeLabel = CIVIC_MACRO_THEMES.find((t) => t.id === macroTheme)?.label || 'este tema';
    return [
      { value: 'all', label: `Todos de ${themeLabel}` },
      ...matches,
    ];
  }, [macroTheme, serviceTypeOptions]);

  const renderFooter = useCallback((props: BottomSheetFooterProps) => (
    <BottomSheetFooter {...props}>
      <View style={[styles.modalFooter, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}
        onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}>
          <AppButton
            title="Limpar filtros"
            variant="quiet"
            accessibilityLabel="Limpar todos os filtros"
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onReset();
            }}
          />

          <AppButton
            title="Ver chamados"
            loading={applying}
            disabled={applying}
            style={styles.confirmButton}
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              (onApply ?? onClose)();
            }}
          />
        </View>
    </BottomSheetFooter>
  ), [applying, insets.bottom, onApply, onClose, onReset, styles]);

  // The shared handle has 20 points of padding, a 6-point inset and a 4-point indicator.
  const measuredHeight = headerHeight + bodyHeight + 30;
  const snapPoint = headerHeight && bodyHeight && footerHeight
    ? Math.ceil(Math.min(windowHeight - insets.top - spacing.sm, measuredHeight))
    : '85%';

  return (
    <AppBottomSheetModal
      visible={visible}
      onClose={onClose}
      title="Filtros de chamados"
      snapPoints={[snapPoint]}
      onHeaderHeightChange={setHeaderHeight}
      footerComponent={renderFooter}
    >
      <BottomSheetScrollView
        style={styles.filterModalScroll}
        contentContainerStyle={[
          styles.filterModalBody,
          { paddingBottom: footerHeight + spacing.md },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={true}
        onContentSizeChange={(_, height) => setBodyHeight(height)}
      >
        <View style={styles.filterFormContainer}>
            {area && <View style={styles.filterSection}>{area}</View>}
            {/* Seção 3: Situação */}
            <View style={styles.filterSection}>
              <SectionHeader title="Situação do chamado" />
              <View style={styles.segmentContainer}>
                {[
                  { value: 'all', label: 'Todos' },
                  { value: OPEN_STATUS, label: 'Abertos' },
                  { value: CLOSED_STATUS, label: 'Encerrados' },
                ].map((opt) => {
                  const isSelected = status === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      onPress={() => {
                        void Haptics.impactAsync(
                          Haptics.ImpactFeedbackStyle.Light,
                        );
                        onStatusChange(opt.value);
                      }}
                      style={[
                        styles.segmentButton,
                        isSelected && styles.segmentButtonActive,
                      ]}
                    >
                      <AppText
                        variant="caption"
                        style={[
                          styles.segmentText,
                          isSelected && styles.segmentTextActive,
                        ]}
                      >
                        {opt.label}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>


            {/* Seção 1: Macro-temas Cívicos */}
            <View style={styles.filterSection}>
              <SectionHeader title="Categoria" />

              <AppSelect
                label="Categoria"
                placeholder="Buscar categoria…"
                defaultValue="all"
                options={CIVIC_MACRO_THEMES.map((theme) => ({ value: theme.id, label: theme.label }))}
                value={macroTheme}
                onChange={(value) => {
                  onMacroThemeChange(value);
                  if (value !== 'all' && !matchesMacroTheme(serviceType, null, value)) {
                    onServiceTypeChange('all');
                  }
                }}
              />
            </View>

            {/* Seção 2: Subtipo Específico */}
            <View style={styles.filterSection}>
              <SectionHeader title="Tipo de serviço" />
              <AppSelect
                label="Tipo de serviço 1746"
                placeholder="Buscar tipo de serviço…"
                defaultValue="all"
                options={filteredServiceOptions}
                value={serviceType}
                onChange={onServiceTypeChange}
              />
            </View>


            {/* Seção 4: Período */}
            <View style={styles.filterSection}>
              <SectionHeader title="Período de abertura" />
              <View style={styles.periodTrack}>
                {periodOptions.map((opt) => {
                  const isSelected = period === opt.value;
                  return (
                    <Chip
                      key={opt.value}
                      label={opt.label}
                      selected={isSelected}
                      onPress={() => {
                        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        onPeriodChange(opt.value);
                      }}
                    />
                  );
                })}
              </View>
            </View>
          </View>

      </BottomSheetScrollView>

    </AppBottomSheetModal>
  );
}

export const TerritoryFilterModal = memo(TerritoryFilterModalComponent);
