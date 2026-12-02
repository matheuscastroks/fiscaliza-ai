import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { CategoryIconBadge } from './CategoryIconBadge';
import { useTheme, useThemedStyles } from '@/theme/useTheme';
import type { ThemeColors } from '@/theme/colors';
import { layout } from '@/theme/layout';
import { spacing } from '@/theme/spacing';
import { fontSizes } from '@/theme/typography';
import type { OfficialCall } from '@/shared/contracts';
import { isOfficialCallClosed } from '@/shared/official-call-state';
import { resolveServiceCategoryTheme } from '@/features/city/officialCategoryThemes';
import {
  describeOrganization,
  officialCallStatus,
  resolveOfficialCallDeadline,
} from '@/features/city/officialCallStatus';
import {
  formatCallDate,
  formatRelativeAge,
  formatTimeRemainingShort,
} from '@/features/city/formatDates';
import { callTimeline, type CallTimeline, type TimelineTone } from '@/features/city/callTimeline';

/** Dados derivados de um chamado, compartilhados pela lista, pelo sheet e pelos rótulos de acessibilidade. */
export function describeCall(call: OfficialCall, colors: ThemeColors) {
  const theme = resolveServiceCategoryTheme(call.serviceType, call.serviceSubtype);
  const status = officialCallStatus(call, colors);
  const isClosed = isOfficialCallClosed(call);
  const isOverdue = !isClosed && resolveOfficialCallDeadline(call, isClosed)?.isOverdue === true;
  const remaining = formatTimeRemainingShort(call.timeRemaining, call.timeUnit);
  const openedDate = formatCallDate(call.openedAt);
  return {
    theme,
    status,
    isOverdue,
    timeline: callTimeline(call),
    title: call.serviceSubtype || call.serviceType,
    locationText:
      [call.streetName, call.neighborhoodName].filter(Boolean).join(' · ') || 'Bairro não informado',
    agencyName: describeOrganization(call.organizationName),
    relativeAge: formatRelativeAge(call.openedAt),
    openedLabel: openedDate ? `Aberto em ${openedDate}` : 'Data de abertura não informada',
    slaText: isClosed ? null : isOverdue ? 'Prazo vencido' : remaining ? `Restam ${remaining}` : null,
  };
}

export function timelineToneColor(tone: TimelineTone, colors: ThemeColors) {
  return tone === 'risk' ? colors.risk : tone === 'ok' ? colors.primary : colors.muted;
}

const DOT = spacing.xs + 2;
const TICK = spacing.sm;

/**
 * Abertura, hoje e prazo numa linha só. Antes do prazo a linha enche até hoje;
 * vencido, o prazo vira um traço no meio e o trecho depois dele fica em alerta.
 */
export function CallTimelineTrack({ timeline }: { timeline: CallTimeline }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { progress, deadlineAt, overdue, tone } = timeline;
  if (progress == null) return null;
  const fill = tone === 'done' || tone === 'neutral' ? colors.muted : colors.primary;
  const pct = (n: number) => `${n * 100}%` as const;
  const open = tone === 'ok' || tone === 'risk';
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={styles.track}>
        <View style={[styles.rail, { backgroundColor: colors.divider }]} />
        <View style={[styles.rail, { right: undefined, width: pct(progress), backgroundColor: fill }]} />
        {overdue && deadlineAt != null ? (
          <View style={[styles.rail, { left: pct(deadlineAt), backgroundColor: colors.risk }]} />
        ) : null}
        <View style={[styles.dot, styles.startDot, { left: 0, backgroundColor: fill }]} />
        {/* Prazo: traço no fim (a vencer) ou no meio (vencido). */}
        {tone === 'ok' ? (
          <View style={[styles.tick, { left: '100%', backgroundColor: colors.ink }]} />
        ) : overdue && deadlineAt != null ? (
          <View style={[styles.tick, { left: pct(deadlineAt), backgroundColor: colors.risk }]} />
        ) : null}
        <View
          style={[
            styles.dot,
            { left: pct(progress), backgroundColor: open ? timelineToneColor(tone, colors) : fill },
          ]}
        />
      </View>
      <View style={[styles.labels, timeline.labels.length === 1 && styles.labelsStart]}>
        {timeline.labels.map((label, i) => (
          <AppText
            key={i}
            variant="caption"
            numberOfLines={1}
            style={[styles.labelText, { color: label.tone === 'risk' ? colors.risk : colors.muted }]}
          >
            {label.text}
          </AppText>
        ))}
      </View>
    </View>
  );
}

export interface CallSummaryProps {
  call: OfficialCall;
  /** Ação independente à direita do título (ex.: botão Salvar). */
  headerAccessory?: React.ReactNode;
  /** À direita do local, na última linha (ex.: "No mapa"). */
  metaTrailing?: React.ReactNode;
  /** Reserva espaço à direita do cabeçalho (ex.: botão de fechar sobreposto). */
  headerInset?: number;
}

