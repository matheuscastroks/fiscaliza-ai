import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { buildApp } from '../src/app.js';
import { database, type Database } from '../src/db.js';
import { importPartition } from '../src/integrations/rio1746/importer.js';
import { applyMigrations } from '../src/migrations.js';
import {
  notifyDeadlines,
  notifyNeighborhoodDigest,
  notifyPendingFollowers,
  shouldNotifyState,
} from '../src/notifications.js';
import { callNotificationFollowers, notificationPreferences, officialCalls, users } from '../src/schema.js';
import { bigQueryFixture } from './bigquery-fixture.js';
import { createCitizen } from './helpers.js';

const DAY = 24 * 60 * 60 * 1000;

const row = (id: string, status: string, situation: string, neighborhood = 'Centro') => ({
  id_chamado: id,
  data_inicio: '2026-09-20T10:00:00',
  tipo: 'Iluminação Pública',
  subtipo: 'Reparo de luminária',
  status,
  situacao: situation,
  latitude: -22.91,
  longitude: -43.2,
  nome_bairro: neighborhood,
  data_particao: '2026-09-20',
});

async function setup(t: import('node:test').TestContext) {
  const app = await buildApp();
  const { db, pool } = database();
  const externalIds: string[] = [];
  t.after(async () => {
    if (externalIds.length > 0)
      await db.delete(officialCalls).where(inArray(officialCalls.externalId, externalIds));
    await app.close();
    await pool.end();
  });
  await applyMigrations(pool);
  return { app, db, externalIds };
}

// Expo de mentira para testar rejeições temporárias por aparelho.
function expo(accept = true, failingToken?: string) {
  const sent: Array<{ to: string; title: string; body: string; data: Record<string, unknown> }> = [];
  const fetcher = (async (_url: unknown, init?: RequestInit) => {
    const messages = JSON.parse(init!.body as string) as typeof sent;
    if (!accept) return { ok: false, status: 503 } as Response;
    sent.push(...messages);
    return {
      ok: true,
      status: 200,
      json: async () => ({ data: messages.map(({ to }) => to === failingToken
        ? { status: 'error', details: { error: 'MessageRateExceeded' } }
        : { status: 'ok', id: randomUUID() }) }),
    } as unknown as Response;
  }) as typeof fetch;
  return { sent, fetcher };
}

async function citizenFollowing(
  app: Awaited<ReturnType<typeof buildApp>>,
  db: Database,
  callId: string,
) {
  const user = await createCitizen(app, db);
  const token = `ExponentPushToken[${randomUUID()}]`;
  const register = await app.inject({
    method: 'POST',
    url: '/api/v1/notifications/register-token',
    headers: user.headers,
    payload: { token, platform: 'android' },
  });
  assert.equal(register.statusCode, 200, register.body);
  const follow = await app.inject({
    method: 'POST',
    url: '/api/v1/notifications/follow-call',
    headers: user.headers,
    payload: { callId, token },
  });
  assert.equal(follow.statusCode, 200, follow.body);
  return { ...user, token };
}

const put = (app: Awaited<ReturnType<typeof buildApp>>, headers: Record<string, string>, payload: unknown) =>
  app.inject({ method: 'PUT', url: '/api/v1/notifications/preferences', headers, payload: payload as object });

test('regra de situação: padrão é toda mudança; "closed" só no encerramento; "off" nunca', () => {
  const open = { status: 'Em andamento', situation: 'Não Encerrado' };
  const closed = { status: 'Fechado', situation: 'Encerrado' };
  assert.equal(shouldNotifyState(null, open), true);
  assert.equal(shouldNotifyState('all', open), true);
  assert.equal(shouldNotifyState('closed', open), false);
  assert.equal(shouldNotifyState('closed', closed), true);
  assert.equal(shouldNotifyState('closed', { ...open, closedAt: new Date() }), true);
  assert.equal(shouldNotifyState('off', closed), false);
});

