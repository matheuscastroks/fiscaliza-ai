import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { Easing, FadeInDown, FadeInLeft, FadeOutDown, FadeOutLeft, LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { AppText } from '@/components/ui/AppText';
import type { IconName } from '@/components/ui/IconButton';
import type { mapAreaFeedback } from '@/features/territory/mapAreaSearch';
import { layout, spacing, useTheme } from '@/theme';
import { motion } from '@/theme/motion';
import { MapAreaSearchControl } from './MapAreaSearchControl';

const settle = Easing.bezier(...motion.settle);
const resize = LinearTransition.duration(motion.disclosureDuration).easing(settle).reduceMotion(ReduceMotion.System);
const reveal = FadeInLeft.duration(motion.disclosureDuration).easing(settle).reduceMotion(ReduceMotion.System);
const dismiss = FadeOutLeft.duration(motion.toastExitDuration).easing(settle).reduceMotion(ReduceMotion.System);
const openDock = FadeInDown.duration(motion.disclosureDuration).easing(settle).reduceMotion(ReduceMotion.System);
const closeDock = FadeOutDown.duration(motion.toastExitDuration).easing(settle).reduceMotion(ReduceMotion.System);

export function TerritoryMapActions({
  bottom, summary, hint, ready, loading, updatingMap, feedback, onOpenList, onSearchArea, onRetry, onIncludeClosed,
}: {
  bottom: number;
  summary: string;
  hint?: string;
  ready: boolean;
  loading: boolean;
  updatingMap: boolean;
  feedback: ReturnType<typeof mapAreaFeedback>;
  onOpenList: () => void;
  onSearchArea: () => void;
  onRetry: () => void;
  onIncludeClosed?: () => void;
}) {
  const { colors, elevation } = useTheme();
  const showAreaAction = feedback === 'search' || feedback === 'retry';

  return (
    <Animated.View entering={reveal} exiting={dismiss} pointerEvents="box-none" style={[styles.actions, { bottom }]}>
      {updatingMap && !feedback && (
        <Animated.View entering={reveal} exiting={dismiss} accessibilityLiveRegion="polite"
          style={[styles.feedback, { backgroundColor: colors.floatingInk }]}>
          <ActivityIndicator size="small" color={colors.onFloatingInk} />
          <AppText variant="caption" color={colors.onFloatingInk}>Atualizando mapa…</AppText>
        </Animated.View>
      )}
      {feedback && !showAreaAction && !onIncludeClosed && (
        <Animated.View entering={reveal} exiting={dismiss}>
          <MapAreaSearchControl feedback={feedback} onSearch={onSearchArea} onRetry={onRetry} />
        </Animated.View>
      )}
      <View pointerEvents="box-none" style={styles.actionsRow}>
        <Animated.View layout={resize} style={[styles.listSurface, elevation.floating, { backgroundColor: colors.surfaceFloating }]}>
          <Pressable accessibilityRole="button"
            accessibilityLabel={ready ? `Ver lista. ${summary}` : 'Ver lista'}
            accessibilityHint={hint}
            accessibilityLiveRegion="polite"
            accessibilityState={{ busy: loading }}
            onPress={onOpenList}
            style={({ pressed }) => [styles.listButton, ready && styles.listExpanded, pressed && styles.pressed]}>
            <Ionicons name="list" size={layout.iconSize.md} color={colors.ink} />
            {ready && (
              <Animated.View entering={reveal} exiting={dismiss} style={styles.listText}>
                <AppText variant="label">Ver lista</AppText>
                <AppText variant="caption" color="muted">{summary}</AppText>
              </Animated.View>
            )}
          </Pressable>
        </Animated.View>
        {onIncludeClosed && (
          <Animated.View entering={reveal} exiting={dismiss} style={styles.areaAction}>
            <MapAreaSearchControl feedback="include-closed" onSearch={onIncludeClosed} onRetry={onRetry} />
          </Animated.View>
        )}
        {showAreaAction && !onIncludeClosed && (
          <Animated.View layout={resize} entering={reveal} exiting={dismiss} style={styles.areaAction}>
            <MapAreaSearchControl feedback={feedback} onSearch={onSearchArea} onRetry={onRetry} />
          </Animated.View>
        )}
      </View>
    </Animated.View>
  );
}

export function TerritoryMapDock({ bottom, top, locating, showCityReset, onLocate, onReset, onZoom }: {
  bottom: number;
  top?: number;
  locating: boolean;
  showCityReset: boolean;
  onLocate: () => void;
  onReset: () => void;
  onZoom: (step: number) => void;
}) {
  const { colors, elevation } = useTheme();
  const [zoomExpanded, setZoomExpanded] = useState(false);

  const button = (label: string, icon: IconName, onPress: () => void, state?: { expanded?: boolean; busy?: boolean; disabled?: boolean }) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={state}
      disabled={state?.disabled} onPress={onPress}
      style={({ pressed }) => [styles.dockButton, pressed && styles.pressed]}>
      <Ionicons name={icon} size={layout.iconSize.md} color={state?.busy ? colors.accent : colors.ink} />
    </Pressable>
  );

  return (
    <Animated.View entering={openDock} exiting={closeDock} layout={resize} style={[
      styles.rightMapDock, top === undefined ? { bottom } : { top, flexDirection: 'row' },
      elevation.floating, { backgroundColor: colors.surfaceFloating },
    ]}>
      {button('Minha posição', 'locate', onLocate, { disabled: locating, busy: locating })}
      {showCityReset && (
        <Animated.View entering={openDock} exiting={closeDock}>
          {button('Ver a cidade toda', 'expand-outline', onReset)}
        </Animated.View>
      )}
      {zoomExpanded && (
        <Animated.View entering={openDock} exiting={closeDock} style={top === undefined ? undefined : styles.horizontal}>
          {button('Aproximar mapa', 'add', () => onZoom(1))}
          {button('Afastar mapa', 'remove', () => onZoom(-1))}
        </Animated.View>
      )}
      {button('Controles de zoom', zoomExpanded ? 'chevron-up' : 'add-circle-outline',
        () => setZoomExpanded((previous) => !previous), { expanded: zoomExpanded })}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  actions: {
    position: 'absolute', left: spacing.md, right: layout.touchTarget.minWidth + spacing.md * 2,
    alignItems: 'flex-start', gap: spacing.xs, zIndex: 40,
  },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, maxWidth: '100%' },
  areaAction: { flexShrink: 1, minWidth: layout.touchTarget.minWidth },
  listSurface: { borderRadius: layout.radius.control, flexShrink: 1, minWidth: layout.touchTarget.minWidth },
  listButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    minWidth: layout.touchTarget.minWidth, minHeight: layout.touchTarget.minHeight,
    padding: spacing.xs, gap: spacing.xs,
  },
  listExpanded: { justifyContent: 'flex-start' },
  listText: { flexShrink: 1 },
  feedback: { flexDirection: 'row', alignItems: 'center', padding: spacing.xs, gap: spacing.xs, borderRadius: layout.radius.control },
  rightMapDock: { position: 'absolute', right: spacing.md, zIndex: 40, borderRadius: layout.radius.control },
  horizontal: { flexDirection: 'row' },
  dockButton: {
    width: layout.touchTarget.minWidth, height: layout.touchTarget.minHeight,
    alignItems: 'center', justifyContent: 'center',
  },
  pressed: { opacity: 0.85 },
});
