import type { OfficialCall } from '@/shared/contracts';
import { isOfficialCallClosed } from '@/shared/official-call-state';
import { deadlineInstant, parseCallDate } from './formatDates';

const DAY = 86400000;

export type TimelineTone = 'ok' | 'risk' | 'done' | 'neutral';

/**
 * Linha do tempo do chamado entre a abertura e o prazo (ou hoje, quando o prazo
 * já passou). Posições vão de 0 a 1 ao longo da linha.
 */
export interface CallTimeline {
  /** Frase principal: "Faltam 15 dias", "Vencido há 18 dias", "Encerrado em 12/10". */
  headline: string;
  tone: TimelineTone;
  /** Até onde a linha está preenchida (hoje ou o encerramento). Null sem data de abertura. */
  progress: number | null;
  /** Posição do marcador do prazo, quando ele fica no meio da linha. */
  deadlineAt: number | null;
  /** O trecho depois do prazo é desenhado como atraso. */
  overdue: boolean;
  /** Rótulos sob a linha, da esquerda para a direita. */
  labels: { text: string; tone: TimelineTone }[];
}

function shortDate(ms: number) {
  return new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

function startOfDay(ms: number) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Dias de calendário entre duas datas locais (b - a). */
function calendarDays(a: number, b: number) {
  return Math.round((startOfDay(b) - startOfDay(a)) / DAY);
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function callTimeline(call: OfficialCall, now = new Date()): CallTimeline {
  const nowMs = now.getTime();
  const openedMs = parseCallDate(call.openedAt)?.getTime() ?? NaN;
  const targetMs = deadlineInstant(call.targetDate);
  const closedMs = parseCallDate(call.closedAt)?.getTime() ?? NaN;
  const hasOpened = Number.isFinite(openedMs);
  const hasTarget = Number.isFinite(targetMs);
  const startLabel = hasOpened ? { text: shortDate(openedMs), tone: 'neutral' as const } : null;
  const span = (end: number, at: number) => (hasOpened ? clamp((at - openedMs) / Math.max(end - openedMs, 1)) : null);

  if (isOfficialCallClosed(call)) {
    if (!Number.isFinite(closedMs)) {
      return { headline: 'Encerrado', tone: 'done', progress: hasOpened ? 1 : null, deadlineAt: null, overdue: false, labels: startLabel ? [startLabel] : [] };
    }
    const late = hasTarget && closedMs > targetMs;
    return {
      headline: `Encerrado em ${shortDate(closedMs)}`,
      tone: 'done',
      progress: hasOpened ? 1 : null,
      deadlineAt: late ? span(closedMs, targetMs) : null,
      overdue: late,
      labels: [
        ...(startLabel ? [startLabel] : []),
        ...(late ? [{ text: `prazo ${shortDate(targetMs)}`, tone: 'risk' as const }] : []),
        { text: late ? 'fora do prazo' : 'no prazo', tone: late ? ('risk' as const) : ('neutral' as const) },
      ],
    };
  }

  if (!hasTarget) {
    return {
      headline: 'Sem prazo informado',
      tone: 'neutral',
      progress: hasOpened ? 1 : null,
      deadlineAt: null,
      overdue: false,
      labels: [...(startLabel ? [startLabel] : []), { text: 'hoje', tone: 'neutral' }],
    };
  }

  if (nowMs > targetMs) {
    const days = Math.max(1, calendarDays(targetMs, nowMs));
    return {
      headline: `Vencido há ${plural(days, 'dia', 'dias')}`,
      tone: 'risk',
      progress: hasOpened ? 1 : null,
      deadlineAt: span(nowMs, targetMs),
      overdue: true,
      labels: [
        ...(startLabel ? [startLabel] : []),
        { text: `prazo ${shortDate(targetMs)}`, tone: 'risk' },
        { text: 'hoje', tone: 'neutral' },
      ],
    };
  }

  const left = calendarDays(nowMs, targetMs);
  return {
    headline: left === 0 ? 'Vence hoje' : `${left === 1 ? 'Falta' : 'Faltam'} ${plural(left, 'dia', 'dias')}`,
    tone: 'ok',
    progress: span(targetMs, nowMs),
    deadlineAt: null,
    overdue: false,
    labels: [...(startLabel ? [startLabel] : []), { text: `prazo ${shortDate(targetMs)}`, tone: 'neutral' }],
  };
}