test(
  'PostgreSQL: preferências têm padrão, validação, isolamento por conta e exigem sessão',
  { skip: !process.env.DATABASE_URL },
  async (t) => {
    const { app, db } = await setup(t);
    const a = await createCitizen(app, db);
    const b = await createCitizen(app, db);

    const anonymous = await app.inject({ method: 'GET', url: '/api/v1/notifications/preferences' });
    assert.equal(anonymous.statusCode, 401);
    assert.equal((await put(app, {}, { savedCalls: 'off', deadline: true, neighborhoodDigest: true })).statusCode, 401);

    const initial = await app.inject({ method: 'GET', url: '/api/v1/notifications/preferences', headers: a.headers });
    assert.equal(initial.statusCode, 200, initial.body);
    assert.deepEqual(initial.json().data, { savedCalls: 'all', deadline: false, neighborhoodDigest: false, neighborhood: null });

    assert.equal((await put(app, a.headers, { savedCalls: 'sometimes', deadline: true, neighborhoodDigest: false })).statusCode, 400);
    assert.equal((await put(app, a.headers, { savedCalls: 'off', deadline: true })).statusCode, 400);
    assert.equal((await put(app, a.headers, { savedCalls: 'off', deadline: true, neighborhoodDigest: false, userId: b.id })).statusCode, 400);

    await db.update(users).set({ neighborhood: 'Santa Cruz' }).where(eq(users.id, a.id));
    const saved = await put(app, a.headers, { savedCalls: 'closed', deadline: true, neighborhoodDigest: true });
    assert.equal(saved.statusCode, 200, saved.body);
    assert.deepEqual(saved.json().data, { savedCalls: 'closed', deadline: true, neighborhoodDigest: true, neighborhood: 'Santa Cruz' });
    // Repetir não duplica (chave por conta e município).
    assert.equal((await put(app, a.headers, { savedCalls: 'closed', deadline: true, neighborhoodDigest: true })).statusCode, 200);
    assert.equal(
      (await db.select().from(notificationPreferences).where(eq(notificationPreferences.userId, a.id))).length,
      1,
    );

    // Outra conta continua com os padrões e não enxerga a escolha de A.
    const other = await app.inject({ method: 'GET', url: '/api/v1/notifications/preferences', headers: b.headers });
    assert.deepEqual(other.json().data, { savedCalls: 'all', deadline: false, neighborhoodDigest: false, neighborhood: null });

    // Sem município confirmado, não há escopo para gravar.
    const noCity = await createCitizen(app, db, null);
    assert.equal((await put(app, noCity.headers, { savedCalls: 'off', deadline: false, neighborhoodDigest: false })).statusCode, 403);
  },
);

test(
  'PostgreSQL: "Só quando encerrar" não avisa o intermediário, avisa o encerramento uma vez; "Desligado" nunca',
  { skip: !process.env.DATABASE_URL },
  async (t) => {
    const { app, db, externalIds } = await setup(t);
    const id = `pref-${randomUUID()}`;
    externalIds.push(id);
    await importPartition(bigQueryFixture(() => [row(id, 'Aberto', 'Não Encerrado')]), db, '2026-09-20', { pageSize: 10 });
    const callId = `rio1746-${id}`;
    const closedOnly = await citizenFollowing(app, db, callId);
    const off = await citizenFollowing(app, db, callId);
    const all = await citizenFollowing(app, db, callId);
    assert.equal((await put(app, closedOnly.headers, { savedCalls: 'closed', deadline: false, neighborhoodDigest: false })).statusCode, 200);
    assert.equal((await put(app, off.headers, { savedCalls: 'off', deadline: false, neighborhoodDigest: false })).statusCode, 200);

    const { sent, fetcher } = expo();
    await importPartition(bigQueryFixture(() => [row(id, 'Em andamento', 'Em execução')]), db, '2026-09-20', { pageSize: 10 });
    await notifyPendingFollowers(db, fetcher);
    assert.deepEqual(sent.map((m) => m.to), [all.token], 'só quem quer toda mudança recebe o intermediário');
    await notifyPendingFollowers(db, fetcher);
    assert.equal(sent.length, 1, 'situação pulada conta como vista, sem aviso depois');

    await db.update(officialCalls).set({ closedAt: new Date('2026-09-20T12:00:00Z') }).where(eq(officialCalls.id, callId));
    await notifyPendingFollowers(db, fetcher);
    await notifyPendingFollowers(db, fetcher);
    const closing = sent.slice(1).map((m) => m.to).sort();
    assert.deepEqual(closing, [all.token, closedOnly.token].sort(), 'encerramento uma vez para "all" e "closed"');
    assert.ok(sent.slice(1).every((message) => message.body.includes('encerramento')));
    assert.ok(!sent.some((m) => m.to === off.token));

    // Status oficial chega depois da data: "toda mudança" recebe, "só quando
    // encerrar" já foi avisado do encerramento e não recebe de novo.
    await importPartition(bigQueryFixture(() => [row(id, 'Fechado', 'Encerrado')]), db, '2026-09-20', { pageSize: 10 });
    await db.update(officialCalls).set({ closedAt: new Date('2026-09-20T12:00:00Z') }).where(eq(officialCalls.id, callId));
    await notifyPendingFollowers(db, fetcher);
    assert.deepEqual(sent.slice(3).map((m) => m.to), [all.token], 'encerramento não se repete para "closed"');
  },
);

