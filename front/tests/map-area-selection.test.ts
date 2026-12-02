import test from 'node:test';
import assert from 'node:assert/strict';
import { toOfficialCallsParams } from '../features/location/selection.ts';

test('radius never accumulates a neighborhood filter', () => {
  assert.deepEqual(toOfficialCallsParams({ kind: 'radius', latitude: -22.9, longitude: -43.2, radiusMeters: 1000, neighborhood: { id: 'n', name: 'Centro' } }), {
    centerLatitude: -22.9, centerLongitude: -43.2, radiusMeters: 1000,
  });
  assert.deepEqual(toOfficialCallsParams({ kind: 'neighborhood', id: 'n', name: 'Centro' }), { neighborhoodId: 'n' });
  assert.deepEqual(toOfficialCallsParams({ kind: 'municipality' }), {});
});
