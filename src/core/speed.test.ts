import assert from 'node:assert/strict';
import { test } from 'node:test';

import { speedLog, speedText } from './speed.ts';

test('timing: each step counts from opening the app, the first time only, newest tap first', () => {
  let now = 1000;
  const log = speedLog(2, () => now);
  log.card(); // no tap yet: nothing to mark
  now = 3500;
  log.tapped();
  now = 4000;
  log.card();
  now = 9000;
  log.card();
  log.voice();
  assert.deepEqual(speedText(log.runs()[0]), { tap: '2.5', card: '3.0', voice: '8.0' });
  log.opened();
  now = 9100;
  log.tapped();
  assert.deepEqual(speedText(log.runs()[0]), { tap: '0.1', card: '-', voice: '-' });
  log.tapped();
  assert.equal(log.runs().length, 2);
});