test(
  'PostgreSQL: prazo avisa 3 dias antes e ao vencer, no máximo dois, nada encerrado ou sem escolha',
  { skip: !process.env.DATABASE_URL },
  async (t) => {
    const { app, db, externalIds } = await setup(t);
    const ids = [`prazo-${randomUUID()}`, `prazo-${randomUUID()}`];
    externalIds.push(...ids);
    await importPartition(
      bigQueryFixture(() => ids.map((id) => row(id, 'Aberto', 'Não Encerrado'))),
      db,
      '2026-09-20',
      { pageSize: 10 },
    );
    const [openId, closedId] = ids.map((id) => `rio1746-${id}`);
    const now = new Date('2026-10-10T12:00:00Z');
    const target = new Date(now.getTime() + 2 * DAY);
    await db.update(officialCalls).set({ targetDate: target }).where(inArray(officialCalls.id, [openId, closedId]));
    await db.update(officialCalls)
      .set({ closedAt: new Date('2026-10-01T00:00:00Z'), officialSituation: 'Encerrado' })
      .where(eq(officialCalls.id, closedId));

    const wants = await citizenFollowing(app, db, openId);
    const app2 = await app.inject({
      method: 'POST',
      url: '/api/v1/notifications/follow-call',
      headers: wants.headers,
      payload: { callId: closedId, token: wants.token },
    });
    assert.equal(app2.statusCode, 200);
    const ignores = await citizenFollowing(app, db, openId);
    assert.equal((await put(app, wants.headers, { savedCalls: 'all', deadline: true, neighborhoodDigest: false })).statusCode, 200);

    // Fora da janela (mais de 3 dias antes): nada.
    const early = expo();
    await notifyDeadlines(db, early.fetcher, new Date(target.getTime() - 4 * DAY));
    assert.equal(early.sent.filter((m) => m.to === wants.token || m.to === ignores.token).length, 0);

    // Falha na Expo não marca: tenta de novo.
    const down = expo(false);
    await notifyDeadlines(db, down.fetcher, now);
    const { sent, fetcher } = expo();
    await notifyDeadlines(db, fetcher, now);
    await notifyDeadlines(db, fetcher, new Date(now.getTime() + DAY));
    const mine = () => sent.filter((m) => m.to === wants.token || m.to === ignores.token);
    assert.equal(mine().length, 1, 'um aviso antes de vencer, sem repetir');
    assert.equal(mine()[0].to, wants.token);
    assert.equal(mine()[0].data.callId, openId);
    assert.match(mine()[0].title, /perto de vencer/);

    await notifyDeadlines(db, fetcher, new Date(target.getTime() + 60 * 60 * 1000));
    await notifyDeadlines(db, fetcher, new Date(target.getTime() + 2 * 60 * 60 * 1000));
    assert.equal(mine().length, 2, 'um aviso ao vencer, sem repetir');
    assert.match(mine()[1].title, /vencido/);

    const [follower] = await db.select().from(callNotificationFollowers).where(and(
      eq(callNotificationFollowers.callId, openId),
      eq(callNotificationFollowers.pushToken, wants.token),
    ));
    assert.equal(follower.deadlineNotified, 'due');
  },
);

test(
  'PostgreSQL: prazo vencido há mais de 48h não gera aviso ao ligar o tipo depois',
  { skip: !process.env.DATABASE_URL },
  async (t) => {
    const { app, db, externalIds } = await setup(t);
    const id = `prazo-velho-${randomUUID()}`;
    externalIds.push(id);
    await importPartition(bigQueryFixture(() => [row(id, 'Aberto', 'Não Encerrado')]), db, '2026-09-20', { pageSize: 10 });
    const callId = `rio1746-${id}`;
    const now = new Date('2026-10-10T12:00:00Z');
    await db.update(officialCalls).set({ targetDate: new Date(now.getTime() - 5 * DAY) }).where(eq(officialCalls.id, callId));
    const user = await citizenFollowing(app, db, callId);
    await put(app, user.headers, { savedCalls: 'all', deadline: true, neighborhoodDigest: false });
    const { sent, fetcher } = expo();
    await notifyDeadlines(db, fetcher, now);
    assert.equal(sent.filter((m) => m.to === user.token).length, 0);
  },
);

