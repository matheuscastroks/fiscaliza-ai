import test from 'node:test';
import assert from 'node:assert/strict';
import { belongsToSpatialCluster, clusterSpatialCells, expandSmallCells, spatialFeatures, spatialSelectionAtPress, spatialSelectionKey } from '../features/territory/spatialFeatures.ts';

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


function cellAt(id: string, longitude: number, count = 1, latitude = -22.9) {
  return { key: id, id: count === 1 ? id : null, count, latitude, longitude,
    north: latitude, south: latitude, east: longitude, west: longitude };
}

test('nearby occupied cells group even when there are fewer than six features', () => {
  const first = cellAt('first', -43.200, 9);
  const second = cellAt('second', -43.199, 8);
  const sparse = cellAt('sparse', -43.191);
  const clustered = clusterSpatialCells([first, second, sparse], 14, () => undefined);
  assert.deepEqual(clustered.map(({ count, id }) => [count, id]), [[17, null], [1, 'sparse']]);
  assert.equal(clustered[0].west, -43.200);
  assert.equal(clustered[0].east, -43.199);
  assert.deepEqual(clustered[0].members?.map(({ west }) => west), [first.west, second.west]);
  assert.deepEqual(clusterSpatialCells([sparse, second, first], 14, () => undefined), clustered);
  assert.ok(spatialFeatures(clustered).features.every((f) => !('members' in f.properties)));
});

test('groups split at closer zoom and singleton hits preserve the call id', () => {
  const points = [cellAt('a', -43.200), cellAt('b', -43.1998)];
  assert.deepEqual(clusterSpatialCells(points, 16, () => 'icon').map(({ count }) => count), [2]);
  assert.deepEqual(clusterSpatialCells(points, 18, () => 'icon').map(({ id }) => id), ['a', 'b']);
});

test('when a group grows, its final circle does not overlap another marker', () => {
  const degreesPerPixel = 360 / (512 * 2 ** 14);
  const at = (id: string, pixels: number) => cellAt(id, -43.2 + pixels * degreesPerPixel);
  // A and B start 24 points apart, so the 10-point circles do not overlap yet.
  // C overlaps only A and the resulting group circle would overlap B.
  const cells = [at('a', 0), at('b', 24), at('c', -18)];
  const clustered = clusterSpatialCells(cells, 14, () => undefined);
  assert.deepEqual(clustered.map(({ count }) => count), [3]);
  assert.equal(clustered[0].members?.length, 3);
});

test('map presses use feature identity across native coordinate rounding and missing properties', () => {
  const group = cellAt('group', -43.19234213, 10);
  const hits = new Map([[spatialSelectionKey(group), group]]);
  const [rendered] = spatialFeatures([group]).features;
  const geometry = { type: 'Point' as const, coordinates: [-43.192343, -22.900001] };
  for (const hit of [
    { geometry, properties: rendered.properties },
    { geometry, id: rendered.id, properties: null },
    { geometry, properties: null },
  ]) {
    assert.equal(spatialSelectionAtPress({ features: [null, hit] }, hits, 14), group);
  }
});

test('stale tile keys do not select a distant group after the viewport updates', () => {
  const old = cellAt('reused-cell', -43.2, 8);
  const moved = cellAt('reused-cell', -43.15, 8);
  const nearby = cellAt('new-cell', -43.1999, 7);
  const hits = new Map([moved, nearby].map((cell) => [spatialSelectionKey(cell), cell]));
  const [oldFeature] = spatialFeatures([old]).features;
  const coordinates = { longitude: old.longitude, latitude: old.latitude };
  assert.equal(spatialSelectionAtPress({ features: [oldFeature], coordinates }, hits, 14), nearby);
  assert.equal(spatialSelectionAtPress({ coordinates }, hits, 14), nearby);
  assert.equal(spatialSelectionAtPress({ coordinates: { ...coordinates, longitude: -43.25 } }, hits, 14), null);
  assert.equal(spatialSelectionAtPress({}, hits, 14), null);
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

test('coincident calls have one selectable count across server-cell boundaries', () => {
  const shared = { latitude: -22.91, longitude: -43.21, serviceType: 'Iluminação', serviceSubtype: 'Lâmpada' };
  const cell = {
    key: 'old-grid', id: null, count: 3, latitude: shared.latitude, longitude: shared.longitude,
    north: -22.9, south: -23, east: -43.2, west: -43.3,
    points: [{ ...shared, id: 'a' }, { ...shared, id: 'b' }, { ...shared, id: 'c', latitude: -22.9101 }],
  };
  const separate = cell.points.map((point) => ({ ...cell, key: `grid-${point.id}`, id: point.id, count: 1, points: [point] }));
  const features = clusterSpatialCells(expandSmallCells([cell]), 21, () => 'icon');
  assert.deepEqual(features.map(({ id, count }) => [id, count]), [[null, 2], ['c', 1]]);
  assert.equal(belongsToSpatialCluster({ ...shared, id: 'outside' }, features[0]), false);
  assert.equal(belongsToSpatialCluster({ ...shared, id: 'b' }, features[0]), true);
  assert.deepEqual(clusterSpatialCells(expandSmallCells(separate), 21, () => 'icon'), features);
});

test('grupos de até 5 chamados voltam a ser pinos; acima disso seguem como círculo', () => {
  const near = (id: string, offset: number) => cellAt(id, -43.2 + offset * 0.00001);
  const five = ['a', 'b', 'c', 'd', 'e'].map((id, i) => near(id, i));
  const pins = clusterSpatialCells(five, 14, () => 'icon', 5);
  assert.deepEqual(pins.map(({ id, count }) => [id, count]).sort(), five.map(({ id }) => [id, 1]).sort());
  assert.ok(pins.every((cell) => !('members' in cell) || !cell.members));
  const six = [...five, near('f', 5)];
  assert.deepEqual(clusterSpatialCells(six, 14, () => 'icon', 5).map(({ count }) => count), [6]);
  // Um grupo pequeno encostado num grupo grande do servidor some dentro dele.
  assert.deepEqual(clusterSpatialCells([cellAt('big', -43.2, 9), near('x', 1)], 14, () => 'icon', 5).map(({ count }) => count), [10]);
});

test('chamados no mesmo ponto exato continuam juntos para não empilhar pinos', () => {
  const same = [cellAt('a', -43.2), cellAt('b', -43.2), cellAt('c', -43.2001)];
  const cells = clusterSpatialCells(same, 14, () => 'icon', 5);
  assert.deepEqual(cells.map(({ id, count }) => [id, count]).sort(), [['c', 1], [null, 2]].sort());
  const stacked = cells.find(({ count }) => count === 2);
  assert.deepEqual(stacked?.members?.map(({ id }) => id), ['a', 'b']);
});

test('coincident pins keep one count when a nearby pin overlaps their silhouettes', () => {
  const latitude = -22.898497746426088;
  const points = [cellAt('a', -43.2), cellAt('b', -43.2, 1, latitude), cellAt('c', -43.2, 1, latitude)];
  const result = clusterSpatialCells(points, 14, () => 'icon', 5);
  assert.deepEqual(result.map(({ id, count }) => [id, count]), [[null, 2], ['a', 1]]);
  assert.deepEqual(result[0].members?.map(({ id }) => id), ['b', 'c']);
  assert.deepEqual(clusterSpatialCells([...points].reverse(), 14, () => 'icon', 5), result);
});
