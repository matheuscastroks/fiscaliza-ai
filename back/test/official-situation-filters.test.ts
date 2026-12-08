import test from 'node:test';
import assert from 'node:assert/strict';
import { database } from '../src/db.js';

test('PostgreSQL: etapa, desfecho e busca ordenada funcionam no mapa e na lista', { skip: !process.env.DATABASE_URL }, async (t) => {
  const { buildApp } = await import('../src/app.js');
  const { pool } = database();
  const app = await buildApp();
  t.after(async () => {
    await app.close();
    await pool.query("DELETE FROM official_calls WHERE id LIKE 'status-search-qa-%'");
    await pool.end();
  });

  await pool.query(`
    INSERT INTO official_calls(id, external_id, service_type, service_subtype, opened_at, latitude, longitude,
      neighborhood_name, street_name, official_situation, official_status, official_situation_type)
    VALUES
      ('status-search-qa-exact', '991174610', 'Iluminação Pública', 'Reparo de luminária',
       '2026-10-01', -22.92, -43.23, 'Tijuca', 'Rua São Clemente', 'Não Encerrado', 'em andamento', 'Andamento'),
      ('status-search-qa-partial', '991174611', 'Iluminação Pública', 'Reparo de luminária',
       '2026-11-02', -22.91, -43.24, 'Tijuca', 'Rua São Clemente Alta', 'Não Encerrado', 'Aberto', 'Andamento'),
      ('status-search-qa-done', '991174612', 'Iluminação Pública', 'Reparo de luminária',
       '2026-10-03', -22.93, -43.25, 'Vila Isabel', 'Rua São Clemente', 'Encerrado', 'Fechado com providências', 'Atendido parcialmente'),
      ('status-search-qa-denied', '991174613', 'Iluminação Pública', 'Reparo de luminária',
       '2026-10-04', NULL, NULL, 'Vila Isabel', 'Rua de Teste', 'Encerrado', 'Sem possibilidade de atendimento', 'NAO ATENDIDO')`);

  const viewport = '&viewNorth=-22.7&viewSouth=-23.1&viewEast=-43.1&viewWest=-43.6';
  const list = async (query: string) => {
    const result = await app.inject('/api/rio1746/calls?' + query);
    assert.equal(result.statusCode, 200, result.body);
    return result.json().data;
  };
  const map = async (query: string) => {
    const result = await app.inject('/api/rio1746/map?' + query + viewport);
    assert.equal(result.statusCode, 200, result.body);
    return result.json().data;
  };
  const ids = (result: { calls: { externalId: string }[] }) => result.calls.map((call) => call.externalId);
  const open = 'situacao=N%C3%A3o+Encerrado&bairro=Tijuca&tema=lighting';
  const ongoing = open + '&situacaoDetalhada=em-andamento';
  assert.deepEqual(ids(await list(ongoing)), ['991174610']);
  assert.equal((await map(ongoing)).visibleTotal, 1);
  assert.deepEqual(ids(await list('situacao=Encerrado&situacaoDetalhada=atendido-parcialmente')), ['991174612']);
  assert.deepEqual(ids(await list('situacao=Encerrado&situacaoDetalhada=nao-atendido')), ['991174613']);
  assert.equal((await map('situacao=Encerrado&situacaoDetalhada=nao-atendido')).unlocatedTotal, 1);
  const incompatible = await app.inject('/api/rio1746/calls?' + open + '&situacaoDetalhada=atendido');
  assert.equal(incompatible.statusCode, 400);

  const filters = await app.inject('/api/rio1746/filters');
  assert.equal(filters.statusCode, 200, filters.body);
  assert.deepEqual(filters.json().data.situacoesDetalhadas, ['aberto', 'em-andamento', 'atendido-parcialmente', 'nao-atendido']);

  const search = open + '&search=Rua+Sao+Clemente&limit=1';
  const first = await list(search);
  assert.deepEqual(ids(first), ['991174610']);
  assert.deepEqual(ids(await list(search + '&cursor=' + first.nextCursor)), ['991174611']);
  assert.equal((await map(open + '&search=Rua+Sao+Clemente')).visibleTotal, 2);

  const exactProtocol = ongoing + '&search=991174612&periodDays=1';
  assert.deepEqual(ids(await list(exactProtocol)), ['991174612']);
  assert.equal((await map(exactProtocol)).visibleTotal, 1);
});