test(
  'PostgreSQL: resumo do bairro conta zeladoria nova no bairro do CEP, sem CEP não avisa e sem novidade só avança',
  { skip: !process.env.DATABASE_URL },
  async (t) => {
    const { app, db, externalIds } = await setup(t);
    const neighborhood = `Bairro ${randomUUID().slice(0, 8)}`;
    const ids = [`bairro-${randomUUID()}`, `bairro-${randomUUID()}`, `fora-${randomUUID()}`];
    externalIds.push(...ids);

    const register = async (withNeighborhood: string | null) => {
      const user = await createCitizen(app, db);
      const token = `ExponentPushToken[${randomUUID()}]`;
      await app.inject({
        method: 'POST',
        url: '/api/v1/notifications/register-token',
        headers: user.headers,
        payload: { token, platform: 'android' },
      });
      await db.update(users).set({ neighborhood: withNeighborhood }).where(eq(users.id, user.id));
      await put(app, user.headers, { savedCalls: 'all', deadline: false, neighborhoodDigest: true });
      return { ...user, token };
    };
    const boundaryId = `rio-neighborhood:9${String(Math.floor(Math.random() * 100)).padStart(2, '0')}`;
    const sourceId = 'teste-limites-avisos';
    await db.execute(sql`
      INSERT INTO data_sources (id, name, provider, official_url)
      VALUES (${sourceId}, 'Limites de teste', 'teste', 'https://example.test')
      ON CONFLICT (id) DO NOTHING
    `);
    await db.execute(sql`
      INSERT INTO territorial_boundaries (id, source_id, external_id, name, geometry)
      VALUES (${boundaryId}, ${sourceId}, ${`teste-${randomUUID()}`}, ${neighborhood.toUpperCase()},
              '{"type":"Polygon","coordinates":[[[-43.2,-22.9],[-43.1,-22.9],[-43.1,-22.8],[-43.2,-22.9]]]}'::jsonb)
      ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name
    `);
    const resident = await register(neighborhood);
    const noCep = await register(null);
    const retryToken = `ExponentPushToken[${randomUUID()}]`;
    const secondDevice = await app.inject({
      method: 'POST',
      url: '/api/v1/notifications/register-token',
      headers: resident.headers,
      payload: { token: retryToken, platform: 'ios' },
    });
    assert.equal(secondDevice.statusCode, 200);

    const t0 = new Date();
    // Nada importado ainda: não avisa e avança a janela.
    const empty = expo();
    await notifyNeighborhoodDigest(db, empty.fetcher, t0);
    assert.equal(empty.sent.filter((m) => m.to === resident.token).length, 0);
    const [afterEmpty] = await db.select().from(notificationPreferences).where(eq(notificationPreferences.userId, resident.id));
    assert.equal(afterEmpty.neighborhoodDigestUntil?.getTime(), t0.getTime());

    await importPartition(
      bigQueryFixture(() => [
        row(ids[0], 'Aberto', 'Não Encerrado', neighborhood),
        row(ids[1], 'Aberto', 'Não Encerrado', neighborhood.toUpperCase()),
        row(ids[2], 'Aberto', 'Não Encerrado', 'Outro bairro'),
      ]),
      db,
      '2026-09-20',
      { pageSize: 10 },
    );
    const t1 = new Date(Date.now() + 1000);
    const { sent, fetcher } = expo(true, retryToken);
    assert.equal(await notifyNeighborhoodDigest(db, fetcher, t1), 1);
    const mine = sent.filter((m) => m.to === resident.token);
    assert.equal(mine.length, 1);
    assert.equal(mine[0].body, `2 chamados novos em ${neighborhood}.`);
    assert.equal(mine[0].data.neighborhood, neighborhood);
    assert.equal(mine[0].data.neighborhoodId, boundaryId, 'toque abre o limite do bairro no mapa');
    assert.equal(sent.filter((m) => m.to === noCep.token).length, 0, 'sem CEP, nada');

    // Só o aparelho com falha temporária repete a janela anterior.
    const retry = expo();
    assert.equal(await notifyNeighborhoodDigest(db, retry.fetcher, new Date(t1.getTime() + 1000)), 1);
    assert.deepEqual(retry.sent.map(({ to }) => to), [retryToken]);
    assert.equal(retry.sent[0].body, `2 chamados novos em ${neighborhood}.`);

    // Desligar e religar conta a partir de agora, sem somar o período desligado.
    await put(app, resident.headers, { savedCalls: 'all', deadline: false, neighborhoodDigest: false });
    await db.update(notificationPreferences).set({ neighborhoodDigestUntil: new Date(0) })
      .where(eq(notificationPreferences.userId, resident.id));
    await put(app, resident.headers, { savedCalls: 'all', deadline: false, neighborhoodDigest: true });
    const again = expo();
    assert.equal(await notifyNeighborhoodDigest(db, again.fetcher, new Date(Date.now() + 2000)), 0);

    // Sem bairro no perfil, o resumo não fica gravado como ligado.
    const saved = await put(app, noCep.headers, { savedCalls: 'all', deadline: false, neighborhoodDigest: true });
    assert.equal(saved.json().data.neighborhoodDigest, false);
    await db.execute(sql`DELETE FROM territorial_boundaries WHERE id = ${boundaryId}`);
  },
);

test(
  'PostgreSQL: migração cria preferências e marca de prazo com restrições',
  { skip: !process.env.DATABASE_URL },
  async (t) => {
    const { app, db } = await setup(t);
    const user = await createCitizen(app, db);
    await assert.rejects(
      db.insert(notificationPreferences).values({
        userId: user.id,
        municipalityId: '3304557',
        savedCalls: 'sometimes' as never,
      }),
    );
  },
);
