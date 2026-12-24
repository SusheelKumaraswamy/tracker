import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { getGreeting } from './greeting.js';

test('greeting follows the local time of day', () => {
  assert.equal(getGreeting(new Date(2026, 0, 1, 0, 0)), 'Good morning');
  assert.equal(getGreeting(new Date(2026, 0, 1, 11, 59)), 'Good morning');
  assert.equal(getGreeting(new Date(2026, 0, 1, 12, 0)), 'Good afternoon');
  assert.equal(getGreeting(new Date(2026, 0, 1, 16, 59)), 'Good afternoon');
  assert.equal(getGreeting(new Date(2026, 0, 1, 17, 0)), 'Good evening');
  assert.equal(getGreeting(new Date(2026, 0, 1, 23, 59)), 'Good evening');
});
