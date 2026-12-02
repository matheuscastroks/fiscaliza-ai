import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useTheme, useThemedStyles } from '@/theme/useTheme';

import type { ThemeColors } from '@/theme/colors';
import type { ElevationTokens } from '@/theme/elevation';

import React, { useEffect, useRef, useState } from 'react';

import { View, Pressable, StyleSheet, useWindowDimensions, Keyboard, Animated, Easing } from 'react-native';
import * as Haptics from 'expo-haptics';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { router, type Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { AppText } from './AppText';
import { isMapboxAvailable } from './MapboxMapView';


import { beginMapTrace } from '@/features/territory/mapPerformance';

import { fontSizes } from '@/theme/typography';
import { layout } from '@/theme/layout';
import { motion } from '@/theme/motion';


const TAB_HEIGHT = layout.tabBar.itemHeight;
const TAB_PADDING = layout.tabBar.padding;
const TAB_GAP = 6;
const selectionEasing = Easing.bezier(...motion.settle);

export type AppTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

export type FloatingGlassTabBarProps = AppTabBarProps;

const VISIBLE = new Set([
  'TerritoryScreen',
  'FollowScreen',
  'ProfileScreen',
]);
const BAR_HEIGHT = TAB_HEIGHT + 2 * TAB_PADDING;
const SEARCH_GAP = 10;

/**
 * Barra de abas principal com cápsula sólida, ícone, rótulo e indicador deslizante.
 */
export function AppTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
}: AppTabBarProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const visibleRoutes = state.routes.filter((route) => VISIBLE.has(route.name));
  const currentRoute = state.routes[state.index];
  const currentRouteName = currentRoute?.name || 'TerritoryScreen';
  const effectiveRouteName =
    currentRouteName === 'index' ? 'TerritoryScreen' : currentRouteName;

  const tabCount = Math.max(1, visibleRoutes.length);
  // A busca é um círculo separado à direita da barra; a barra cede esse espaço.
  const maxBarWidth = Math.min(width - insets.left - insets.right - 24 - BAR_HEIGHT - SEARCH_GAP, 300);
  const tabWidth = Math.max(
    64,
    Math.floor(
      (maxBarWidth - 2 * TAB_PADDING - (tabCount - 1) * TAB_GAP) / tabCount,
    ),
  );
  const barWidth =
    tabCount * tabWidth + (tabCount - 1) * TAB_GAP + 2 * TAB_PADDING;

  const selectedIndex = Math.max(
    0,
    visibleRoutes.findIndex((route) => route.name === effectiveRouteName),
  );

  const target = selectedIndex * (tabWidth + TAB_GAP);
  const [selectionAnim] = useState(() => new Animated.Value(target));
  const previousTabWidth = useRef(tabWidth);
  const reducedMotion = useReducedMotion();


  useEffect(() => {
    const resized = previousTabWidth.current !== tabWidth;
    previousTabWidth.current = tabWidth;
    if (resized || reducedMotion) {
      selectionAnim.setValue(target);
      return;
    }
    const transition = Animated.timing(selectionAnim, {
      toValue: target,
      duration: motion.selectionDuration,
      easing: selectionEasing,
      useNativeDriver: true,
    });
    transition.start();
    return () => transition.stop();
  }, [target, tabWidth, reducedMotion, selectionAnim]);

  const [keyboardVisible, setKeyboardVisible] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () =>
      setKeyboardVisible(true),
    );
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setKeyboardVisible(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);


  const territoryResults = (currentRoute?.params as { territoryResults?: string } | undefined)?.territoryResults;
  const resultsOpen = effectiveRouteName === 'TerritoryScreen' && territoryResults === 'list' && isMapboxAvailable();
  // A tela pode esconder a barra (ex.: lista de um agrupamento no mapa, que sobe por cima dela).
  const screenStyle = currentRoute ? descriptors[currentRoute.key]?.options.tabBarStyle : undefined;
  const hiddenByScreen = StyleSheet.flatten(screenStyle)?.display === 'none';
  if (keyboardVisible || resultsOpen || hiddenByScreen || !VISIBLE.has(effectiveRouteName)) {
    return null;
  }

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.barContainer,
        {
          bottom: insets.bottom + layout.tabBar.bottomGap,
          left: insets.left,
          right: insets.right,
        },
      ]}
    >
      <View
        style={[
          styles.bar,
          { width: barWidth, paddingHorizontal: TAB_PADDING },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[
            styles.selected,
            {
              width: tabWidth,
              top: TAB_PADDING,
              left: TAB_PADDING,
              transform: [{ translateX: selectionAnim }],
            },
          ]}
        />
        {visibleRoutes.map((route) => {
          const focused = route.name === effectiveRouteName;
          const { options } = descriptors[route.key];
          const label =
            typeof options.tabBarLabel === 'string'
              ? options.tabBarLabel
              : options.title || route.name;
          const itemColor = focused
            ? colors.navigationOnSelection
            : colors.navigationIcon;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: focused }}
              onPress={() => {
                const event = emitter.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  if (route.name === 'TerritoryScreen' && isMapboxAvailable())
                    beginMapTrace('tab');
                  navigateToTab(route.key);
                }
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              onLongPress={() =>
                emitter.emit({ type: 'tabLongPress', target: route.key })
              }
              style={({ pressed }) => [
                styles.tab,
                { width: tabWidth },
                pressed && { opacity: 0.75 },
              ]}
            >
              <View collapsable={false} style={styles.tabContent}>
                {options.tabBarIcon && (
                  <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    {options.tabBarIcon({ focused, color: itemColor, size: layout.iconSize.md })}
                  </View>
                )}
                {focused && (
                  <AppText
                    variant="meta"
                    numberOfLines={1}
                    maxFontSizeMultiplier={1.15}
                    style={[styles.tabLabel, { color: itemColor }]}
                  >
                    {label}
                  </AppText>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Busca: abre o campo do mapa com o teclado, de qualquer aba. */}
      <Pressable
        accessibilityRole="search"
        accessibilityLabel="Buscar chamado por assunto ou protocolo"
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          if (effectiveRouteName !== 'TerritoryScreen' && isMapboxAvailable()) beginMapTrace('tab');
          router.navigate({
            pathname: '/(tabs)/TerritoryScreen',
            params: { lookup: 'search', lookupRequest: String(Date.now()) },
          });
        }}
        style={({ pressed }) => [styles.search, pressed && { opacity: 0.75 }]}
      >
        <Ionicons name="search" size={layout.iconSize.md} color={colors.navigationIcon} />
      </Pressable>
    </View>
  );
}

