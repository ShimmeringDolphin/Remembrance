import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dueFromData, reviewTarget } from './moment.ts';
import { isReviewed, markReviewed, parseReviewed } from './review.ts';
import type { Point } from './types';

const now = new Date('2026-12-31T06:00:00.000Z');
const at = '2026-12-31T05:31:00.000Z';

test('a reminder is marked once, and ones from before yesterday are forgotten', () => {
  const once = markReviewed(['2026-12-28T05:00:00.000Z'], at, now);
  assert.deepEqual(once, [at]);
  assert.deepEqual(markReviewed(once, at, now), [at]);
  assert.deepEqual(markReviewed(once, 'not a time', now), [at]);
});

test('a star matches its own reminder, not the next one 15 minutes later', () => {
  assert.ok(isReviewed([at], new Date(at)));
  assert.ok(isReviewed([at], new Date('2026-12-31T05:33:00.000Z')));
  assert.ok(!isReviewed([at], new Date('2026-12-31T05:42:00.000Z')));
  assert.ok(!isReviewed([], new Date(at)));
});

test('stored reviews survive damage', () => {
  assert.deepEqual(parseReviewed(JSON.stringify([at])), [at]);
  assert.deepEqual(parseReviewed(null), []);
  assert.deepEqual(parseReviewed('{oops'), []);
  assert.deepEqual(parseReviewed('{"a":1}'), []);
  assert.deepEqual(parseReviewed(JSON.stringify([1, 'x', at])), [at]);
});

test('the due time comes only from a real reminder', () => {
  assert.equal(dueFromData({ pointIds: ['1'], at }), at);
  assert.equal(dueFromData({ prompt: true, promptAt: at }), null);
  assert.equal(dueFromData({ at: 'soon' }), null);
  assert.equal(dueFromData(null), null);
});

const p = (id: string, category: Point['category'], archived = false) => ({ id, category, archived, createdAt: `2026-12-0${id}T00:00:00.000Z` }) as Point;

test('Review opens the latest reminder, or the current points before any has come', () => {
  const points = [p('1', 'long_term'), p('2', 'daily'), p('3', 'daily'), p('4', 'long_term')];
  assert.deepEqual(reviewTarget({ at, pointIds: ['4', '2'] }, points, 3), { ids: ['4', '2'], at });
  assert.deepEqual(reviewTarget(null, points, 3), { ids: ['2', '3', '1'], at: null });
});

test('Review never opens an empty reminder', () => {
  // The latest reminder held only a point that has since been put away.
  assert.deepEqual(reviewTarget({ at, pointIds: ['2'] }, [p('1', 'long_term'), p('2', 'daily', true)], 3), { ids: ['1'], at: null });
  assert.equal(reviewTarget({ at, pointIds: ['2'] }, [p('2', 'daily', true)], 3), null);
  assert.equal(reviewTarget(null, [], 3), null);
});
