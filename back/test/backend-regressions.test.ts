import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test, type TestContext } from 'node:test';
import { BigQuery } from '@google-cloud/bigquery';
import { eq, inArray } from 'drizzle-orm';
import { buildApp } from '../src/app.js';
import { database, type Database } from '../src/db.js';
import { applyMigrations } from '../src/migrations.js';
import { importTrackedCalls } from '../src/integrations/rio1746/importer.js';
import { listTrackedOpenCalls } from '../src/integrations/rio1746/sync.js';
import { notifyPendingFollowers } from '../src/notifications.js';
import { buildJobs, dueJobs, initialLastRunDay, runDueJobs } from '../src/scheduler.js';
import {
  callNotificationFollowers, officialCalls, savedCalls, sourceSyncRuns, userPushTokens, users,
} from '../src/schema.js';
import { bigQueryFixture } from './bigquery-fixture.js';
import { createCitizen } from './helpers.js';

const integration = { skip: !process.env.DATABASE_URL };

async function setup(t: TestContext, count: number) {
  const app = await buildApp();
  const { db, pool } = database();
  const prefix = `regression-${randomUUID()}`;
  const ids = Array.from({ length: count }, (_, i) => `${prefix}-${i}`);
  const accounts: string[] = [];
  const cleanups: Array<() => Promise<unknown>> = [];
  t.after(async () => {
    for (const cleanup of cleanups) await cleanup();
    if (accounts.length) await db.delete(users).where(inArray(users.id, accounts));
    if (ids.length) await db.delete(officialCalls).where(inArray(officialCalls.id, ids));
    await app.close();
    await pool.end();
  });
  await applyMigrations(pool);
  const owner = await createCitizen(app, db);
  accounts.push(owner.id);
  for (let start = 0; start < ids.length; start += 200) {
    await db.insert(officialCalls).values(ids.slice(start, start + 200).map((id) => ({
      id, externalId: id, serviceType: 'Iluminação', serviceSubtype: 'Reparo',
      officialStatus: 'Aberto', openedAt: new Date('2026-09-01T13:00:00Z'),
      sourcePartitionDate: '2026-09-01',
    })));
  }
  return { app, db, pool, ids, owner, accounts, prefix, cleanups };
}

async function registerDevice(db: Database, ownerId: string) {
  const token = `ExpoPushToken[${randomUUID()}]`;
  await db.insert(userPushTokens).values({
    id: randomUUID(), userId: ownerId, pushToken: token,
    platform: 'android', municipalityId: '3304557',
  });
  return token;
}

function expoDelivery(sent: string[], failedCall?: string): typeof fetch {
  return async (_url, init) => {
    const messages = JSON.parse(String(init?.body)) as Array<{ data: { callId: string } }>;
    sent.push(...messages.map((item) => item.data.callId));
    return Response.json({ data: messages.map((item) => item.data.callId === failedCall
      ? { status: 'error', message: 'Falha temporária' }
      : { status: 'ok', id: randomUUID() }) });
  };
}

test('regressão: a fila limita pendentes, normaliza estados e avança sem duplicar avisos', integration, async (t) => {
  const { db, ids, owner, prefix } = await setup(t, 3);
  const token = await registerDevice(db, owner.id);
  await db.update(officialCalls).set({
    officialStatus: '\t Aberto \n', officialSituation: '\u00a0 Em execução \ufeff',
  }).where(eq(officialCalls.id, ids[0]));
  await db.update(officialCalls).set({ officialStatus: null, officialSituation: ' \t ' })
    .where(eq(officialCalls.id, ids[2]));
  await db.insert(callNotificationFollowers).values(ids.map((callId, i) => ({
    id: `${prefix}-follower-${i}`, userId: owner.id, pushToken: token, callId,
    lastNotifiedStatus: i === 0 ? 'Aberto (Em execução)' : null,
  })));
  const sent: string[] = [];
  const expo = expoDelivery(sent);
  assert.equal(await notifyPendingFollowers(db, expo, 1), 1);
  assert.equal(await notifyPendingFollowers(db, expo, 1), 1);
  assert.equal(await notifyPendingFollowers(db, expo, 1), 0);
  assert.deepEqual(sent, [ids[1], ids[2]]);
  const [last] = await db.select().from(callNotificationFollowers)
    .where(eq(callNotificationFollowers.callId, ids[2]));
  assert.equal(last.lastNotifiedStatus, 'Sem status');
});

