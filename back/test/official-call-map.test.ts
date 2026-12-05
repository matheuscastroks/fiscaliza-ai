import test from 'node:test';
import assert from 'node:assert/strict';
import { eq } from 'drizzle-orm';
import { database } from '../src/db.js';
import { officialCalls } from '../src/schema.js';
import { queryOfficialMap } from '../src/official-call-map.js';

test('PostgreSQL: spatial aggregates cover every matching point independently of list pages', { skip: !process.env.DATABASE_URL }, async (t) => {
  const { db, pool } = database();
  t.after(async () => { await pool.query("DELETE FROM official_calls WHERE service_type='map-coverage-fixture'"); await pool.end(); });
  await pool.query(`INSERT INTO official_calls (id,external_id,service_type,service_subtype,opened_at,latitude,longitude)
    SELECT 'map-coverage-' || n, 'map-coverage-' || n, 'map-coverage-fixture','fixture',now(),
      CASE WHEN n > 600 THEN NULL ELSE -22.9 + (n % 20) * 0.0001 END,
      CASE WHEN n > 600 THEN NULL ELSE -43.2 + (n % 30) * 0.0001 END
    FROM generate_series(1,610) n`);
  const result = await queryOfficialMap(db, eq(officialCalls.serviceType, 'map-coverage-fixture'), { north: -22, south: -23, east: -43, west: -44 });
  assert.equal(result.total, 610);
  assert.equal(result.locatedTotal, 600);
  assert.equal(result.unlocatedTotal, 10);
  assert.equal(result.visibleTotal, 600);
  assert.equal(result.cells.reduce((sum, cell) => sum + cell.count, 0), 600);
  assert.ok(result.cells.length <= 1089);
  for (const cell of result.cells) {
    if (cell.count <= 5) assert.equal(cell.points?.length, cell.count, 'célula pequena lista seus pontos');
    else assert.equal(cell.points, null, 'célula grande não lista pontos');
  }
  const outside = await queryOfficialMap(db, eq(officialCalls.serviceType, 'map-coverage-fixture'), { north: -20, south: -21, east: -43, west: -44 });
  assert.equal(outside.visibleTotal, 0);
  assert.equal(outside.total, 610);
  assert.ok(result.bounds);
  assert.deepEqual(outside.bounds, result.bounds);
  assert.deepEqual(outside.cells, []);
});

test('PostgreSQL: public map endpoint matches list filters and rejects pagination', { skip: !process.env.DATABASE_URL }, async (t) => {
  const { buildApp } = await import('../src/app.js');
  const { pool } = database();
  const app = await buildApp();
  t.after(async () => { await app.close(); await pool.query("DELETE FROM official_calls WHERE id LIKE 'map-http-%'"); await pool.end(); });
  await pool.query(`INSERT INTO official_calls (id,external_id,service_type,service_subtype,opened_at,latitude,longitude,official_situation)
    VALUES ('map-http-a','map-http-a','Semáforo','map-http-lamp','2026-11-01',-22.9,-43.2,'Aberto'),
      ('map-http-b','map-http-b','Semáforo','map-http-lamp','2026-11-02',null,null,'Aberto'),
      ('map-http-c','map-http-c','Semáforo','map-http-lamp','2026-11-03',-22.9,-43.2,'Encerrado')`);
  const filters = 'subtipo=map-http-lamp&situacao=Aberto&search=lamp';
  const viewport = '&viewNorth=-22&viewSouth=-23&viewEast=-43&viewWest=-44';
  const response = await app.inject('/api/rio1746/map?' + filters + viewport);
  assert.equal(response.statusCode, 200, response.body);
  const map = response.json().data;
  const list = await app.inject('/api/rio1746/calls?' + filters + '&limit=1');
  assert.equal(map.total, list.json().data.total);
  assert.equal(map.total, 2);
  assert.equal(map.visibleTotal, 1);
  assert.equal(map.unlocatedTotal, 1);
  assert.deepEqual(map.cells[0].points, [{
    id: 'map-http-a', latitude: -22.9, longitude: -43.2, serviceType: 'Semáforo', serviceSubtype: 'map-http-lamp',
  }]);
  for (const suffix of ['&limit=50','&cursor=x','&viewNorth=bad']) {
    assert.equal((await app.inject('/api/rio1746/map?' + filters + viewport + suffix)).statusCode, 400);
  }
  assert.equal((await app.inject('/api/rio1746/map?' + filters)).statusCode, 400);
});

test('map validates viewport before touching the database', async () => {
  const { buildApp } = await import('../src/app.js');
  const app = await buildApp({ databaseUrl: 'postgres://test:test@127.0.0.1:1/unavailable' });
  try {
    const response = await app.inject('/api/rio1746/map?limit=50');
    assert.equal(response.statusCode, 400, response.body);
  } finally { await app.close(); }
});

test('PostgreSQL: panning keeps the same spatial cells for the same visible calls', { skip: !process.env.DATABASE_URL }, async (t) => {
  const { db, pool } = database();
  const fixture = 'map-pan-fixture';
  t.after(async () => {
    await pool.query('DELETE FROM official_calls WHERE service_type = $1', [fixture]);
    await pool.end();
  });
  const degreesPerPixel = 360 / (512 * 2 ** 14);
  const longitude = -43.2;
  await pool.query(
    `INSERT INTO official_calls (id, external_id, service_type, service_subtype, opened_at, latitude, longitude)
    SELECT 'map-pan-' || n, 'map-pan-' || n, $1, 'fixture', now(), -22.9, $2::float8 + n * $3::float8
    FROM generate_series(0, 5) n`,
    [fixture, longitude, degreesPerPixel],
  );
  const filter = eq(officialCalls.serviceType, fixture);
  const view = (offset: number) => ({
    north: -22.88, south: -22.92,
    west: longitude + offset * degreesPerPixel,
    east: longitude + (offset + 384) * degreesPerPixel,
  });
  const first = await queryOfficialMap(db, filter, view(-120));
  const shifted = await queryOfficialMap(db, filter, view(-117));
  assert.equal(first.visibleTotal, 6);
  assert.equal(shifted.visibleTotal, 6);
  assert.deepEqual(shifted.cells, first.cells);
  const clipped = await queryOfficialMap(db, filter, view(2.5));
  assert.equal(clipped.visibleTotal, 3);
  assert.equal(clipped.cells.reduce((total, cell) => total + cell.count, 0), 3);
});
