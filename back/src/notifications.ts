import { randomUUID } from 'node:crypto';
import { and, count, eq, gt, inArray, lte, sql } from 'drizzle-orm';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { Database } from './db.js';
import { httpError, ok } from './http-errors.js';
import {
  callNotificationFollowers,
  notificationPreferences,
  officialCalls,
  userPushTokens,
  users,
} from './schema.js';
import type {
  FollowCallNotificationPayload,
  NotificationPreferences,
  NotificationPreferencesUpdate,
  OfficialCall,
  PushNotificationResult,
  PushTokenRegistrationPayload,
  SavedCallsAlert,
  UnfollowCallNotificationPayload,
} from '../../shared/contracts.js';
import { isOfficialCallClosed } from '../../shared/official-call-state.js';
import { zeladoriaCondition } from './explorable-calls.js';

export const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const EXPO_BATCH_SIZE = 100;
export const MAX_FOLLOWS_PER_TOKEN = 200;

// Mesmo conjunto removido por String.trim(), inclusive espaços Unicode. O
// filtro SQL precisa comparar exatamente o texto usado por callStateLabel.
const STATE_WHITESPACE = '\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff';

export function isExpoPushToken(token: string): boolean {
  return typeof token === 'string' && (token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken['));
}

// Texto único do estado de um chamado, usado na mensagem e para não avisar
// duas vezes sobre o mesmo estado.
export function callStateLabel(
  status: string | null | undefined,
  situation?: string | null,
): string {
  const base = status?.trim() || 'Sem status';
  return situation?.trim() ? `${base} (${situation.trim()})` : base;
}

export async function sendExpoPushNotification(
  payload: {
    to: string | string[];
    title: string;
    body: string;
    data?: Record<string, unknown>;
    sound?: string;
    badge?: number;
    channelId?: string;
  },
  customFetch: typeof fetch = fetch,
): Promise<PushNotificationResult> {
  const recipients = Array.isArray(payload.to) ? payload.to : [payload.to];
  const validTokens = recipients.filter(isExpoPushToken);

  if (validTokens.length === 0) {
    return {
      success: false,
      error: 'Nenhum token Expo válido fornecido',
    };
  }

  const messages = validTokens.map((token) => ({
    to: token,
    ...(payload.sound ? { sound: payload.sound } : {}),
    title: payload.title,
    body: payload.body,
    data: payload.data ?? {},
    channelId: payload.channelId ?? 'fiscaliza-calls-v2',
  }));

  try {
    const res = await customFetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages),
    });

    if (!res.ok) {
      return {
        success: false,
        error: `Erro ao enviar notificação push: status ${res.status}`,
      };
    }

    const data = (await res.json()) as { data?: Array<{ status: string; id?: string; message?: string }> };
    const first = data.data?.[0];
    if (first && first.status === 'ok') {
      return { success: true, ticketId: first.id };
    }
    return {
      success: false,
      error: first?.message ?? 'Falha ao registrar entrega no Expo Push Service',
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Erro desconhecido de rede',
    };
  }
}

export type PushMessage = {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
};
export type PushOutcome = {
  ok: boolean;
  /** A Expo informou que o aparelho não recebe mais avisos: o token deve sair. */
  deviceNotRegistered?: boolean;
};

// Envia em lotes de até 100 mensagens por requisição e devolve um resultado
// por mensagem, na mesma ordem.
export async function sendExpoPushBatch(
  messages: PushMessage[],
  customFetch: typeof fetch = fetch,
): Promise<PushOutcome[]> {
  const outcomes: PushOutcome[] = messages.map(() => ({ ok: false }));
  for (let start = 0; start < messages.length; start += EXPO_BATCH_SIZE) {
    const slice = messages.slice(start, start + EXPO_BATCH_SIZE);
    try {
      const res = await customFetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-Encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        // Sem prazo, uma Expo lenta seguraria a sincronização (e o lock da fonte).
        signal: AbortSignal.timeout(15_000),
        body: JSON.stringify(
          slice.map((message) => ({
            ...message,
            data: message.data ?? {},
            channelId: 'fiscaliza-calls-v2',
          })),
        ),
      });
      if (!res.ok) continue;
      const body = (await res.json()) as {
        data?: Array<{ status: string; details?: { error?: string } }>;
      };
      slice.forEach((_, index) => {
        const ticket = body.data?.[index];
        outcomes[start + index] = {
          ok: ticket?.status === 'ok',
          deviceNotRegistered: ticket?.details?.error === 'DeviceNotRegistered',
        };
      });
    } catch {
      // A rede falhou neste lote: as mensagens ficam como não enviadas e
      // serão tentadas na próxima sincronização.
    }
  }
  return outcomes;
}

