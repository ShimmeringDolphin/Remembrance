import assert from 'node:assert/strict';
import { test } from 'node:test';

import { checkReminders } from './helpCheck.ts';
import { defaultSettings } from './settings.ts';
import type { Point } from './types';

const point = (id: string, archived = false): Point => ({
  id, kind: 'note', text: 'x', answer: null, category: 'long_term', private: false, archived, createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z',
  appearances: 0, lastAppearedAt: null, expiresAt: null, pace: 'normal', voice: null,
});
const settings = defaultSettings('en'); // 7:00 to 22:00, every hour
const at = (h: number, m = 0) => new Date(2026, 11, 31, h, m);

test('with nothing in the way, Help says when the next reminder is due', () => {
  const c = checkReminders(true, settings, [point('a'), point('b', true)], at(10, 20));
  assert.deepEqual([c.stopped, c.live, c.next?.getHours()], [null, 1, 11]);
});

test('late in the evening the next one is tomorrow morning, and quiet hours are skipped', () => {
  const late = checkReminders(true, settings, [point('a')], at(23)).next;
  assert.deepEqual([late?.getFullYear(), late?.getDate()], [2027, 1]);
  const quiet = checkReminders(true, { ...settings, quiet: [{ start: '10:30', end: '14:30' }] }, [point('a')], at(10, 20)).next;
  assert.ok(quiet && quiet >= at(14, 30), 'not before the quiet hours end');
});

test('the first thing that stops reminders is named, in the order a person can fix it', () => {
  const asleep = { ...settings, asleep: true };
  assert.equal(checkReminders(false, asleep, [], at(10)).stopped, 'off');
  assert.equal(checkReminders(true, asleep, [], at(10)).stopped, 'asleep');
  assert.equal(checkReminders(true, settings, [point('a', true)], at(10)).stopped, 'empty');
  assert.equal(checkReminders(true, asleep, [point('a')], at(10)).next, null);
});
