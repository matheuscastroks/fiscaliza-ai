import type { ThemeColors } from '@/theme/colors';
import { StyleSheet } from 'react-native';
import { layout, spacing } from '@/theme';

export const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    scrollContent: {
      paddingHorizontal: spacing.contentPadding,
      paddingTop: spacing.contentPadding,
      gap: spacing.lg,
    },
    identity: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: spacing.xs,
    },
    authActions: {
      gap: spacing.sm,
    },
    avatar: {
      position: 'relative',
    },
    cameraBadge: {
      position: 'absolute',
      right: -2,
      bottom: -2,
      width: 24,
      height: 24,
      borderRadius: layout.radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
    },
    identityDetails: {
      flex: 1,
      minWidth: 0,
      gap: spacing.xxs,
    },
    errorAlert: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      padding: spacing.sm,
      borderRadius: layout.radius.card,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.risk,
    },

    flex: {
      flex: 1,
      minWidth: 0,
    },
  });
