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

test('timing: a tap known just before the app hears it is in front counts from that opening, not the one before', () => {
  let now = 0;
  const log = speedLog(5, () => now);
  now = 766000;
  log.tapped();
  now = 766100;
  log.opened();
  now = 766300;
  log.card();
  assert.deepEqual(speedText(log.runs()[0]), { tap: '0.0', card: '0.3', voice: '-' });
  now = 1000000;
  log.opened(); // a later opening leaves it alone
  assert.equal(speedText(log.runs()[0]).card, '0.3');
});
