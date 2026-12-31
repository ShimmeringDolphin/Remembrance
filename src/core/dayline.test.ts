import assert from 'node:assert/strict';
import { test } from 'node:test';

import { arcAt, dayLine, firstWritten, nextReminder } from './dayline.ts';
import { defaultSettings } from './settings.ts';
import type { Point } from './types';

const settings = { ...defaultSettings('en'), mode: 'hours' as const, from: '09:00', to: '21:00', every: 60, asleep: false, quiet: [] };

test('today runs from the first to the last reminder, past ones marked', () => {
  const now = new Date(2026, 10, 28, 12, 30);
  const line = dayLine(settings, now)!;
  assert.ok(line.stars.length >= 11);
  assert.equal(line.stars[0].frac, 0);
  assert.equal(line.stars[line.stars.length - 1].frac, 1);
  assert.equal(line.stars[0].state, 'came');
  assert.equal(line.stars[line.stars.length - 1].state, 'ahead');
  assert.ok(line.now > 0.2 && line.now < 0.6);
  assert.ok(line.stars.every((s) => s.at.getDate() === 28));
});

test('the line is the same while Asleep, so the screen can fade it instead of losing it', () => {
  const now = new Date(2026, 10, 28, 12, 0);
  assert.deepEqual(dayLine({ ...settings, asleep: true }, now), dayLine(settings, now));
});

test('a reminder gone through is reviewed, others that came are not, and none is drawn before the first point', () => {
  const now = new Date(2026, 10, 28, 15, 30);
  const all = dayLine(settings, now)!;
  const seen = all.stars[2].at;
  const line = dayLine(settings, now, new Date(2026, 10, 28, 10, 30), [seen.toISOString()])!;
  assert.equal(line.stars.length, all.stars.filter((s) => s.at.getHours() * 60 + s.at.getMinutes() >= 630).length);
  assert.deepEqual(line.stars.filter((s) => s.state === 'reviewed').map((s) => s.at), [seen]);
  assert.ok(line.stars.some((s) => s.state === 'came'));
  // The line still runs over the whole day, so the first star keeps its place on it.
  assert.equal(line.first.getTime(), all.first.getTime());
  assert.ok(line.stars[0].frac > 0);
});

test('the first point is the oldest one, put away or not', () => {
  assert.equal(firstWritten([]), null);
  const p = (createdAt: string, archived = false) => ({ createdAt, archived }) as Point;
  assert.equal(firstWritten([p('2026-11-28T06:00:00.000Z'), p('2026-11-27T06:00:00.000Z', true)])!.toISOString(), '2026-11-27T06:00:00.000Z');
});

test('the next reminder is the first planned one, tomorrow if today is over, and none while Asleep', () => {
  const evening = new Date(2026, 10, 28, 20, 40);
  assert.equal(nextReminder(settings, evening)!.getDate(), 29);
  assert.equal(nextReminder({ ...settings, asleep: true }, evening), null);
});

test('the arc rises to the middle and ends level', () => {
  assert.deepEqual(arcAt(0, 330, 44, 14), { x: 14, y: 58 });
  assert.deepEqual(arcAt(0.5, 330, 44, 14), { x: 165, y: 14 });
  assert.deepEqual(arcAt(1, 330, 44, 14), { x: 316, y: 58 });
});

test('quiet hours leave a wider gap and no star inside it', () => {
  const quiet = [{ start: '13:00', end: '15:00' }];
  const line = dayLine({ ...settings, quiet }, new Date(2026, 10, 28, 10, 0))!;
  assert.ok(line.stars.every((s) => s.at.getHours() < 13 || s.at.getHours() >= 15));
});

import { dayStrip } from './dayline.ts';

test('the settings strip shows reminders even while Asleep, and splits quiet hours that cross midnight', () => {
  const today = new Date(2026, 10, 28, 12, 0);
  const strip = dayStrip({ ...settings, asleep: true, quiet: [{ start: '22:00', end: '06:00' }] }, today);
  assert.ok(strip.stars.length >= 11);
  assert.ok(strip.stars.every((f) => f >= 9 / 24 - 0.01 && f <= 21 / 24 + 0.01));
  assert.deepEqual(strip.quiet.map((q) => [Math.round(q.from * 24), Math.round(q.to * 24)]), [[22, 24], [0, 6]]);
});

test('the strip count leaves out quiet hours, so "about N a day" matches', () => {
  const today = new Date(2026, 10, 28, 8, 0);
  const without = dayStrip(settings, today).stars.length;
  const withQuiet = dayStrip({ ...settings, quiet: [{ start: '13:00', end: '15:00' }] }, today).stars.length;
  assert.ok(withQuiet < without);
});