// Alias para retrocompatibilidade
export const FloatingGlassTabBar = AppTabBar;

const createStyles = (colors: ThemeColors, elevation?: ElevationTokens) =>
  StyleSheet.create({
    barContainer: {
      position: 'absolute',
      left: 0,
      right: 0,
      height: TAB_HEIGHT + 2 * TAB_PADDING,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: SEARCH_GAP,
      zIndex: 99,
    },
    search: {
      width: BAR_HEIGHT,
      height: BAR_HEIGHT,
      borderRadius: layout.radius.pill,
      backgroundColor: colors.navigationSurface,
      alignItems: 'center',
      justifyContent: 'center',
      ...elevation?.floating,
    },
    bar: {
      height: TAB_HEIGHT + 2 * TAB_PADDING,
      borderRadius: layout.radius.control,
      backgroundColor: colors.navigationSurface,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      ...elevation?.floating,
    },
    tab: {
      height: TAB_HEIGHT,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tabContent: {
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
    },
    tabLabel: {
      fontSize: fontSizes.caption,
      fontWeight: '600',
      lineHeight: 12,
    },
    selected: {
      position: 'absolute',
      height: TAB_HEIGHT,
      borderRadius: layout.radius.compact,
      backgroundColor: colors.navigationSelection,
    },
  });
