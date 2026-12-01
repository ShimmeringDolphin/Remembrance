import assert from 'node:assert/strict';
import { test } from 'node:test';

import { guardSpeech, maxSpeechMs } from './speechGuard.ts';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

test('a voice that never starts is given up on', async () => {
  let n = 0;
  guardSpeech(() => n++, 30, 500);
  await wait(80);
  assert.equal(n, 1);
});

test('a voice that starts is left alone until it finishes, and done runs once', async () => {
  let n = 0;
  const g = guardSpeech(() => n++, 30, 500);
  g.started();
  await wait(80);
  assert.equal(n, 0);
  g.finish();
  g.finish();
  await wait(20);
  assert.equal(n, 1);
});

test('a voice that starts but never ends is cut off at the longest time', async () => {
  let n = 0;
  const g = guardSpeech(() => n++, 30, 100);
  g.started();
  await wait(160);
  assert.equal(n, 1);
});

test('longest time grows with the text and is capped', () => {
  assert.ok(maxSpeechMs(10) < maxSpeechMs(100));
  assert.equal(maxSpeechMs(100000), 60000);
});