function CallCard({
  call,
  headerAccessory,
  metaTrailing,
  headerInset = 0,
  fixedTitle = false,
}: CallSummaryProps & { fixedTitle?: boolean }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const d = describeCall(call, colors);
  const t = d.timeline;
  return (
    <View style={styles.root}>
      <View style={[styles.header, headerInset > 0 && { paddingRight: headerInset }]}>
        <View style={styles.icon}>
          <CategoryIconBadge theme={d.theme} />
        </View>
        <AppText
          variant="sectionTitle"
          numberOfLines={2}
          accessibilityLabel={d.title}
          style={[styles.title, fixedTitle && styles.fixedTitle]}
        >
          {d.title}
        </AppText>
        {headerAccessory ? <View style={styles.headerAction}>{headerAccessory}</View> : null}
      </View>

      <View style={styles.timeline}>
        <View style={styles.headlineRow}>
          <AppText variant="label" numberOfLines={1} style={[styles.headline, { color: timelineToneColor(t.tone, colors) }]}>
            {t.headline}
          </AppText>
          <View style={styles.status}>
            <View style={[styles.statusDot, { backgroundColor: d.status.color }]} />
            <AppText variant="caption" color="muted" numberOfLines={1} style={styles.shrink}>
              {d.status.label}
            </AppText>
          </View>
        </View>
        <CallTimelineTrack timeline={t} />
      </View>

      <View style={styles.footerRow}>
        <View style={styles.locationRow}>
          <Ionicons name="location-outline" size={layout.iconSize.sm} color={colors.muted} />
          <AppText variant="caption" color="muted" numberOfLines={1} style={styles.shrink}>
            {d.locationText}
          </AppText>
        </View>
        {metaTrailing ? <View style={styles.trailing}>{metaTrailing}</View> : null}
      </View>
    </View>
  );
}

/** Card da lista e dos salvos: assunto, prazo na linha do tempo, situação e local. Protocolo e órgão ficam no detalhe. */
export function CallSummary(props: CallSummaryProps) {
  return <CallCard {...props} />;
}

/** Prazo como data ("Prazo 12/12/2026"); null quando o chamado não tem previsão. */
export function callDeadlineText(call: OfficialCall, isOverdue: boolean) {
  if (isOfficialCallClosed(call)) return null;
  const date = formatCallDate(call.targetDate);
  if (!date) return null;
  return isOverdue ? `Venceu em ${date}` : `Prazo ${date}`;
}

/**
 * Versão do mapa: o mesmo card com o título sempre em duas linhas, para que
 * cartões lado a lado tenham o mesmo tamanho qualquer que seja o texto.
 */
export function CallPreview({ call, headerAccessory, headerInset = 0 }: Omit<CallSummaryProps, 'metaTrailing'>) {
  return <CallCard call={call} headerAccessory={headerAccessory} headerInset={headerInset} fixedTitle />;
}

const TITLE_LINE = 22;

const createStyles = (_colors: ThemeColors) =>
  StyleSheet.create({
    root: { gap: spacing.sm },
    shrink: { flexShrink: 1 },
    header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
    icon: { paddingTop: spacing.xxs / 2 },
    title: { flex: 1, minWidth: 0, fontSize: fontSizes.body, lineHeight: TITLE_LINE },
    fixedTitle: { minHeight: TITLE_LINE * 2 },
    headerAction: { flexShrink: 0 },
    timeline: { gap: spacing.xs },
    headlineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    headline: { flexShrink: 0 },
    status: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: spacing.xxs,
    },
    statusDot: { width: spacing.xs - 2, height: spacing.xs - 2, borderRadius: layout.radius.xs, flexShrink: 0 },
    // A linha deixa meia bolinha de folga em cada ponta para os marcadores não serem cortados.
    track: { height: TICK, marginHorizontal: DOT / 2, justifyContent: 'center' },
    rail: {
      position: 'absolute',
      left: 0,
      right: 0,
      height: spacing.xxs,
      borderRadius: layout.radius.pill,
    },
    dot: {
      position: 'absolute',
      width: DOT,
      height: DOT,
      marginLeft: -DOT / 2,
      borderRadius: layout.radius.pill,
    },
    startDot: { width: DOT - 2, height: DOT - 2, marginLeft: -(DOT - 2) / 2 },
    tick: {
      position: 'absolute',
      width: 2,
      height: TICK,
      marginLeft: -1,
      borderRadius: layout.radius.xs,
    },
    labels: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.xs },
    labelsStart: { justifyContent: 'flex-start' },
    labelText: { flexShrink: 1 },
    footerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: spacing.lg },
    locationRow: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
    trailing: { flexDirection: 'row', alignItems: 'center', flexShrink: 0 },
  });
