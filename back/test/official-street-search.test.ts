import test from 'node:test';
import assert from 'node:assert/strict';
import { database } from '../src/db.js';

test('PostgreSQL: street search respects public exposure and uses the same recorte in list and map', { skip: !process.env.DATABASE_URL }, async (t) => {
  const { buildApp } = await import('../src/app.js');
  const { pool } = database();
  const app = await buildApp();
  t.after(async () => {
    await app.close();
    await pool.query("DELETE FROM official_calls WHERE id LIKE 'street-search-qa-%'");
    await pool.end();
  });
  await pool.query(`
    INSERT INTO official_calls(id, external_id, service_type, service_subtype, opened_at, latitude, longitude,
      neighborhood_name, street_name, official_situation)
    VALUES
      ('street-search-qa-tijuca', '990174691', 'Iluminação Pública', 'Reparo de luminária',
       '2026-11-01', -22.92, -43.23, 'Tijuca', 'Rua São Clemente', 'Não Encerrado'),
      ('street-search-qa-nopoint', '990174692', 'Iluminação Pública', 'Reparo de luminária',
       '2026-11-02', NULL, NULL, 'Tijuca', 'Rua São Clemente', 'Não Encerrado'),
      ('street-search-qa-vila', '990174693', 'Iluminação Pública', 'Reparo de luminária',
       '2026-11-03', -22.91, -43.25, 'Vila Isabel', 'Rua São Clemente', 'Encerrado'),
      ('street-search-qa-hidden', '990174694', 'Danos ao meio ambiente', 'Resgate de animais silvestres',
       '2026-11-04', -22.94, -43.24, 'Tijuca', 'Rua Ficção Protegida', 'Não Encerrado')`);
  const viewport = '&viewNorth=-22.7&viewSouth=-23.1&viewEast=-43.1&viewWest=-43.6';
  for (const term of ['Rua São Clemente', 'SAO CLEMENTE']) {
    const search = new URLSearchParams({ search: term });
    const list = await app.inject('/api/rio1746/calls?' + search);
    assert.equal(list.statusCode, 200, list.body);
    assert.equal(list.json().data.total, 3);
    search.set('bairro', 'Tijuca');
    search.set('tema', 'lighting');
    search.set('situacao', 'Não Encerrado');
    const filtered = await app.inject('/api/rio1746/calls?' + search);
    const map = await app.inject('/api/rio1746/map?' + search + viewport);
    assert.equal(filtered.statusCode, 200, filtered.body);
    assert.equal(map.statusCode, 200, map.body);
    assert.deepEqual(filtered.json().data.calls.map((row: { externalId: string }) => row.externalId), ['990174692', '990174691']);
    assert.equal(map.json().data.total, 2);
    assert.equal(map.json().data.visibleTotal, 1);
    assert.equal(map.json().data.unlocatedTotal, 1);
  }
  for (const term of ['Ficcao Protegida', 'Clement%', 'Rua inexistente']) {
    const search = new URLSearchParams({ search: term });
    const list = await app.inject('/api/rio1746/calls?' + search);
    const map = await app.inject('/api/rio1746/map?' + search + viewport);
    assert.equal(list.statusCode, 200, list.body);
    assert.equal(map.statusCode, 200, map.body);
    assert.equal(list.json().data.total, 0);
    assert.equal(map.json().data.total, 0);
  }
  const exact = await app.inject('/api/rio1746/calls?search=990174694');
  const detail = await app.inject('/api/rio1746/calls/990174694');
  assert.equal(exact.statusCode, 200, exact.body);
  assert.equal(detail.statusCode, 200, detail.body);
  assert.equal(exact.json().data.total, 1);
  assert.equal(exact.json().data.calls[0].streetName, null);
  assert.equal(detail.json().data.streetName, null);
});
