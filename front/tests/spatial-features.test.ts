import test from 'node:test';
import assert from 'node:assert/strict';
import { belongsToSpatialCluster, expandSmallCells, spatialFeatures, spatialSelection } from '../features/territory/spatialFeatures.ts';

test('células com até 5 chamados viram pontos com tipo; as maiores seguem como grupo', () => {
  const box = { north: -22.8, south: -23, east: -43, west: -43.3 };
  const small = { key: '1:1', id: null, count: 2, latitude: -22.9, longitude: -43.2, ...box, points: [
    { id: 'a', latitude: -22.91, longitude: -43.21, serviceType: 'Iluminação Pública', serviceSubtype: 'Reparo de lâmpada' },
    { id: 'b', latitude: -22.92, longitude: -43.22, serviceType: 'Pavimentação', serviceSubtype: 'Buraco' },
  ] };
  const big = { key: '2:2', id: null, count: 40, latitude: -22.95, longitude: -43.1, ...box, points: null };
  const legacy = { key: '3:3', id: null, count: 3, latitude: -22.96, longitude: -43.15, ...box };
  const cells = expandSmallCells([small, big, legacy]);
  assert.deepEqual(cells.map((c) => [c.key, c.id, c.count]), [['call:a', 'a', 1], ['call:b', 'b', 1], ['2:2', null, 40], ['3:3', null, 3]]);
  assert.equal(cells[0].serviceType, 'Iluminação Pública');
  assert.deepEqual([cells[1].latitude, cells[1].north, cells[1].south], [-22.92, -22.92, -22.92]);
  const shape = spatialFeatures(cells);
  assert.ok(shape.features.every((f) => !('points' in f.properties)), 'a lista de pontos não vai para o Mapbox');
});
test('spatial cells preserve full counts instead of reclustering cells as individual calls', () => {
  const shape = spatialFeatures([{ key: '1:1', id: null, count: 600, latitude: -22.9, longitude: -43.2, north: -22.8, south: -23, east: -43, west: -43.3 }]);
  assert.equal(shape.features.length, 1);
  assert.equal(shape.features[0].properties.count, 600);
  assert.deepEqual(shape.features[0].geometry.coordinates, [-43.2, -22.9]);
});


test('a native cluster opens its combined extent and retains the call count, not point_count', () => {
  const selection = spatialSelection({
    geometry: { coordinates: [-43.2, -22.9] },
    properties: { cluster: true, cluster_id: 8, count: 14205,
      north: -22.7, south: -23.1, east: -43.1, west: -43.8 },
  });
  assert.deepEqual(selection, { key: 'cluster:8', id: null, count: 14205,
    longitude: -43.2, latitude: -22.9, north: -22.7, south: -23.1, east: -43.1, west: -43.8 });
});

test('singleton selection preserves the call id; empty map taps do nothing', () => {
  const cell = { key: '1:1', id: 'call-outside-list', count: 1, latitude: -22.9, longitude: -43.2,
    north: -22.9, south: -22.9, east: -43.2, west: -43.2 };
  assert.deepEqual(spatialSelection({ properties: cell }), cell);
  assert.equal(spatialSelection(undefined), null);
});

test('a nearby call inside the envelope is excluded when it belongs to no selected cell', () => {
  const selection = {
    key: 'cluster:8', id: null, count: 2, longitude: -43.5, latitude: -23,
    north: -22.8, south: -23.2, east: -43.2, west: -43.8,
    members: [
      { north: -22.8, south: -22.9, east: -43.2, west: -43.3 },
      { north: -23.1, south: -23.2, east: -43.7, west: -43.8 },
    ],
  };
  assert.equal(belongsToSpatialCluster({ latitude: -23, longitude: -43.5 }, selection), false);
  assert.equal(belongsToSpatialCluster({ latitude: -22.9, longitude: -43.3 }, selection), true);
  assert.equal(belongsToSpatialCluster({ latitude: null, longitude: -43.3 }, selection), false);
});

test('only singleton cells with a known category get an icon; groups stay circles', () => {
  const single = { key: '1:1', id: 'call-1', count: 1, latitude: -22.9, longitude: -43.2, north: -22.9, south: -22.9, east: -43.2, west: -43.2 };
  const group = { ...single, key: '2:2', id: null, count: 3 };
  const unknown = { ...single, key: '3:3', id: 'call-2' };
  const shape = spatialFeatures([single, group, unknown], (cell) => (cell.id === 'call-1' ? 'call-theme-lighting' : undefined));
  assert.equal(shape.features[0].properties.icon, 'call-theme-lighting');
  assert.equal('icon' in shape.features[1].properties, false);
  assert.equal('icon' in shape.features[2].properties, false);
});

test('coincident calls have one selectable count while nearby points keep their identity', () => {
  const shared = { latitude: -22.91, longitude: -43.21, serviceType: 'Iluminação', serviceSubtype: 'Lâmpada' };
  const cell = {
    key: 'old-grid', id: null, count: 3, latitude: shared.latitude, longitude: shared.longitude,
    north: -22.9, south: -23, east: -43.2, west: -43.3,
    points: [{ ...shared, id: 'a' }, { ...shared, id: 'b' }, { ...shared, id: 'c', latitude: -22.9101 }],
  };
  const features = expandSmallCells([cell]);
  assert.deepEqual(features.map(({ key, id, count }) => [key, id, count]), [
    ['coordinate:-43.21:-22.91', null, 2], ['call:c', 'c', 1],
  ]);
  assert.deepEqual(expandSmallCells([{ ...cell, key: 'new-grid' }]), features);
});
