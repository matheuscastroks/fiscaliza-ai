import test from 'node:test';
import assert from 'node:assert/strict';
import { database } from '../src/db.js';
import { getSiurbLayer } from '../src/integrations/siurb/catalog.js';
import { siurbFixture, neighborhoodFeature } from './siurb-fixture.js';
import { readFile } from 'node:fs/promises';

test('SIURB maps the official neighborhood sample and preserves original attributes', async () => {
  const { mapNeighborhoodBoundary } = await import('../src/integrations/siurb/mapper.js');
  const original = JSON.parse(
    await readFile('test/fixtures/siurb/sample-18.json', 'utf8'),
  );
  const mapped = mapNeighborhoodBoundary(original);
  assert.equal(mapped.kind, 'valid');
  assert.deepEqual(mapped.value.originalData, original);
  assert.equal(mapNeighborhoodBoundary({
    ...original,
    properties: { ...original.properties, codbnum: 0 },
  }).kind, 'rejected');
});

test('SIURB geometry excludes holes and boundaries and rejects invalid coordinates', async () => {
  const path = '../src/integrations/siurb/geometry.js';
  const { geometryState, parseTerritorialGeometry } =
    await import(path);
  const shape = {
    type: 'Polygon',
    coordinates: [
      [
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 10],
        [0, 0],
      ],
      [
        [4, 4],
        [6, 4],
        [6, 6],
        [4, 6],
        [4, 4],
      ],
    ],
  };
  assert.equal(geometryState(shape, 5, 5), 'outside');
  assert.equal(geometryState(shape, 0, 5), 'boundary');
  assert.equal(geometryState(shape, 2, 2), 'inside');
  assert.throws(
    () =>
      parseTerritorialGeometry({ type: 'Point', coordinates: [1000, 2000] }),
    /geometr/i,
  );
  assert.throws(
    () =>
      parseTerritorialGeometry({
        type: 'Polygon',
        coordinates: [
          [
            [0, 0],
            [1, 1],
            [2, 2],
            [0, 0],
          ],
        ],
      }),
    /geometr/i,
  );
});

test(
  'SIURB publishes complete snapshots only, withdraws missing items and preserves the last good version on failures',
  { skip: !process.env.DATABASE_URL },
  async () => {
    const path = '../src/integrations/siurb/sync.js';
    const { syncSiurbNeighborhoods } = await import(path);
    const { db, pool } = database();
    const fixture = await siurbFixture();
    const boundary = (id: number) => {
      const code = id === 1 ? 5 : id + 100;
      return {
        ...neighborhoodFeature,
        properties: {
          objectid: id,
          codbairro: String(code),
          codbnum: code,
          nome: id === 1 ? 'Centro' : 'Bairro ' + id,
        },
      };
    };
    try {
      fixture.state.boundaries = [boundary(1), boundary(2)];
      const first = await syncSiurbNeighborhoods(pool, db, fixture.fetcher);
      assert.equal(first.coverage, 'complete');
      const read = async () =>
        (
          await pool.query(
            "SELECT f.id,f.original_data,s.published_run_id FROM territorial_boundaries f JOIN data_sources s ON s.id=f.source_id AND s.published_run_id=f.last_seen_run_id WHERE f.source_id='siurb-neighborhoods' ORDER BY f.id",
          )
        ).rows;
      assert.equal((await read()).length, 2);
      assert.equal((await read())[0].id, 'rio-neighborhood:005');
      const repeated = await syncSiurbNeighborhoods(pool, db, fixture.fetcher);
      assert.equal(repeated.counters.imported, 0);
      assert.equal(repeated.counters.updated, 2);
      assert.equal((await read()).length, 2);
      fixture.state.boundaries = [boundary(1)];
      await syncSiurbNeighborhoods(pool, db, fixture.fetcher);
      const before = await read();
      assert.equal(before.length, 1);
      for (const fault of ['error', 'duplicate', 'missing', 'last-batch']) {
        fixture.state.fault = fault;
        fixture.state.boundaries =
          fault === 'last-batch'
            ? Array.from({ length: 26 }, (_, i) => boundary(i + 1))
            : [boundary(1), boundary(2)];
        await assert.rejects(syncSiurbNeighborhoods(pool, db, fixture.fetcher));
        assert.deepEqual(await read(), before, fault);
        if (fault === 'last-batch') {
          const [run] = (
            await pool.query(
              "SELECT received_count FROM source_sync_runs WHERE source_id='siurb-neighborhoods' ORDER BY started_at DESC LIMIT 1",
            )
          ).rows;
          assert.equal(run.received_count, 25);
        }
      }
      fixture.state.fault = '';
      fixture.state.boundaries = [];
      await assert.rejects(
        syncSiurbNeighborhoods(pool, db, fixture.fetcher),
        /vazi|zero/i,
      );
      assert.deepEqual(await read(), before);
      fixture.state.boundaries = [
        {
          ...boundary(1),
          geometry: { type: 'Point', coordinates: [1000, 1000] },
        },
      ];
      await assert.rejects(
        syncSiurbNeighborhoods(pool, db, fixture.fetcher),
        /geometr|inválid/i,
      );
      assert.deepEqual(await read(), before);
    } finally {
      await fixture.close();
      await pool.end();
    }
  },
);

test(
  'SIURB client aborts an unresponsive HTTP source',
  { timeout: 20000 },
  async () => {
    const path = '../src/integrations/siurb/client.js';
    const { readLayerSnapshot } = await import(path);
    const fixture = await siurbFixture();
    try {
      fixture.state.fault = 'timeout';
      await assert.rejects(
        readLayerSnapshot(getSiurbLayer(1), fixture.fetcher),
        /timeout|abort/i,
      );
    } finally {
      await fixture.close();
    }
  },
);

test(
  'SIURB: mudança de uso permitido no catálogo chega ao banco',
  { skip: !process.env.DATABASE_URL },
  async () => {
    const { db, pool } = database();
    const { ensureSiurbNeighborhoodSource } = await import('../src/integrations/siurb/repository.js');
    const { dataSources } = await import('../src/schema.js');
    const { eq } = await import('drizzle-orm');
    const layer = getSiurbLayer(18);
    try {
      await ensureSiurbNeighborhoodSource(db);
      await db.update(dataSources).set({ usage: 'unknown' }).where(eq(dataSources.id, layer.sourceId));
      await ensureSiurbNeighborhoodSource(db);
      const [row] = await db.select().from(dataSources).where(eq(dataSources.id, layer.sourceId));
      assert.equal(row.usage, layer.usage);
    } finally {
      await pool.end();
    }
  },
);
