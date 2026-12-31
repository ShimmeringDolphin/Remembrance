// What Help says under "No reminders?": the few things a reminder needs, looked up instead of explained.
import { nextReminder } from './dayline.ts';
import type { Point, Settings } from './types';

export interface ReminderCheck {
  /** The first thing that stops every reminder, or null when nothing does. */
  stopped: 'off' | 'asleep' | 'empty' | null;
  /** Points that can come back (not put away). */
  live: number;
  /** When the next reminder is due, by the planner itself, so hours and quiet hours are counted in. Null while something stops them. */
  next: Date | null;
}

export function checkReminders(allowed: boolean, settings: Settings, points: readonly Point[], now: Date): ReminderCheck {
  const live = points.filter((p) => !p.archived).length;
  const stopped = !allowed ? 'off' : settings.asleep ? 'asleep' : live === 0 ? 'empty' : null;
  return { stopped, live, next: stopped ? null : nextReminder(settings, now) };
}
