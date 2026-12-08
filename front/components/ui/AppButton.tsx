import { useTheme, useThemedStyles } from '@/theme/useTheme';
import type { ThemeColors } from '@/theme/colors';
import type { ElevationTokens } from '@/theme/elevation';
import React from 'react';
import {
  TouchableOpacity,
  TouchableOpacityProps,
  ActivityIndicator,
  StyleSheet,
  View,
} from 'react-native';

import { layout } from '@/theme/layout';
import { spacing } from '@/theme/spacing';
import { partnerBrand } from '@/theme/palette';
import { AppText } from './AppText';

export type AppButtonVariant =
  | 'primary'
  | 'secondary'
  | 'whatsapp'
  | 'quiet'
  | 'destructive';

export interface AppButtonProps
  extends Omit<TouchableOpacityProps, 'children'> {
  title: string;
  variant?: AppButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export const AppButton: React.FC<AppButtonProps> = ({
  title,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  style,
  onPress,
  accessibilityLabel,
  ...rest
}) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const isInteractive = !loading && !disabled;

  const getContainerStyle = () => {
    switch (variant) {
      case 'primary':
        return styles.primaryContainer;
      case 'secondary':
        return styles.secondaryContainer;
      case 'whatsapp':
        return styles.whatsappContainer;
      case 'destructive':
        return styles.destructiveContainer;
      case 'quiet':
      default:
        return styles.quietContainer;
    }
  };

  const getTextColor = () => {
    if (disabled) return 'subtle';
    switch (variant) {
      case 'primary':
        return 'onAccent';
      case 'secondary':
        return 'ink';
      case 'whatsapp':
        return partnerBrand.onWhatsapp;
      case 'destructive':
        return 'onDestructive';
      case 'quiet':
      default:
        return 'ink';
    }
  };
  const textColor = getTextColor();

  return (
    <TouchableOpacity
      style={[
        styles.baseContainer,
        getContainerStyle(),
        disabled && styles.disabledContainer,
        style,
      ]}
      onPress={isInteractive ? onPress : undefined}
      activeOpacity={0.75}
      disabled={!isInteractive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: !isInteractive, busy: loading }}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={textColor === partnerBrand.onWhatsapp ? textColor : colors[textColor]}
        />
      ) : (
        <View style={styles.contentRow}>
          {icon && <View style={styles.iconMargin}>{icon}</View>}
          <AppText variant="label" color={textColor}>
            {title}
          </AppText>
        </View>
      )}
    </TouchableOpacity>
  );
};

const createStyles = (colors: ThemeColors, elevation?: ElevationTokens) =>
  StyleSheet.create({
    baseContainer: {
      minHeight: 54,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      borderRadius: layout.radius.button,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
    },
    primaryContainer: {
      backgroundColor: colors.accent,
      ...elevation?.subtle,
    },
    secondaryContainer: {
      backgroundColor: colors.surface,
      ...elevation?.subtle,
    },
    whatsappContainer: {
      backgroundColor: partnerBrand.whatsappAction,
      ...elevation?.subtle,
    },
    destructiveContainer: {
      backgroundColor: colors.destructive,
      ...elevation?.subtle,
    },
    quietContainer: {
      backgroundColor: 'transparent',
      ...elevation?.none,
    },
    disabledContainer: {
      backgroundColor: colors.surfaceSubdued,
      ...elevation?.none,
      opacity: 0.6,
    },
    contentRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconMargin: {
      marginRight: spacing.xs,
    },
  });
