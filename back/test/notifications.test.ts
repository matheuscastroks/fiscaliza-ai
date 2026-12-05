import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isExpoPushToken } from '../src/notifications.js';

test('notifications: isExpoPushToken correctly validates token format', () => {
  assert.equal(isExpoPushToken('ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]'), true);
  assert.equal(isExpoPushToken('ExpoPushToken[xxxxxxxxxxxxxxxxxxxxxx]'), true);
  assert.equal(isExpoPushToken(''), false);
  assert.equal(isExpoPushToken('invalid-token-format'), false);
  assert.equal(isExpoPushToken(null as unknown as string), false);
});
