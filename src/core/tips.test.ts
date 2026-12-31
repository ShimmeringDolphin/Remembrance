import assert from 'node:assert/strict';
import test from 'node:test';

import { markSeen, nextTip, NO_TIPS_SEEN, parseTips, skipAll, tipEdge, tipScrollTarget, tipsToString, TIP_IDS } from './tips.ts';

test('tips come one at a time in order, each once', () => {
  let s = NO_TIPS_SEEN;
  const seenOrder: string[] = [];
  for (let i = 0; i < 12; i++) {
    const t = nextTip(s, TIP_IDS);
    if (!t) break;
    seenOrder.push(t);
    s = markSeen(s, t);
  }
  assert.deepEqual(seenOrder, ['when', 'quiet', 'pace']);
  assert.equal(nextTip(s, TIP_IDS), null);
  // A tip whose control is not on screen waits.
  assert.equal(nextTip(NO_TIPS_SEEN, ['quiet', 'pace']), 'quiet');
});

test('skip switches every tip off, and the stored string round-trips', () => {
  assert.equal(nextTip(skipAll(), TIP_IDS), null);
  assert.equal(tipsToString(skipAll()), 'off');
  assert.deepEqual(parseTips('off'), skipAll());
  assert.deepEqual(parseTips('when,pace').seen, ['when', 'pace']);
  assert.deepEqual(parseTips(tipsToString(markSeen(NO_TIPS_SEEN, 'quiet'))), markSeen(NO_TIPS_SEEN, 'quiet'));
  // Junk is ignored; nothing stored means nothing seen.
  assert.deepEqual(parseTips('when,bogus,,'), markSeen(NO_TIPS_SEEN, 'when'));
  assert.deepEqual(parseTips(null), NO_TIPS_SEEN);
  assert.deepEqual(parseTips(''), NO_TIPS_SEEN);
});

test('an earlier version stored the Home tips too: they are dropped and the Settings ones are kept', () => {
  assert.deepEqual(parseTips('add,settings,awake,listen,latest,when').seen, ['when']);
  assert.equal(nextTip(parseTips('add,settings,awake'), TIP_IDS), 'when');
});

test('the How often tip sits above its card, the others under theirs', () => {
  assert.deepEqual(TIP_IDS.map(tipEdge), ['top', 'top', 'bottom']);
});

test('a new tip scrolls into view only when it is not already there', () => {
  // Already in view: leave the page alone.
  assert.equal(tipScrollTarget('top', 400, 140, 200, 700), null);
  // Far below: scroll so the tip, with room above for its control, is on screen.
  assert.equal(tipScrollTarget('top', 1500, 140, 0, 700), 1185); // room above for the card it explains
  assert.equal(tipScrollTarget('bottom', 1500, 140, 0, 700), 1395);
  // Scrolled past it: scroll back up.
  assert.equal(tipScrollTarget('top', 500, 140, 900, 700), 185);
  // At the top of the page and the tip is first: nothing to do.
  assert.equal(tipScrollTarget('top', 8, 140, 0, 700), null);
  // Never a negative offset.
  assert.equal(tipScrollTarget('top', 100, 140, 600, 700), 0);
});

test('a tip is always scrolled into view, even under a tall card or at a large font', () => {
  // A card and its tip taller than the screen: the tip's bottom edge comes to the bottom of the screen, not the card's top to the top.
  assert.equal(tipScrollTarget('bottom', 1000, 900, 0, 700), 1216);
  // The visible area is small (a large font, with the add bar taking half the screen): the tip still ends up inside it.
  const to = tipScrollTarget('bottom', 1000, 160, 0, 400)!;
  assert.ok(1000 + 160 - to <= 400, 'the tip ends above the bottom of the visible area');
});