export type CallStatusChange = {
  callId: string;
  serviceType?: string | null;
  status: string | null;
  situation?: string | null;
};

type NotifiedState = { followerId: string; state: string; closed: boolean };
type PendingPush = NotifiedState & { message: PushMessage };

function pushMessage(
  follower: { callId: string; pushToken: string },
  call: { serviceType?: string | null; status: string | null },
  state: string,
  dateOnlyClosure = false,
): PushMessage {
  return {
    to: follower.pushToken,
    title: call.serviceType ? `Chamado de ${call.serviceType}` : 'Chamado do 1746',
    body: dateOnlyClosure
      ? 'A Prefeitura registrou o encerramento do chamado.'
      : `A Prefeitura publicou nova situação: ${state}.`,
    data: { callId: follower.callId, status: call.status },
  };
}

async function markNotified(db: Database, items: NotifiedState[]) {
  if (items.length === 0) return;
  await db.execute(sql`
    UPDATE call_notification_followers AS f
    SET last_notified_status = u.state, last_notified_closed = u.closed
    FROM unnest(ARRAY[${sql.join(items.map((item) => sql`${item.followerId}`), sql`, `)}]::text[],
                ARRAY[${sql.join(items.map((item) => sql`${item.state}`), sql`, `)}]::text[],
                ARRAY[${sql.join(items.map((item) => sql`${item.closed}`), sql`, `)}]::boolean[]) AS u(id, state, closed)
    WHERE f.id = u.id
  `);
}

/**
 * Decide se a nova situação vira aviso conforme a escolha da conta. Sem
 * escolha gravada vale 'all' (comportamento anterior às preferências).
 */
export function shouldNotifyState(
  mode: SavedCallsAlert | null | undefined,
  call: { closedAt?: Date | string | null; status: string | null; situation?: string | null },
): boolean {
  const choice = mode ?? 'all';
  if (choice === 'off') return false;
  if (choice === 'all') return true;
  return isOfficialCallClosed({
    closedAt: call.closedAt ? String(call.closedAt) : null,
    officialStatus: call.status,
    officialSituation: call.situation ?? null,
  } as OfficialCall);
}

/** A última situação avisada (rótulo "status (situação)") já era de encerramento. */
function wasClosed(label: string | null, closedFlag: boolean | null): boolean {
  if (closedFlag) return true;
  if (!label) return false;
  const match = /^(.*?)(?: \((.*)\))?$/.exec(label);
  return isOfficialCallClosed({
    closedAt: null,
    officialStatus: match?.[1] ?? label,
    officialSituation: match?.[2] ?? null,
  } as unknown as OfficialCall);
}

/**
 * "Só quando encerrar" avisa a passagem para encerrado uma única vez: um
 * chamado já avisado como encerrado não gera outro aviso se o status ou a
 * situação mudarem depois.
 */
function wantsAlert(
  mode: SavedCallsAlert | null | undefined,
  call: { closedAt?: Date | string | null; status: string | null; situation?: string | null },
  previous: { label: string | null; closed: boolean | null },
): boolean {
  if (!shouldNotifyState(mode, call)) return false;
  return mode !== 'closed' || !wasClosed(previous.label, previous.closed);
}

// Envia e só então marca a situação como avisada: o que falhou continua
// pendente e sai no próximo `notifyPendingFollowers`.
async function sendPending(
  db: Database,
  pending: PendingPush[],
  customFetch: typeof fetch,
): Promise<number> {
    if (pending.length === 0) return 0;

    const outcomes = await sendExpoPushBatch(
      pending.map((item) => item.message),
      customFetch,
    );
    const delivered = pending.filter((_, index) => outcomes[index].ok);
    const invalidTokens = [
      ...new Set(
        pending
          .filter((_, index) => outcomes[index].deviceNotRegistered)
          .map((item) => item.message.to),
      ),
    ];

    await markNotified(db, delivered);
    if (invalidTokens.length > 0)
      await db
        .delete(userPushTokens)
        .where(inArray(userPushTokens.pushToken, invalidTokens));
    return delivered.length;
}

