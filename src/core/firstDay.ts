// Which day a Daily point starts to count from. Normally today; tomorrow when it would not come back any more today, so that a point
// for one day, written late in the evening, is not gone at midnight without a single reminder.
import { sameDay } from './expiry.ts';
import { planSlots } from './planner.ts';
import type { Point, Settings } from './types';

/** More than a day can hold: every 15 minutes for 24 hours, and a session. */
const TODAY = 120;

/** Would this point come back today as a live Daily point? Without an id: a point written now. Asks the planner that books the reminders. */
export function comesToday(points: readonly Point[], settings: Settings, now: Date, id?: string): boolean {
  const stamp = now.toISOString();
  const blank: Point = {
    id: 'new', kind: 'note', text: '', answer: null, category: 'daily', private: false, archived: false, createdAt: stamp, updatedAt: stamp,
    appearances: 0, lastAppearedAt: null, expiresAt: null, pace: 'normal', voice: null,
  };
  const found = points.find((p) => p.id === id);
  const me: Point = found ? { ...found, category: 'daily', archived: false, expiresAt: null, pace: found.category === 'daily' ? found.pace : 'normal' } : blank;
  const all = [...points.filter((p) => p.id !== me.id), me];
  return planSlots(all, { ...settings, asleep: false }, now, TODAY).some((s) => sameDay(s.at, now) && s.pointIds.includes(me.id));
}

/** The day that counts as day 1. */
export const dayOne = (points: readonly Point[], settings: Settings, now: Date, id?: string): Date =>
  comesToday(points, settings, now, id) ? now : new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
