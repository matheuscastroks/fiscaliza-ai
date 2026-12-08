import type { ThemeColors } from '@/theme/colors';
import type { ElevationTokens } from '@/theme/elevation';
import { StyleSheet } from 'react-native';
import { layout, spacing } from '@/theme';

export const createStyles = (colors: ThemeColors, elevation?: ElevationTokens) =>
  StyleSheet.create({
    filterModalScroll: { flex: 1 },
    filterModalBody: {
      paddingHorizontal: spacing.contentPadding,
      paddingTop: spacing.xs,
    },
    filterFormContainer: { gap: spacing.md },
    disclosureRow: {
      flexDirection: 'row', alignItems: 'center', minHeight: layout.touchTarget.minHeight,
      borderWidth: StyleSheet.hairlineWidth, borderColor: colors.divider,
      borderRadius: layout.radius.control, paddingHorizontal: spacing.md, gap: spacing.xs,
    },
    disclosureLabel: { flex: 1 },
    areaValue: { flex: 1, textAlign: 'right' },
    filterSection: { gap: spacing.xs },
    statusDetails: { gap: spacing.xs, marginTop: spacing.xs, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
    segmentContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      backgroundColor: colors.surfaceRecessed,
      borderRadius: layout.radius.control,
      padding: spacing.xxs,
      gap: spacing.xxs,
      ...elevation?.recessed,
    },
    segmentButton: {
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: layout.touchTarget.minHeight,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      borderRadius: layout.radius.compact,
    },
    segmentButtonActive: {
      backgroundColor: colors.surfaceRaised,
      ...elevation?.subtle,
    },
    segmentText: { color: colors.muted, fontWeight: '600', textAlign: 'center' },
    segmentTextActive: { color: colors.primary },
    periodTrack: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
    modalFooter: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: spacing.xs,
      paddingHorizontal: spacing.contentPadding,
      paddingTop: spacing.sm,
      backgroundColor: colors.surfaceRaised,
      ...elevation?.subtle,
    },
    confirmButton: { flexGrow: 1 },
  });