/**
 * Caixa de saída: avisa todo seguidor cuja última situação avisada difere da
 * situação gravada do chamado. Cobre os envios que falharam antes (Expo fora,
 * rede) e as mudanças gravadas sem aviso. Nunca lança.
 */
export async function notifyPendingFollowers(
  db: Database,
  customFetch: typeof fetch = fetch,
  limit = 5000,
): Promise<number> {
  try {
    const status = sql`coalesce(nullif(btrim(c.official_status, ${STATE_WHITESPACE}), ''), 'Sem status')`;
    const situation = sql`nullif(btrim(c.official_situation, ${STATE_WHITESPACE}), '')`;
    const state = sql`${status} || coalesce(' (' || ${situation} || ')', '')`;
    const result = await db.execute<{
      follower_id: string;
      call_id: string;
      push_token: string;
      service_type: string | null;
      status: string | null;
      situation: string | null;
      closed_at: Date | null;
      saved_calls: SavedCallsAlert | null;
      last_notified: string | null;
      last_notified_closed: boolean;
    }>(sql`
      WITH pending AS MATERIALIZED (
        SELECT f.id AS follower_id, f.call_id, f.push_token, f.last_notified_status AS last_notified, f.last_notified_closed,
               f.last_notification_attempt_at, c.service_type,
               c.official_status AS status, c.official_situation AS situation, c.closed_at,
               np.saved_calls
        FROM call_notification_followers f
        JOIN official_calls c ON c.id = f.call_id
        LEFT JOIN notification_preferences np
          ON np.user_id = f.user_id AND np.municipality_id = c.municipality_id
        WHERE f.last_notified_status IS DISTINCT FROM (${state})
           OR f.last_notified_closed IS DISTINCT FROM (c.closed_at IS NOT NULL)
        ORDER BY f.last_notification_attempt_at ASC NULLS FIRST, f.id
        LIMIT ${limit}
        FOR UPDATE OF f SKIP LOCKED
      ), attempted AS (
        UPDATE call_notification_followers f
        SET last_notification_attempt_at = clock_timestamp()
        FROM pending p WHERE f.id = p.follower_id
        RETURNING f.id
      )
      SELECT p.* FROM pending p JOIN attempted a ON a.id = p.follower_id
      ORDER BY p.last_notification_attempt_at ASC NULLS FIRST, p.follower_id
    `);
    const pending: PendingPush[] = [];
    // Situação que a conta não quer receber: conta como vista, sem aviso.
    const skipped: NotifiedState[] = [];
    for (const row of result.rows) {
      const state = callStateLabel(row.status, row.situation);
      const closed = row.closed_at !== null;
      if (row.last_notified === state && row.last_notified_closed === closed) continue;
      const item = { followerId: row.follower_id, state, closed };
      const dateOnlyClosure = row.last_notified === state && closed &&
        !shouldNotifyState('closed', { status: row.status, situation: row.situation });
      if ((!dateOnlyClosure && row.last_notified === state) ||
        !wantsAlert(row.saved_calls, { closedAt: row.closed_at, status: row.status, situation: row.situation },
          { label: row.last_notified, closed: row.last_notified_closed })) {
        skipped.push(item);
        continue;
      }
      pending.push({
        ...item,
        message: pushMessage(
          { callId: row.call_id, pushToken: row.push_token },
          { serviceType: row.service_type, status: row.status },
          state,
          dateOnlyClosure,
        ),
      });
    }
    await markNotified(db, skipped);
    return await sendPending(db, pending, customFetch);
  } catch (error) {
    console.error('[push] falha na caixa de saída de avisos:', error);
    return 0;
  }
}

