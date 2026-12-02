import { StyleSheet } from 'react-native';
import type { ThemeColors } from '@/theme/colors';
import type { ElevationTokens } from '@/theme/elevation';
import { layout, spacing } from '@/theme';
import { fontSizes } from '@/theme/typography';

export function createStyles(colors: ThemeColors, elevation?: ElevationTokens) {
  return StyleSheet.create({
    // Salvar e atendimento flutuam sobre o conteúdo, sem faixa de fundo.
    officialAction: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      gap: spacing.sm,
      paddingHorizontal: spacing.contentPadding,
    },
    // Erro sobre o conteúdo rolado precisa de fundo próprio para ser legível.
    actionError: {
      ...elevation?.floating,
      alignSelf: 'center',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      borderRadius: layout.radius.pill,
      backgroundColor: colors.surfaceFloating,
      overflow: 'hidden',
    },
    centerContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.xl,
      gap: spacing.md,
    },
    scrollContent: {
      padding: spacing.contentPadding,
      gap: spacing.md,
    },
    // Folha dos dados: cantos superiores arredondados sobrepondo o mapa do topo.
    sheet: {
      marginTop: -layout.radius.sheet,
      borderTopLeftRadius: layout.radius.sheet,
      borderTopRightRadius: layout.radius.sheet,
      backgroundColor: colors.canvas,
      paddingHorizontal: spacing.contentPadding,
      paddingTop: spacing.xl,
      gap: spacing.md,
    },
    sheetless: { gap: spacing.md },
    // Voltar, título e compartilhar flutuam sobre o mapa, abaixo da barra de status.
    heroBackdrop: {
      ...elevation?.subtle,
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      backgroundColor: colors.canvas,
    },
    heroBar: {
      position: 'absolute',
      left: spacing.contentPadding,
      right: spacing.contentPadding,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.sm,
    },
    heroTitle: {
      ...elevation?.floating,
      minHeight: layout.touchTarget.minHeight,
      justifyContent: 'center',
      paddingHorizontal: spacing.lg,
      borderRadius: layout.radius.pill,
      backgroundColor: colors.surfaceFloating,
    },
    officialHeaderBadge: {
      // Ações em cima, título com a largura toda (títulos longos não quebram no meio da palavra).
      flexDirection: 'column',
      alignItems: 'stretch',
    },
    headerTextCol: {
      flex: 1,
      gap: spacing.xxs,
    },
    actionRow: { flexDirection: 'row', alignItems: 'stretch', gap: spacing.sm },
    actionMain: { flex: 1 },
    // Quadrado da altura do botão principal, com o ícone de salvar.
    saveButton: {
      ...elevation?.floating,
      minHeight: layout.touchTarget.minHeight,
      aspectRatio: 1,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: layout.radius.control,
      backgroundColor: colors.surfaceFloating,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: spacing.xs,
    },
    actionButton: {
      ...elevation?.subtle,
      width: layout.touchTarget.minWidth,
      height: layout.touchTarget.minHeight,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: layout.radius.control,
      backgroundColor: colors.surfaceRaised,
    },
    protocolPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      alignSelf: 'flex-start',
      marginTop: 2,
    },
    slaPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      alignSelf: 'flex-start',
      paddingVertical: 5,
      paddingHorizontal: 12,
      borderRadius: layout.radius.compact,
      ...elevation?.subtle,
      marginTop: -spacing.xs,
      marginBottom: spacing.xs,
    },
    slaPillOverdue: {
      backgroundColor: 'rgba(239, 68, 68, 0.08)',
    },
    slaPillNormal: {
      backgroundColor: colors.surfaceRaised,
    },
    slaPillText: {
      fontWeight: '600',
      fontSize: fontSizes.caption,
    },
    summaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingBottom: spacing.sm,
    },
    neighborhood: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    sectionCard: {
      paddingVertical: spacing.md,
      gap: spacing.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: colors.divider,
    },
    mainTitle: {
      fontSize: fontSizes.screenTitle,
      lineHeight: 30,
    },
    sectionHeading: {
      fontSize: fontSizes.body,
      marginBottom: spacing.xxs,
    },
    statusRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      maxWidth: '55%',
      flexShrink: 1,
    },
    statusIndicator: {
      width: 7,
      height: 7,
      borderRadius: layout.radius.xs,
    },
    reopen: { gap: spacing.xs, marginTop: spacing.xs },
    justificationBox: {
      backgroundColor: colors.surfaceSubdued,
      borderRadius: layout.radius.panel,
      padding: spacing.md,
      gap: 4,
      marginTop: spacing.xs,
    },
    infoGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.md,
    },
    gridItem: {
      minWidth: '45%',
      flex: 1,
      gap: 2,
    },
    locationSummary: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    openMap: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: spacing.xxs,
      minHeight: layout.touchTarget.minHeight,
    },
    infoCard: {
      gap: spacing.sm,
    },
  });
}
