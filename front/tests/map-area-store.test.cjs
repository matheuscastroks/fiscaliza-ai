const { test } = require('node:test');
const assert = require('node:assert/strict');
const { useMapAreaStore } = require('@/stores/mapAreaStore');

test('map starts at municipality scope and discards a former session’s location', () => {
  const state = useMapAreaStore.getState();
  state.setScope(null, '3304557');
  assert.deepEqual(useMapAreaStore.getState().selection, { kind: 'municipality' });

  state.selectNeighborhood('Centro', 'centro');
  state.setScope(null, '3304557');
  assert.deepEqual(useMapAreaStore.getState().selection, { kind: 'neighborhood', id: 'centro', name: 'Centro' });

  state.setCurrentLocation({ latitude: -22.9, longitude: -43.2, accuracyMeters: 15, capturedAt: 1 }, null);
  state.setRadius(500);
  assert.equal(useMapAreaStore.getState().selection.radiusMeters, 500);

  state.setScope('signed-in-account', '3304557');
  assert.deepEqual(useMapAreaStore.getState().selection, { kind: 'municipality' });
  assert.equal(useMapAreaStore.getState().deviceLocation, null);
});
