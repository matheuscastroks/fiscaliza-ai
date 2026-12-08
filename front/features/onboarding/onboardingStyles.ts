import { StyleSheet } from 'react-native';
import { layout, spacing } from '@/theme';

export const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingStart: spacing.contentPadding,
    paddingEnd: spacing.xs,
    paddingTop: spacing.xs,
  },
  brandRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandTextCol: {
    flex: 1,
  },
  brandTitle: {
    fontWeight: '600',
    lineHeight: 24,
  },
  stepScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.contentPadding,
    paddingVertical: spacing.md,
  },
  stepFrame: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  stepBody: {
    gap: spacing.xl,
  },
  copyBlock: {
    gap: spacing.sm,
  },
  footer: {
    paddingHorizontal: spacing.contentPadding,
    paddingTop: spacing.xs,
    paddingBottom: layout.tabBar.bottomGap,
    gap: spacing.md,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
  },
  dot: {
    width: spacing.xs,
    height: spacing.xs,
    borderRadius: layout.radius.pill,
  },
  dotActive: {
    width: spacing.lg,
  },
  progressText: {
    marginStart: spacing.xs,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  backCircle: {
    width: 54,
    height: 54,
    borderRadius: layout.radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnWrapper: {
    flex: 1,
  },
});
