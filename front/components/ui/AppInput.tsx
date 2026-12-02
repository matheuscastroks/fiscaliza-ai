import { useTheme, useThemedStyles } from '@/theme/useTheme';
import type { ThemeColors } from '@/theme/colors';
import type { ElevationTokens } from '@/theme/elevation';
import React, { useState } from 'react';
import {
  View,
  Pressable,
  TextInput,
  TextInputProps,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { spacing } from '@/theme/spacing';
import { layout } from '@/theme/layout';
import { AppText } from './AppText';
import { fontFamilies , fontSizes } from '@/theme/typography';


export interface AppInputProps extends TextInputProps {
  label?: string;
  showLabel?: boolean;
  error?: string | null;
  helper?: string;
  containerStyle?: ViewStyle;
  inputComponent?: React.ComponentType<TextInputProps>;
}

export const AppInput: React.FC<AppInputProps> = ({
  label,
  showLabel = false,
  placeholder,
  error,
  helper,
  containerStyle,
  style,
  editable = true,
  secureTextEntry = false,
  onFocus,
  onBlur,
  inputComponent: Input = TextInput,
  ...rest
}) => {
  const { colors, mode } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [isFocused, setIsFocused] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  const handleFocus: NonNullable<TextInputProps['onFocus']> = (e) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleBlur: NonNullable<TextInputProps['onBlur']> = (e) => {
    setIsFocused(false);
    onBlur?.(e);
  };

  const effectivePlaceholder = placeholder || label;
  const effectiveAccessibilityLabel =
    rest.accessibilityLabel || label || placeholder;

  return (
    <View style={[styles.container, containerStyle]}>
      {showLabel && label ? (
        <AppText variant="label" color="ink" style={styles.label}>
          {label}
        </AppText>
      ) : null}
      <View style={[
        styles.inputWrapper,
        rest.multiline && styles.multilineWrapper,
        isFocused && styles.inputFocused,
        Boolean(error) && styles.inputError,
        !editable && styles.inputDisabled,
      ]}>
        <Input
          keyboardAppearance={mode}
          accessibilityLabel={effectiveAccessibilityLabel}
          accessibilityHint={error || helper}
          placeholder={effectivePlaceholder}
          style={[
            styles.input,
            rest.multiline && styles.multiline,
            !editable && styles.textDisabled,
            style,
            secureTextEntry && styles.passwordInput,
          ]}
          placeholderTextColor={colors.subtle}
          underlineColorAndroid="transparent"
          scrollEnabled={rest.multiline ? true : undefined}
          editable={editable}
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...rest}
          secureTextEntry={secureTextEntry && !passwordVisible}
        />
        {secureTextEntry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              passwordVisible ? 'Ocultar senha' : 'Mostrar senha'
            }
            accessibilityHint={effectiveAccessibilityLabel}
            accessibilityState={{ disabled: !editable }}
            disabled={!editable}
            onPress={() => setPasswordVisible((visible) => !visible)}
            style={({ pressed }) => [
              styles.passwordToggle,
              { opacity: pressed || !editable ? 0.6 : 1 },
            ]}
          >
            <Ionicons
              name={passwordVisible ? 'eye-off-outline' : 'eye-outline'}
              size={layout.iconSize.md}
              color={colors.muted}
            />
          </Pressable>
        )}
      </View>
      {error ? (
        <AppText
          variant="caption"
          color="risk"
          style={styles.feedback}
          accessibilityLiveRegion="polite"
        >
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="caption" color="muted" style={styles.feedback}>
          {helper}
        </AppText>
      ) : null}
    </View>
  );
};

const createStyles = (colors: ThemeColors, elevation?: ElevationTokens) =>
  StyleSheet.create({
    container: {
      marginBottom: spacing.md,
    },
    label: {
      marginBottom: spacing.xs,
    },
    inputWrapper: {
      position: 'relative',
      backgroundColor: colors.surfaceRecessed,
      ...elevation?.recessed,
      borderRadius: layout.radius.button,
      borderWidth: layout.borderWidth.focus,
      borderColor: 'transparent',
    },
    multilineWrapper: { borderRadius: layout.radius.card },
    passwordInput: { paddingEnd: layout.touchTarget.minWidth + spacing.sm },
    passwordToggle: {
      position: 'absolute',
      end: spacing.xxs,
      top: spacing.xxs / 2,
      minWidth: layout.touchTarget.minWidth,
      minHeight: layout.touchTarget.minHeight,
      borderRadius: layout.radius.control,
      alignItems: 'center',
      justifyContent: 'center',
    },
    input: {
      minHeight: 56 - layout.borderWidth.focus * 2,
      paddingStart: spacing.lg - layout.borderWidth.focus,
      paddingEnd: spacing.lg - layout.borderWidth.focus,
      paddingVertical: spacing.sm,
      color: colors.ink,
      fontSize: fontSizes.body,
      fontFamily: fontFamilies.regular,
    },
    multiline: {
      minHeight: 80,
      maxHeight: 192,
      textAlignVertical: 'top',
      paddingTop: spacing.sm + 4,
      paddingBottom: spacing.sm + 4,
    },
    inputFocused: {
      backgroundColor: colors.surface,
      borderColor: colors.borderActive,
    },
    inputError: {
      borderColor: colors.risk,
    },
    inputDisabled: {
      backgroundColor: colors.surfaceSubdued,
      ...elevation?.none,
    },
    textDisabled: { color: colors.muted },
    feedback: {
      marginTop: spacing.xxs,
    },
  });
