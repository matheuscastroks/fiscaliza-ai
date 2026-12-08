const test = require('node:test');
const assert = require('node:assert/strict');
const { mapAreaFeedback, sameMapViewport } = require('@/features/territory/mapAreaSearch');

const populated = { ready: true, moved: false, offline: false, pending: false, failed: false, visibleTotal: 12 };

test('an empty untouched map shows the empty state', () => {
  assert.equal(mapAreaFeedback({ ...populated, visibleTotal: 0 }), 'empty');
  assert.equal(mapAreaFeedback(populated), null);
});

test('panning or zooming to a populated area offers a new search', () => {
  assert.equal(mapAreaFeedback({ ...populated, moved: true }), 'search');
  assert.equal(mapAreaFeedback({ ...populated, moved: true, visibleTotal: 0 }), 'search');
});

test('a prior viewport response cannot show an empty state for a query in progress', () => {
  assert.equal(mapAreaFeedback({ ...populated, visibleTotal: 0, pending: true }), null);
  assert.equal(mapAreaFeedback({ ...populated, visibleTotal: 0, moved: true, pending: true }), 'search');
  assert.equal(mapAreaFeedback({ ...populated, visibleTotal: 0, ready: false }), null);
});

test('failure and offline states are distinct from an empty area', () => {
  assert.equal(mapAreaFeedback({ ...populated, failed: true, visibleTotal: 0 }), 'retry');
  assert.equal(mapAreaFeedback({ ...populated, offline: true, pending: true, visibleTotal: 0 }), 'offline');
});

test('the applied area is replaced when pan or zoom changes any visible boundary', () => {
  const previous = { north: -22.9, south: -23, east: -43.2, west: -43.3 };
  assert.equal(sameMapViewport(previous, { ...previous }), true);
  assert.equal(sameMapViewport(previous, { ...previous, east: -43.15 }), false);
  assert.equal(sameMapViewport(previous, { ...previous, north: -22.85, south: -23.05 }), false);
  assert.equal(sameMapViewport(null, previous), false);
});