test('regressão: um aviso que falha não bloqueia os lotes seguintes após reconectar', integration, async (t) => {
  const { db, ids, owner, prefix } = await setup(t, 3);
  const token = await registerDevice(db, owner.id);
  await db.insert(callNotificationFollowers).values(ids.map((callId, i) => ({
    id: `${prefix}-follower-${i}`, userId: owner.id, pushToken: token, callId,
  })));
  const sent: string[] = [];
  assert.equal(await notifyPendingFollowers(db, expoDelivery(sent, ids[0]), 1), 0);
  const reconnected = database();
  try {
    assert.equal(await notifyPendingFollowers(reconnected.db, expoDelivery(sent), 1), 1);
    assert.equal(await notifyPendingFollowers(reconnected.db, expoDelivery(sent), 1), 1);
    assert.deepEqual(sent, ids);
    assert.equal(await notifyPendingFollowers(reconnected.db, expoDelivery(sent), 1), 1);
    assert.equal(await notifyPendingFollowers(reconnected.db, expoDelivery(sent), 1), 0);
    assert.deepEqual(sent, [...ids, ids[0]]);
  } finally {
    await reconnected.pool.end();
  }
});

test('regressão: a revisita alterna chamados sem mudança mesmo depois de reconectar', integration, async (t) => {
  const { db, ids, owner } = await setup(t, 3);
  await db.insert(savedCalls).values(ids.map((callId) => ({ userId: owner.id, callId })));
  const first = await listTrackedOpenCalls(db, '2026-11-01', 2);
  assert.equal(first.length, 2);
  const result = await importTrackedCalls(bigQueryFixture(() => first.map((call) => ({
    id_chamado: call.externalId, data_inicio: '2026-09-01T10:00:00',
    tipo: 'Iluminação', subtipo: 'Reparo', status: 'Aberto', data_particao: '2026-09-01',
  }))), db, first);
  assert.equal(result.updated, 0, 'consultar conteúdo igual também precisa liberar a vez');
  const reconnected = database();
  try {
    const next = await listTrackedOpenCalls(reconnected.db, '2026-11-01', 1);
    assert.equal(next.length, 1);
    assert.equal(first.some((call) => call.externalId === next[0].externalId), false);
  } finally {
    await reconnected.pool.end();
  }
});

test('regressão: ausente na fonte também libera a vez; orçamento esgotado mantém a consulta pendente', integration, async (t) => {
  const { db, ids, owner } = await setup(t, 2);
  await db.insert(savedCalls).values(ids.map((callId) => ({ userId: owner.id, callId })));
  const first = await listTrackedOpenCalls(db, '2026-11-01', 1);
  const partial = await importTrackedCalls(bigQueryFixture(() => []), db, first, {
    budget: { remainingBytes: 0n },
  });
  assert.equal(partial.coverage, 'partial');
  assert.deepEqual(await listTrackedOpenCalls(db, '2026-11-01', 1), first);
  const complete = await importTrackedCalls(bigQueryFixture(() => []), db, first);
  assert.equal(complete.coverage, 'complete');
  const next = await listTrackedOpenCalls(db, '2026-11-01', 1);
  assert.notEqual(next[0].externalId, first[0].externalId);
});

test('regressão: repetir salvo no limite mantém a data e continua recusando novos vínculos', integration, async (t) => {
  const { app, db, ids, owner } = await setup(t, 501);
  const savedAt = new Date('2026-10-01T12:00:00Z');
  await db.insert(savedCalls).values(ids.slice(0, 500).map((callId) => ({
    userId: owner.id, callId, savedAt,
  })));
  const repeat = await app.inject({ method: 'PUT', url: `/api/v1/saved-calls/${ids[0]}`, headers: owner.headers });
  assert.equal(repeat.statusCode, 200, repeat.body);
  const extra = await app.inject({ method: 'PUT', url: `/api/v1/saved-calls/${ids[500]}`, headers: owner.headers });
  assert.equal(extra.statusCode, 400);
  const stored = await db.select().from(savedCalls).where(eq(savedCalls.userId, owner.id));
  assert.equal(stored.length, 500);
  assert.equal(stored.find((item) => item.callId === ids[0])?.savedAt.toISOString(), savedAt.toISOString());
});

