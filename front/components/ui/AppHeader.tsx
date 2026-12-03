import { useTheme, useThemedStyles } from '@/theme/useTheme';
import type { ThemeColors } from '@/theme/colors';
import type { ElevationTokens } from '@/theme/elevation';
import React from 'react';
import { View, I18nManager, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '@/theme/spacing';
import { layout } from '@/theme/layout';
import { AppText } from './AppText';
import { IconButton } from './IconButton';
import { MenuButton } from './MenuButton';
import { useStatusBarStyle } from './statusBarStyle';

export interface AppHeaderProps {
  title: string;
  /** Mantido por compatibilidade; o topo de marca mostra só o título no pill. */
  context?: string;
  onBack?: () => void;
  rightElement?: React.ReactNode;
  /** Sobre foto: só os botões, sem a faixa de cor. */
  overlay?: boolean;
  hideUserAvatar?: boolean;
}

/**
 * Topo das telas internas, no mesmo modelo de Agir, Salvos e Perfil: faixa da marca
 * (headerBand) até atrás da barra de status, voltar (ou menu) e título flutuando em
 * pills, ações úteis à direita e o conteúdo começando numa folha arredondada.
 * Fica dentro de AppScreen com a borda superior segura, que a faixa cobre.
 */
export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  onBack,
  rightElement,
  overlay = false,
  hideUserAvatar = false,
}) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();

  // A faixa é escura nos dois temas: ícones claros na barra de status.
  useStatusBarStyle(overlay ? null : 'light');

  const leading = onBack ? (
    <IconButton
      icon={I18nManager.isRTL ? 'chevron-forward' : 'chevron-back'}
      variant="floating"
      accessibilityLabel="Voltar"
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onBack();
      }}
    />
  ) : (
    <MenuButton floating hideUserAvatar={hideUserAvatar} />
  );
  const trailing = rightElement ? (
    <View style={styles.rightArea}>{rightElement}</View>
  ) : (
    <View style={styles.balance} />
  );

  if (overlay) {
    return (
      <View style={styles.overlay} pointerEvents="box-none">
        <View style={styles.row} pointerEvents="box-none">
          {leading}
          {trailing}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { marginTop: -insets.top }]}>
      <View style={[styles.band, { paddingTop: insets.top + spacing.xs }]}>
        <View style={styles.row}>
          {leading}
          {title ? (
            <View style={styles.titlePill}>
              <AppText variant="label" accessibilityRole="header" numberOfLines={1}>
                {title === 'Fiscaliza aí' ? (
                  <>
                    Fiscaliza{' '}
                    <AppText variant="label" style={{ color: colors.onSurfaceBrand }}>aí</AppText>
                  </>
                ) : (
                  title
                )}
              </AppText>
            </View>
          ) : null}
          {trailing}
        </View>
      </View>
      {/* Início da folha: só os dois cantos côncavos da faixa, sobrepostos ao conteúdo e
          transparentes no meio. Assim o recuo do topo é o da própria tela, e ao rolar o
          conteúdo some sob os cantos arredondados. */}
      <View style={styles.cap} pointerEvents="none">
        <View style={styles.corner}>
          <View style={[styles.cornerRing, styles.cornerRingLeft]} />
        </View>
        <View style={styles.corner}>
          <View style={[styles.cornerRing, styles.cornerRingRight]} />
        </View>
      </View>
    </View>
  );
};

const createStyles = (colors: ThemeColors, elevation?: ElevationTokens) =>
  StyleSheet.create({
    overlay: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 8,
      zIndex: 2,
      paddingHorizontal: spacing.contentPadding,
    },
    band: {
      backgroundColor: colors.headerBand,
      paddingHorizontal: spacing.contentPadding,
      paddingBottom: spacing.sm,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.sm,
      minHeight: layout.touchTarget.minHeight,
    },
    titlePill: {
      ...elevation?.floating,
      flexShrink: 1,
      minHeight: layout.touchTarget.minHeight,
      justifyContent: 'center',
      paddingHorizontal: spacing.lg,
      borderRadius: layout.radius.pill,
      backgroundColor: colors.surfaceFloating,
    },
    rightArea: {
      flexShrink: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    balance: { width: layout.touchTarget.minWidth },
    // Acima do conteúdo da tela, que é irmão seguinte no AppScreen.
    root: { zIndex: 1 },
    cap: {
      height: layout.radius.sheet,
      marginBottom: -layout.radius.sheet,
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    corner: { width: layout.radius.sheet, height: layout.radius.sheet, overflow: 'hidden' },
    // Borda grossa com raio externo duplo: a curva interna, transparente, desenha o canto côncavo.
    cornerRing: {
      position: 'absolute',
      top: -layout.radius.sheet,
      width: layout.radius.sheet * 4,
      height: layout.radius.sheet * 4,
      borderWidth: layout.radius.sheet,
      borderColor: colors.headerBand,
    },
    cornerRingLeft: { left: -layout.radius.sheet, borderTopLeftRadius: layout.radius.sheet * 2 },
    cornerRingRight: { right: -layout.radius.sheet, borderTopRightRadius: layout.radius.sheet * 2 },
  });
