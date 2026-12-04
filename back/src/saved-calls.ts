import type { FastifyInstance } from 'fastify';
import { httpError, ok } from './http-errors.js';
import { and, count, desc, eq, inArray } from 'drizzle-orm';
import type { Database } from './db.js';
import { formatOfficialCall } from './official-calls.js';
import { officialCalls, savedCalls } from './schema.js';
import type { SavedCallsList } from '../../shared/contracts.js';
import { MAX_SAVED_CALLS, MAX_SAVED_CALLS_PER_MERGE } from '../../shared/saved-call-limits.js';

export { MAX_SAVED_CALLS };
const callId = { type: 'string', minLength: 1, maxLength: 100 };

// Chamados salvos da conta. O servidor é a fonte da lista; o aplicativo guarda
// uma cópia para abrir sem internet.
export function registerSavedCallsRoutes(app: FastifyInstance, db: Database) {
  const findCandidates = (userId: string, ids: string[]) => db
    .select({ id: officialCalls.id, savedId: savedCalls.callId })
    .from(officialCalls)
    .leftJoin(savedCalls, and(eq(savedCalls.callId, officialCalls.id), eq(savedCalls.userId, userId)))
    .where(inArray(officialCalls.id, ids));

  app.get('/api/v1/saved-calls', async (req) => {
    const rows = await db
      .select({ call: officialCalls, savedAt: savedCalls.savedAt })
      .from(savedCalls)
      .innerJoin(officialCalls, eq(officialCalls.id, savedCalls.callId))
      .where(eq(savedCalls.userId, req.user!.id))
      .orderBy(desc(savedCalls.savedAt))
      .limit(MAX_SAVED_CALLS);
    const list: SavedCallsList = {
      items: rows.map((row) => ({
        call: formatOfficialCall(row.call),
        savedAt: row.savedAt.toISOString(),
      })),
    };
    return ok(list);
  });

  app.put<{ Params: { callId: string } }>(
    '/api/v1/saved-calls/:callId',
    {
      schema: {
        params: {
          type: 'object',
          required: ['callId'],
          properties: { callId },
        },
      },
    },
    async (req) => {
      const userId = req.user!.id;
      const [call] = await findCandidates(userId, [req.params.callId]);
      if (!call)
        throw httpError(404, 'Chamado oficial não encontrado.');
      if (call.savedId !== null) return ok(null);
      const [{ total }] = await db
        .select({ total: count() })
        .from(savedCalls)
        .where(eq(savedCalls.userId, userId));
      if (total >= MAX_SAVED_CALLS)
        throw httpError(400, 'Você chegou ao limite de chamados salvos.');
      await db
        .insert(savedCalls)
        .values({ userId, callId: call.id })
        .onConflictDoNothing();
      return ok(null);
    },
  );

  // Adota vários de uma vez (lista salva antes do login). Ignora os que não existem.
  app.post<{ Body: { callIds: string[] } }>(
    '/api/v1/saved-calls/merge',
    {
      schema: {
        body: {
          type: 'object',
          required: ['callIds'],
          additionalProperties: false,
          properties: {
            callIds: { type: 'array', maxItems: MAX_SAVED_CALLS_PER_MERGE, items: callId },
          },
        },
      },
    },
    async (req) => {
      const userId = req.user!.id;
      const wanted = [...new Set(req.body.callIds)];
      if (wanted.length === 0) return ok({ added: 0 });
      const candidates = await findCandidates(userId, wanted);
      const unsaved = new Set(candidates.filter((row) => row.savedId === null).map((row) => row.id));
      // Só os novos contam para o limite, na ordem em que o aparelho pediu.
      const fresh = wanted.filter((id) => unsaved.has(id));
      if (fresh.length === 0) return ok({ added: 0 });
      const [{ total }] = await db
        .select({ total: count() })
        .from(savedCalls)
        .where(eq(savedCalls.userId, userId));
      const room = Math.max(0, MAX_SAVED_CALLS - total);
      if (room === 0)
        throw httpError(400, 'Você chegou ao limite de chamados salvos.');
      const rows = fresh.slice(0, room).map((callId) => ({ userId, callId }));
      const inserted = await db
        .insert(savedCalls)
        .values(rows)
        .onConflictDoNothing()
        .returning({ callId: savedCalls.callId });
      return ok({ added: inserted.length });
    },
  );

  app.delete<{ Params: { callId: string } }>(
    '/api/v1/saved-calls/:callId',
    {
      schema: {
        params: {
          type: 'object',
          required: ['callId'],
          properties: { callId },
        },
      },
    },
    async (req) => {
      await db
        .delete(savedCalls)
        .where(
          and(
            eq(savedCalls.userId, req.user!.id),
            eq(savedCalls.callId, req.params.callId),
          ),
        );
      return ok(null);
    },
  );

  app.delete('/api/v1/saved-calls', async (req) => {
    await db.delete(savedCalls).where(eq(savedCalls.userId, req.user!.id));
    return ok(null);
  });
}
