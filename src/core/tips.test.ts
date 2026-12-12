import assert from 'node:assert/strict';
import test from 'node:test';

import { HOME_TIPS, markSeen, nextTip, NO_TIPS_SEEN, parseTips, SETTINGS_TIPS, skipAll, tipPointer, tipScrollTarget, tipsToString, TIP_IDS } from './tips.ts';

test('tips come one at a time in order, each once', () => {
  let s = NO_TIPS_SEEN;
  const seenOrder: string[] = [];
  for (let i = 0; i < 12; i++) {
    const t = nextTip(s, TIP_IDS);
    if (!t) break;
    seenOrder.push(t);
    s = markSeen(s, t);
  }
  assert.deepEqual(seenOrder, ['add', 'settings', 'awake', 'listen', 'latest', 'when', 'quiet', 'pace']);
  assert.equal(nextTip(s, TIP_IDS), null);
});

test('a tip whose control is not on screen waits, and the next visible one is shown', () => {
  assert.equal(nextTip(NO_TIPS_SEEN, ['awake', 'listen']), 'awake');
  assert.equal(nextTip(markSeen(NO_TIPS_SEEN, 'add'), ['settings', 'awake', 'listen']), 'settings');
  assert.equal(nextTip(markSeen(NO_TIPS_SEEN, 'awake'), ['listen']), 'listen');
  // Once the latest-reminder button appears, its tip is still offered.
  const s = markSeen(markSeen(markSeen(markSeen(NO_TIPS_SEEN, 'add'), 'awake'), 'listen'), 'settings');
  assert.equal(nextTip(s, ['add', 'settings', 'awake', 'listen']), null);
  assert.equal(nextTip(s, HOME_TIPS), 'latest');
});

test('skip switches every tip off, and the stored string round-trips', () => {
  assert.equal(nextTip(skipAll(), TIP_IDS), null);
  assert.equal(tipsToString(skipAll()), 'off');
  assert.deepEqual(parseTips('off'), skipAll());
  assert.deepEqual(parseTips('awake,latest').seen, ['awake', 'latest']);
  assert.deepEqual(parseTips(tipsToString(markSeen(NO_TIPS_SEEN, 'listen'))), markSeen(NO_TIPS_SEEN, 'listen'));
  // Junk is ignored; nothing stored means nothing seen.
  assert.deepEqual(parseTips('awake,bogus,,'), markSeen(NO_TIPS_SEEN, 'awake'));
  assert.deepEqual(parseTips(null), NO_TIPS_SEEN);
  assert.deepEqual(parseTips(''), NO_TIPS_SEEN);
  assert.equal(nextTip(parseTips('off'), TIP_IDS), null);
});

test('the add tip comes first on Home, then the Settings tip at the top, not held up by the Listen tip below', () => {
  assert.equal(nextTip(NO_TIPS_SEEN, ['add', 'settings', 'awake', 'listen']), 'add');
  assert.equal(nextTip(markSeen(NO_TIPS_SEEN, 'add'), ['add', 'settings', 'awake', 'listen']), 'settings');
  assert.equal(nextTip(markSeen(markSeen(NO_TIPS_SEEN, 'add'), 'settings'), ['add', 'settings', 'awake', 'listen']), 'awake');
});

test('Settings tips come one at a time, top to bottom, and neither screen waits on the other', () => {
  // A new user opening Settings before finishing the Home tips still gets the Settings ones.
  assert.equal(nextTip(NO_TIPS_SEEN, SETTINGS_TIPS), 'when');
  assert.equal(nextTip(markSeen(NO_TIPS_SEEN, 'when'), SETTINGS_TIPS), 'quiet');
  assert.equal(nextTip(markSeen(markSeen(NO_TIPS_SEEN, 'when'), 'quiet'), SETTINGS_TIPS), 'pace');
  assert.equal(nextTip(markSeen(markSeen(markSeen(NO_TIPS_SEEN, 'when'), 'quiet'), 'pace'), SETTINGS_TIPS), null);
  // And seeing them leaves Home's tips where they were.
  assert.equal(nextTip(markSeen(NO_TIPS_SEEN, 'when'), HOME_TIPS), 'add');
  // Skip tips on either screen switches off both.
  assert.equal(nextTip(skipAll(), SETTINGS_TIPS), null);
  // Someone who saw all four older Home tips gets only the new ones.
  const older = parseTips('settings,awake,listen,latest');
  assert.equal(nextTip(older, HOME_TIPS), 'add');
  assert.equal(nextTip(older, SETTINGS_TIPS), 'when');
  assert.deepEqual(parseTips('add,when,quiet,pace').seen, ['add', 'when', 'quiet', 'pace']);
});

test('every tip has an arrow that points at its control', () => {
  // Controls above the card (menu, toggle, Listen) get an arrow on top; the latest button sits below its card.
  assert.deepEqual(tipPointer('settings'), { edge: 'top', align: 'right' });
  assert.deepEqual(tipPointer('awake'), { edge: 'top', align: 'left' });
  assert.deepEqual(tipPointer('listen'), { edge: 'top', align: 'right' });
  assert.deepEqual(tipPointer('pace'), { edge: 'bottom', align: 'left' }); // above its card, whose hours and points are at the top
  assert.deepEqual(tipPointer('when'), { edge: 'top', align: 'left' });
  assert.deepEqual(tipPointer('latest'), { edge: 'bottom', align: 'middle' });
  // The add card sits above the box (arrow down at the left); Settings cards sit under the card they explain.
  assert.deepEqual(tipPointer('add'), { edge: 'bottom', align: 'left' });
  for (const id of SETTINGS_TIPS) assert.deepEqual(tipPointer(id), id === 'pace' ? { edge: 'bottom', align: 'left' } : { edge: 'top', align: 'left' });
  for (const id of TIP_IDS) assert.ok(tipPointer(id));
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
