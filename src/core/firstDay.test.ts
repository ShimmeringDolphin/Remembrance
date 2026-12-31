import assert from 'node:assert/strict';
import { test } from 'node:test';

import { expiryFor } from './expiry.ts';
import { comesToday, dayOne } from './firstDay.ts';
import { planSlots } from './planner.ts';
import { defaultSettings } from './settings.ts';
import type { Point } from './types.ts';

const settings = defaultSettings('en'); // 7:00 to 22:00, every hour
const at = (h: number, m = 0) => new Date(2026, 11, 31, h, m);
const point = (id: string, o: Partial<Point> = {}): Point => ({
  id, kind: 'note', text: id, answer: null, category: 'daily', private: false, archived: false, createdAt: `2026-12-30T00:00:0${id.length}.000Z`,
  updatedAt: '2026-12-30T00:00:00.000Z', appearances: 0, lastAppearedAt: null, expiresAt: null, pace: 'normal', voice: null, ...o,
});
const written = (now: Date, days: number, others: Point[] = []) =>
  point('new', { createdAt: now.toISOString(), expiresAt: expiryFor(dayOne(others, settings, now), days).toISOString() });

test('a point for one day comes back also when it is written after the last reminder', () => {
  for (const now of [at(7, 30), at(14, 10), at(20, 10), at(21, 30), at(23, 50)]) {
    const p = written(now, 1);
    assert.ok(planSlots([p], settings, now).some((s) => s.pointIds.includes(p.id)), `nothing comes for a point written at ${now.getHours()}:${now.getMinutes()}`);
  }
});

test('with reminders left today, today is day one, as before', () => {
  assert.equal(comesToday([], settings, at(14, 10)), true);
  assert.deepEqual(expiryFor(dayOne([], settings, at(14, 10)), 1), new Date(2027, 0, 1));
});

test('after the last reminder, day one is tomorrow, also across the year end', () => {
  assert.equal(comesToday([], settings, at(23)), false);
  assert.deepEqual(expiryFor(dayOne([], settings, at(23)), 1), new Date(2027, 0, 2));
  assert.deepEqual(expiryFor(dayOne([], settings, at(23)), 6), new Date(2027, 0, 7));
});

test('day one is tomorrow when reminders are left today but the point has no turn in them', () => {
  const others = Array.from({ length: 14 }, (_, i) => point('x'.repeat((i % 9) + 1) + i));
  for (let h = 7; h < 24; h++) {
    const now = at(h, 10);
    const p = written(now, 1, others);
    assert.ok(planSlots([...others, p], settings, now).some((s) => s.pointIds.includes(p.id)), `no turn for a point written at ${h}:10`);
  }
});

test('asleep counts as awake, because the last day moves on by itself while asleep', () => {
  assert.equal(comesToday([], { ...settings, asleep: true }, at(14)), true);
});

test('a put-away or Long-term point is judged as the live Daily point it is about to be', () => {
  const old = point('old', { archived: true, expiresAt: at(1).toISOString() });
  assert.equal(comesToday([old], settings, at(14), 'old'), true);
  assert.equal(comesToday([point('lt', { category: 'long_term' })], settings, at(23), 'lt'), false);
});