// Avisa quem segue os chamados que mudaram de situação. Devolve quantos avisos
// foram aceitos pela Expo. Nunca lança: falha de envio não pode derrubar a
// sincronização que a chamou.
export async function notifyStatusChanges(
  db: Database,
  changes: CallStatusChange[],
  customFetch: typeof fetch = fetch,
): Promise<number> {
  if (changes.length === 0) return 0;
  try {
    const byCall = new Map(changes.map((change) => [change.callId, change]));
    const followers = await db
      .select({
        id: callNotificationFollowers.id,
        callId: callNotificationFollowers.callId,
        pushToken: callNotificationFollowers.pushToken,
        lastNotified: callNotificationFollowers.lastNotifiedStatus,
        lastNotifiedClosed: callNotificationFollowers.lastNotifiedClosed,
        closedAt: officialCalls.closedAt,
        savedCalls: notificationPreferences.savedCalls,
      })
      .from(callNotificationFollowers)
      .innerJoin(officialCalls, eq(officialCalls.id, callNotificationFollowers.callId))
      .leftJoin(
        notificationPreferences,
        and(
          eq(notificationPreferences.userId, callNotificationFollowers.userId),
          eq(notificationPreferences.municipalityId, officialCalls.municipalityId),
        ),
      )
      .where(inArray(callNotificationFollowers.callId, [...byCall.keys()]));

    const pending: PendingPush[] = [];
    const skipped: NotifiedState[] = [];
    for (const follower of followers) {
      const change = byCall.get(follower.callId);
      if (!change) continue;
      const state = callStateLabel(change.status, change.situation);
      const closed = follower.closedAt !== null;
      if (follower.lastNotified === state && follower.lastNotifiedClosed === closed) continue;
      const item = { followerId: follower.id, state, closed };
      const dateOnlyClosure = follower.lastNotified === state && closed && !shouldNotifyState('closed', change);
      if ((!dateOnlyClosure && follower.lastNotified === state) ||
        !wantsAlert(follower.savedCalls, { ...change, closedAt: follower.closedAt },
          { label: follower.lastNotified, closed: follower.lastNotifiedClosed })) {
        skipped.push(item);
        continue;
      }
      pending.push({
        ...item,
        message: pushMessage(follower, change, state, dateOnlyClosure),
      });
    }
    await markNotified(db, skipped);
    return await sendPending(db, pending, customFetch);
  } catch (error) {
    console.error('[push] falha ao enviar avisos de mudança de situação:', error);
    return 0;
  }
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** Aviso antes do prazo estimado vencer. */
export const DEADLINE_SOON_MS = 3 * DAY_MS;
/** Depois disso, um prazo vencido não gera mais aviso (ex.: ligou o tipo tarde). */
export const DEADLINE_DUE_WINDOW_MS = 2 * DAY_MS;

function formatDay(date: Date): string {
  return date.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' });
}

// Entrega e remove tokens que a Expo diz não existirem mais.
async function deliver<T extends { message: PushMessage }>(
  db: Database,
  items: T[],
  customFetch: typeof fetch,
): Promise<T[]> {
  if (items.length === 0) return [];
  const outcomes = await sendExpoPushBatch(items.map((item) => item.message), customFetch);
  const invalid = [...new Set(items.filter((_, i) => outcomes[i].deviceNotRegistered).map((item) => item.message.to))];
  if (invalid.length > 0) await db.delete(userPushTokens).where(inArray(userPushTokens.pushToken, invalid));
  return items.filter((_, i) => outcomes[i].ok);
}

/**
 * Prazo estimado dos salvos, para contas que ligaram o tipo: um aviso nos 3
 * dias antes e outro ao vencer (até 48h depois). No máximo dois por chamado e
 * aparelho; nada para chamado encerrado ou sem prazo. Nunca lança.
 */
export async function notifyDeadlines(
  db: Database,
  customFetch: typeof fetch = fetch,
  now: Date = new Date(),
): Promise<number> {
  try {
    const soonFrom = new Date(now.getTime() + DEADLINE_SOON_MS);
    const dueSince = new Date(now.getTime() - DEADLINE_DUE_WINDOW_MS);
    const result = await db.execute<{
      follower_id: string;
      call_id: string;
      push_token: string;
      service_type: string | null;
      service_subtype: string | null;
      status: string | null;
      situation: string | null;
      target_date: Date | string;
    }>(sql`
      SELECT f.id AS follower_id, f.call_id, f.push_token,
             c.service_type, c.service_subtype, c.official_status AS status,
             c.official_situation AS situation, c.target_date
      FROM call_notification_followers f
      JOIN official_calls c ON c.id = f.call_id
      JOIN notification_preferences np
        ON np.user_id = f.user_id AND np.municipality_id = c.municipality_id AND np.deadline
      WHERE c.target_date IS NOT NULL AND c.closed_at IS NULL
        AND (
          (f.deadline_notified IS NULL AND c.target_date > ${now.toISOString()}::timestamptz
            AND c.target_date <= ${soonFrom.toISOString()}::timestamptz)
          OR (f.deadline_notified IS DISTINCT FROM 'due' AND c.target_date <= ${now.toISOString()}::timestamptz
            AND c.target_date >= ${dueSince.toISOString()}::timestamptz)
        )
    `);
    const items: Array<{ followerId: string; stage: 'soon' | 'due'; message: PushMessage }> = [];
    for (const row of result.rows) {
      if (isOfficialCallClosed({ closedAt: null, officialStatus: row.status, officialSituation: row.situation } as OfficialCall)) continue;
      const target = new Date(row.target_date);
      const stage = target.getTime() <= now.getTime() ? 'due' : 'soon';
      const subject = row.service_subtype?.trim() || row.service_type?.trim() || 'Chamado do 1746';
      items.push({
        followerId: row.follower_id,
        stage,
        message: {
          to: row.push_token,
          title: stage === 'due' ? 'Prazo estimado vencido' : 'Prazo estimado perto de vencer',
          body: stage === 'due'
            ? `${subject}: o prazo estimado venceu sem encerramento publicado.`
            : `${subject}: o prazo estimado vence em ${formatDay(target)}.`,
          data: { callId: row.call_id, kind: 'deadline' },
        },
      });
    }
    const delivered = await deliver(db, items, customFetch);
    for (const stage of ['soon', 'due'] as const) {
      const ids = delivered.filter((item) => item.stage === stage).map((item) => item.followerId);
      if (ids.length > 0)
        await db.update(callNotificationFollowers)
          .set({ deadlineNotified: stage })
          .where(inArray(callNotificationFollowers.id, ids));
    }
    return delivered.length;
  } catch (error) {
    console.error('[push] falha nos avisos de prazo:', error);
    return 0;
  }
}

/**
 * Limite de bairro do mapa (`rio-neighborhood:NNN`) para o bairro do resumo:
 * primeiro o código do 1746 registrado como apelido, depois o nome.
 */
async function boundaryFor(db: Database, name: string, code: string | null): Promise<string | null> {
  const result = await db.execute<{ id: string }>(sql`
    SELECT id FROM (
      SELECT a.boundary_id AS id, 0 AS rank FROM territorial_boundary_aliases a
      WHERE a.source_id = 'rio1746' AND a.external_code = ${code}
      UNION ALL
      SELECT b.id, 1 FROM territorial_boundaries b
      WHERE b.id LIKE 'rio-neighborhood:%'
        AND official_search_fold(b.name) = official_search_fold(${name})
    ) found ORDER BY rank, id LIMIT 1
  `);
  return result.rows[0]?.id ?? null;
}

/**
 * Resumo diário de chamados de zeladoria importados no bairro do CEP, para as
 * contas que ligaram o tipo. Um aviso por aparelho; sem chamados novos, não
 * avisa, mas avança a janela. Cada aparelho preserva a janela da própria
 * tentativa até que ela seja processada. Nunca lança.
 */
export async function notifyNeighborhoodDigest(
  db: Database,
  customFetch: typeof fetch = fetch,
  now: Date = new Date(),
): Promise<number> {
  try {
    const accounts = await db
      .select({
        userId: notificationPreferences.userId,
        municipalityId: notificationPreferences.municipalityId,
        since: notificationPreferences.neighborhoodDigestUntil,
        neighborhood: users.neighborhood,
      })
      .from(notificationPreferences)
      .innerJoin(users, eq(users.id, notificationPreferences.userId))
      .where(and(
        eq(notificationPreferences.neighborhoodDigest, true),
        sql`nullif(btrim(${users.neighborhood}), '') IS NOT NULL`,
      ));
    if (accounts.length === 0) return 0;
    const zeladoria = await zeladoriaCondition(db);
    let sent = 0;
    for (const account of accounts) {
      const neighborhood = account.neighborhood!.trim();
      const defaultSince = account.since ?? new Date(now.getTime() - DAY_MS);
      const tokens = await db
        .select({ token: userPushTokens.pushToken, since: userPushTokens.neighborhoodDigestUntil })
        .from(userPushTokens)
        .where(and(eq(userPushTokens.userId, account.userId), eq(userPushTokens.municipalityId, account.municipalityId)));
      const windows = new Map<number, string[]>();
      for (const { token, since } of tokens) {
        const key = (since ?? defaultSince).getTime();
        const batch = windows.get(key);
        if (batch) batch.push(token);
        else windows.set(key, [token]);
      }
      let advanced = false;
      for (const [timestamp, batch] of windows) {
        const since = new Date(timestamp);
        const [{ total, code }] = await db
          .select({ total: count(), code: sql<string | null>`max(${officialCalls.neighborhoodId})` })
          .from(officialCalls)
          .where(and(
            zeladoria,
            eq(officialCalls.municipalityId, account.municipalityId),
            sql`official_search_fold(${officialCalls.neighborhoodName}) = official_search_fold(${neighborhood})`,
            gt(officialCalls.importedAt, since),
            lte(officialCalls.importedAt, now),
          ));
        const neighborhoodId = total === 0 ? null : await boundaryFor(db, neighborhood, code);
        const delivered = total === 0 ? [] : await deliver(db, batch.map((token) => ({
          message: {
            to: token,
            title: 'Chamados novos no seu bairro',
            body: `${total} ${total === 1 ? 'chamado novo' : 'chamados novos'} em ${neighborhood}.`,
            data: { neighborhood, neighborhoodId, kind: 'neighborhood' },
          },
        })), customFetch);
        const completed = total === 0 ? batch : delivered.map(({ message }) => message.to);
        const completedSet = new Set(completed);
        const pending = batch.filter((token) => !completedSet.has(token));
        const updateTokens = async (ids: string[], until: Date) => {
          if (!ids.length) return;
          await db.update(userPushTokens).set({ neighborhoodDigestUntil: until })
            .where(and(
              eq(userPushTokens.userId, account.userId),
              eq(userPushTokens.municipalityId, account.municipalityId),
              inArray(userPushTokens.pushToken, ids),
            ));
        };
        await updateTokens(completed, now);
        // Guarda a janela da tentativa, inclusive para um token recém-registrado.
        await updateTokens(pending, since);
        advanced ||= completed.length > 0;
        sent += delivered.length;
      }
      if (advanced) {
        await db.update(notificationPreferences)
          .set({ neighborhoodDigestUntil: now })
          .where(and(
            eq(notificationPreferences.userId, account.userId),
            eq(notificationPreferences.municipalityId, account.municipalityId),
          ));
      }
    }
    return sent;
  } catch (error) {
    console.error('[push] falha no resumo do bairro:', error);
    return 0;
  }
}

const DEFAULT_PREFERENCES: NotificationPreferencesUpdate = {
  savedCalls: 'all',
  deadline: false,
  neighborhoodDigest: false,
};

const tokenSchema = { type: 'string', minLength: 20, maxLength: 200 };
const callIdSchema = { type: 'string', minLength: 1, maxLength: 100 };

export function registerNotificationRoutes(
  app: FastifyInstance,
  options: {
    db: Database;
  },
) {
  const { db } = options;

  const sessionScope = (req: FastifyRequest) => {
    if (!req.user) throw httpError(401, 'Entre para continuar.');
    if (!req.user.municipality) throw httpError(403, 'Confirme seu município pelo CEP para continuar.');
    return { userId: req.user.id, municipalityId: req.user.municipality.id };
  };

  const readPreferences = async (userId: string, municipalityId: string): Promise<NotificationPreferences> => {
    const [row] = await db
      .select({
        savedCalls: notificationPreferences.savedCalls,
        deadline: notificationPreferences.deadline,
        neighborhoodDigest: notificationPreferences.neighborhoodDigest,
      })
      .from(notificationPreferences)
      .where(and(eq(notificationPreferences.userId, userId), eq(notificationPreferences.municipalityId, municipalityId)))
      .limit(1);
    const [account] = await db.select({ neighborhood: users.neighborhood }).from(users).where(eq(users.id, userId)).limit(1);
    return { ...(row ?? DEFAULT_PREFERENCES), neighborhood: account?.neighborhood?.trim() || null };
  };

  // Escolhas de avisos da conta no município da sessão. Sem linha: padrões.
  app.get('/api/v1/notifications/preferences', async (req) => {
    const { userId, municipalityId } = sessionScope(req);
    return ok(await readPreferences(userId, municipalityId));
  });

  app.put<{ Body: NotificationPreferencesUpdate }>(
    '/api/v1/notifications/preferences',
    {
      schema: {
        body: {
          type: 'object',
          required: ['savedCalls', 'deadline', 'neighborhoodDigest'],
          additionalProperties: false,
          properties: {
            savedCalls: { type: 'string', enum: ['all', 'closed', 'off'] },
            deadline: { type: 'boolean' },
            neighborhoodDigest: { type: 'boolean' },
          },
        },
      },
    },
    async (req) => {
      const { userId, municipalityId } = sessionScope(req);
      const { savedCalls, deadline } = req.body;
      const now = new Date();
      await db.transaction(async (tx) => {
        const [account] = await tx.select({ neighborhood: users.neighborhood }).from(users).where(eq(users.id, userId)).limit(1);
        // Sem bairro no perfil o resumo não tem o que contar: fica desligado.
        const neighborhoodDigest = req.body.neighborhoodDigest && Boolean(account?.neighborhood?.trim());
        const [previous] = await tx
          .select({ neighborhoodDigest: notificationPreferences.neighborhoodDigest })
          .from(notificationPreferences)
          .where(and(eq(notificationPreferences.userId, userId), eq(notificationPreferences.municipalityId, municipalityId)))
          .for('update')
          .limit(1);
        // Ao religar, o resumo conta a partir de agora, não desde o último envio.
        const restart = neighborhoodDigest && !previous?.neighborhoodDigest;
        const values = {
          savedCalls,
          deadline,
          neighborhoodDigest,
          updatedAt: now,
          ...(restart ? { neighborhoodDigestUntil: now } : {}),
        };
        await tx
          .insert(notificationPreferences)
          .values({ userId, municipalityId, ...values })
          .onConflictDoUpdate({
            target: [notificationPreferences.userId, notificationPreferences.municipalityId],
            set: values,
          });
        if (restart)
          await tx.update(userPushTokens).set({ neighborhoodDigestUntil: null })
            .where(and(eq(userPushTokens.userId, userId), eq(userPushTokens.municipalityId, municipalityId)));
      });
      return ok(await readPreferences(userId, municipalityId));
    },
  );

  // Sair da conta neste aparelho: o token deixa de receber avisos da conta.
  // Só apaga o token se ele for desta conta (outra conta não desliga o aparelho
  // de ninguém). Os avisos que ele seguia saem junto (ON DELETE CASCADE).
  app.delete<{ Body: { token: string } }>(
    '/api/v1/notifications/register-token',
    {
      schema: {
        body: {
          type: 'object',
          required: ['token'],
          additionalProperties: false,
          properties: { token: tokenSchema },
        },
      },
    },
    async (req) => {
      await db
        .delete(userPushTokens)
        .where(
          and(
            eq(userPushTokens.pushToken, req.body.token),
            eq(userPushTokens.userId, req.user!.id),
          ),
        );
      return ok(null);
    },
  );

  // Registra o token do aparelho para a conta logada. Trocar de conta no mesmo
  // aparelho é legítimo: o token passa para a conta nova e os avisos que a
  // conta anterior tinha neste aparelho deixam de existir.
  app.post<{ Body: PushTokenRegistrationPayload }>(
    '/api/v1/notifications/register-token',
    {
      schema: {
        body: {
          type: 'object',
          required: ['token', 'platform'],
          additionalProperties: false,
          properties: {
            token: tokenSchema,
            platform: { type: 'string', enum: ['android', 'ios'] },
            municipalityId: { type: 'string', pattern: '^[0-9]{7}$' },
          },
        },
      },
    },
    async (req) => {
      const { token, platform } = req.body;
      if (!isExpoPushToken(token))
        throw httpError(400, 'Token de avisos inválido.');
      const user = req.user!;
      const municipalityId = user.municipality!.id;

      await db.transaction(async (tx) => {
        const [existing] = await tx
          .select({ userId: userPushTokens.userId })
          .from(userPushTokens)
          .where(eq(userPushTokens.pushToken, token))
          .limit(1);
        if (existing && existing.userId !== user.id)
          await tx
            .delete(callNotificationFollowers)
            .where(eq(callNotificationFollowers.pushToken, token));
        await tx
          .insert(userPushTokens)
          .values({
            id: randomUUID(),
            userId: user.id,
            pushToken: token,
            platform,
            municipalityId,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: userPushTokens.pushToken,
            set: {
              userId: user.id,
              platform,
              municipalityId,
              neighborhoodDigestUntil: sql`CASE
                WHEN ${userPushTokens.userId} = ${user.id} AND ${userPushTokens.municipalityId} = ${municipalityId}
                THEN ${userPushTokens.neighborhoodDigestUntil}
                ELSE NULL
              END`,
              updatedAt: new Date(),
            },
          });
      });

      return ok({ message: 'Token registrado com sucesso.' });
    },
  );

  const ownsToken = async (token: string, userId: string) => {
    const [row] = await db
      .select({ id: userPushTokens.id })
      .from(userPushTokens)
      .where(
        and(
          eq(userPushTokens.pushToken, token),
          eq(userPushTokens.userId, userId),
        ),
      )
      .limit(1);
    return Boolean(row);
  };

  // Começar a seguir um chamado. O token precisa ser de um aparelho da conta.
  app.post<{ Body: FollowCallNotificationPayload }>(
    '/api/v1/notifications/follow-call',
    {
      schema: {
        body: {
          type: 'object',
          required: ['callId', 'token'],
          additionalProperties: false,
          properties: { callId: callIdSchema, token: tokenSchema },
        },
      },
    },
    async (req) => {
      const { callId, token } = req.body;
      const user = req.user!;

      const [call] = await db
        .select({
          id: officialCalls.id,
          officialStatus: officialCalls.officialStatus,
          officialSituation: officialCalls.officialSituation,
          closedAt: officialCalls.closedAt,
        })
        .from(officialCalls)
        .where(eq(officialCalls.id, callId))
        .limit(1);
      if (!call)
        throw httpError(404, 'Chamado oficial não encontrado.');

      if (!(await ownsToken(token, user.id)))
        throw httpError(403, 'Este aparelho não está registrado na sua conta.');

      const [existing] = await db
        .select({ id: callNotificationFollowers.id })
        .from(callNotificationFollowers)
        .where(and(eq(callNotificationFollowers.callId, callId), eq(callNotificationFollowers.pushToken, token)))
        .limit(1);
      if (existing) return ok({ message: 'Notificações ativadas para este chamado.' });

      const [{ total }] = await db
        .select({ total: count() })
        .from(callNotificationFollowers)
        .where(eq(callNotificationFollowers.pushToken, token));
      if (total >= MAX_FOLLOWS_PER_TOKEN)
        throw httpError(400, 'Você já acompanha o máximo de chamados com avisos.');

      await db
        .insert(callNotificationFollowers)
        .values({
          id: randomUUID(),
          callId,
          pushToken: token,
          userId: user.id,
          lastNotifiedClosed: call.closedAt !== null,
          lastNotifiedStatus: callStateLabel(
            call.officialStatus,
            call.officialSituation,
          ),
        })
        .onConflictDoNothing();

      return ok({ message: 'Notificações ativadas para este chamado.' });
    },
  );

  app.delete<{ Body: UnfollowCallNotificationPayload }>(
    '/api/v1/notifications/follow-call',
    {
      schema: {
        body: {
          type: 'object',
          required: ['callId', 'token'],
          additionalProperties: false,
          properties: { callId: callIdSchema, token: tokenSchema },
        },
      },
    },
    async (req) => {
      const { callId, token } = req.body;
      if (!(await ownsToken(token, req.user!.id)))
        throw httpError(403, 'Este aparelho não está registrado na sua conta.');

      await db
        .delete(callNotificationFollowers)
        .where(
          and(
            eq(callNotificationFollowers.callId, callId),
            eq(callNotificationFollowers.pushToken, token),
          ),
        );

      return ok({ message: 'Notificações desativadas para este chamado.' });
    },
  );
}
