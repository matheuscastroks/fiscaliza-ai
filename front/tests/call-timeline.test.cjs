const { test } = require('node:test');
const assert = require('node:assert/strict');
const { callTimeline } = require('@/features/city/callTimeline');

const now = new Date(2026, 11, 2, 12);
const base = { openedAt: '2026-11-22', officialStatus: 'Em andamento' };

test('antes do prazo a linha enche até hoje e conta os dias que faltam', () => {
  const t = callTimeline({ ...base, targetDate: '2026-12-12' }, now);
  assert.equal(t.headline, 'Faltam 10 dias');
  assert.equal(t.tone, 'ok');
  assert.ok(Math.abs(t.progress - 0.5) < 0.05);
  assert.equal(t.overdue, false);
  assert.deepEqual(t.labels.map((l) => l.text), ['22/11', 'prazo 12/12']);
});

test('no último dia e na véspera a frase muda', () => {
  assert.equal(callTimeline({ ...base, targetDate: '2026-12-02' }, now).headline, 'Vence hoje');
  assert.equal(callTimeline({ ...base, targetDate: '2026-12-03' }, now).headline, 'Falta 1 dia');
});

test('vencido, o prazo fica no meio da linha e o resto é atraso', () => {
  const t = callTimeline({ ...base, targetDate: '2026-11-27' }, now);
  assert.equal(t.headline, 'Vencido há 5 dias');
  assert.equal(t.tone, 'risk');
  assert.equal(t.overdue, true);
  assert.ok(t.deadlineAt > 0.4 && t.deadlineAt < 0.6);
  assert.deepEqual(t.labels.map((l) => l.text), ['22/11', 'prazo 27/11', 'hoje']);
});

test('encerrado mostra a data e se ficou fora do prazo', () => {
  const late = callTimeline({ ...base, officialStatus: 'Fechado', closedAt: '2026-11-30T10:00:00Z', targetDate: '2026-11-25' }, now);
  assert.equal(late.headline, 'Encerrado em 30/11');
  assert.equal(late.overdue, true);
  assert.equal(late.labels.at(-1).text, 'fora do prazo');
  const onTime = callTimeline({ ...base, officialStatus: 'Fechado', closedAt: '2026-11-24T10:00:00Z', targetDate: '2026-11-25' }, now);
  assert.equal(onTime.overdue, false);
  assert.equal(onTime.labels.at(-1).text, 'no prazo');
});

test('sem prazo ou sem abertura não inventa posição', () => {
  assert.equal(callTimeline({ ...base }, now).headline, 'Sem prazo informado');
  assert.equal(callTimeline({ officialStatus: 'Em andamento', targetDate: '2026-12-12' }, now).progress, null);
});
