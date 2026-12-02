import React, { useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { AppText } from '@/components/ui/AppText';
import { AppBottomSheetModal, BottomSheetScrollView } from '@/components/ui/AppBottomSheetModal';
import { ListRow } from '@/components/ui/ListRow';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Surface } from '@/components/ui/Surface';
import { NeighborhoodPicker } from '@/features/city/NeighborhoodPicker';
import { useMapAreaStore } from '@/stores/mapAreaStore';
import { useDeviceLocation } from './useDeviceLocation';
import { RadiusControl } from './RadiusControl';
import { spacing } from '@/theme';

const noNeighborhoodFallback: string[] = [];

export function MapAreaSheet({ open, onClose, summary, areaOnly, onClearAreaOnly }: {
  open: boolean;
  onClose: () => void;
  summary: string;
  areaOnly: boolean;
  onClearAreaOnly?: () => void;
}) {
  const selection = useMapAreaStore((state) => state.selection);
  const { selectNeighborhood, setRadius } = useMapAreaStore.getState();
  const device = useDeviceLocation();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [headerHeight, setHeaderHeight] = useState(0);
  const [bodyHeight, setBodyHeight] = useState(0);
  const snapPoint = headerHeight && bodyHeight
    ? Math.ceil(Math.min(windowHeight - insets.top - spacing.sm, headerHeight + bodyHeight + 30))
    : '75%';

  const choose = (action?: () => void) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onClearAreaOnly?.();
    action?.();
    onClose();
  };
  const currentLocation = selection.kind === 'radius';
  const neighborhood = selection.kind === 'radius' ? selection.neighborhood : undefined;

  return (
    <AppBottomSheetModal
      visible={open}
      onClose={onClose}
      title="Trocar área"
      snapPoints={[snapPoint]}
      onHeaderHeightChange={setHeaderHeight}
    >
      <BottomSheetScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={(_, height) => setBodyHeight(height)}
      >
        <View style={styles.section}>
          <SectionHeader title="Bairro" />
          <NeighborhoodPicker
            options={noNeighborhoodFallback}
            value={selection.kind === 'neighborhood' ? selection.name : ''}
            triggerLabel="Buscar bairro"
            onChange={(name) => choose(() => {
              selectNeighborhood(name);
            })}
          />
          <AppText variant="caption" color="muted">
            Área em uso · {summary}
          </AppText>
        </View>

        <View style={styles.section}>
          <SectionHeader title="Outras áreas" />
          <Surface padded={false} tone="recessed" elevation="recessed" clipContent>
            {areaOnly && onClearAreaOnly && (
              <ListRow title="Voltar à área escolhida" onPress={() => choose()} />
            )}
            <ListRow
              title={device.busy ? 'Buscando localização…' : currentLocation ? 'Atualizar minha localização' : 'Usar minha localização'}
              onPress={device.busy ? undefined : () => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                void device.captureLocation().then((location) => {
                  if (location) {
                    onClearAreaOnly?.();
                    onClose();
                  }
                });
              }}
            />
            <ListRow title="Rio de Janeiro inteiro" onPress={() => choose(() => { selectNeighborhood(''); })} />
            {neighborhood && (
              <ListRow title={`Ver todo o bairro ${neighborhood.name}`} onPress={() => choose(() => {
                selectNeighborhood(neighborhood.name, neighborhood.id);
              })} />
            )}
          </Surface>
          {device.error && <AppText color="risk" accessibilityRole="alert">{device.error}</AppText>}
        </View>

        {selection.kind === 'radius' && (
          <View style={styles.section}>
            <SectionHeader title="Até onde olhar" />
            <RadiusControl value={selection.radiusMeters} onChange={(radius) => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onClearAreaOnly?.();
              setRadius(radius);
            }} />
          </View>
        )}

      </BottomSheetScrollView>
    </AppBottomSheetModal>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.contentPadding, paddingTop: spacing.xs, gap: spacing.lg },
  section: { gap: spacing.xs },
});