test('regressão: repetir acompanhamento no limite preserva o aviso pendente e exige dono do aparelho', integration, async (t) => {
  const { app, db, ids, owner, accounts } = await setup(t, 201);
  const other = await createCitizen(app, db);
  accounts.push(other.id);
  const token = await registerDevice(db, owner.id);
  await db.insert(callNotificationFollowers).values(ids.slice(0, 200).map((callId) => ({
    id: randomUUID(), userId: owner.id, pushToken: token, callId, lastNotifiedStatus: 'Estado anterior',
  })));
  const follow = (callId: string, headers = owner.headers) => app.inject({
    method: 'POST', url: '/api/v1/notifications/follow-call', headers, payload: { callId, token },
  });
  const repeat = await follow(ids[0]);
  assert.equal(repeat.statusCode, 200, repeat.body);
  assert.equal((await follow(ids[200])).statusCode, 400);
  assert.equal((await follow(ids[0], other.headers)).statusCode, 403);
  const stored = await db.select().from(callNotificationFollowers).where(eq(callNotificationFollowers.pushToken, token));
  assert.equal(stored.length, 200);
  assert.equal(stored.find((item) => item.callId === ids[0])?.lastNotifiedStatus, 'Estado anterior');
});

test('regressão: o SIURB só agenda os limites de bairro e retoma se não concluiu', integration, async (t) => {
  const { db, pool, cleanups } = await setup(t, 0);
  const now = new Date('2030-12-01T13:00:00Z'); // domingo, 10h de Brasília
  const runIds = [randomUUID(), randomUUID()];
  cleanups.push(() => db.delete(sourceSyncRuns).where(inArray(sourceSyncRuns.id, runIds)));
  const jobs = buildJobs(db, pool).filter((job) => job.name.startsWith('siurb'));
  assert.deepEqual(jobs.map((job) => job.name), ['siurb-neighborhoods']);
  await db.insert(sourceSyncRuns).values([
    { id: runIds[0], sourceId: 'siurb-neighborhoods', status: 'failed', coverage: 'unknown', startedAt: now },
  ]);
  assert.deepEqual(dueJobs(now, jobs, await initialLastRunDay(jobs, now)).map((job) => job.name), ['siurb-neighborhoods']);
  await db.insert(sourceSyncRuns).values([
    { id: runIds[1], sourceId: 'siurb-neighborhoods', status: 'success', coverage: 'complete', startedAt: now },
  ]);
  assert.deepEqual(dueJobs(now, jobs, await initialLastRunDay(jobs, now)), []);
});

test('regressão: a tarefa real do 1746 sinaliza orçamento insuficiente ao monitor', integration, async (t) => {
  const { db, pool } = await setup(t, 0);
  for (const [key, value] of Object.entries({ GCP_PROJECT_ID: 'fiscaliza-regression', RIO1746_MAX_RUN_BYTES: '1' })) {
    const previous = process.env[key];
    process.env[key] = value;
    t.after(() => { if (previous === undefined) delete process.env[key]; else process.env[key] = previous; });
  }
  t.mock.method(BigQuery.prototype, 'createQueryJob', async (options: { dryRun?: boolean }) => {
    assert.equal(options.dryRun, true, 'o orçamento impede iniciar uma consulta paga');
    return [{ metadata: { statistics: { totalBytesProcessed: '2' } } }];
  });
  const pings: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: unknown) => {
    pings.push(String(url));
    return new Response('ok');
  });
  const now = new Date('2026-11-29T13:00:00Z');
  const rio = buildJobs(db, pool, () => now).find((job) => job.name === 'rio1746')!;
  await runDueJobs([rio], new Map(), now, () => {}, 'https://monitor.invalid/sync');
  assert.deepEqual(pings, ['https://monitor.invalid/sync/fail']);
});
