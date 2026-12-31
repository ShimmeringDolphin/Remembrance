import assert from 'node:assert/strict';
import { test } from 'node:test';

import { revealOffset } from './reveal.ts';

test('a row already on screen does not move the page', () => {
  assert.equal(revealOffset(100, 200, 0, 700), null);
  assert.equal(revealOffset(0, 200, 0, 700), null);
});
test('a row that opened past the bottom comes up just enough', () => {
  assert.equal(revealOffset(600, 200, 0, 700), 112);
});
test('a row that slid above the top, because a taller one closed, comes back to the top', () => {
  assert.equal(revealOffset(100, 200, 300, 700), 88);
});
test('a row taller than the screen shows from its top', () => {
  assert.equal(revealOffset(400, 900, 0, 700), 388);
});
