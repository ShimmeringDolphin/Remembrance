// The day line on Home: today's reminders as stars on a line, from the first to the last, with a marker for now.
// Pure: drawn from the saved settings by the same planner that books the reminders, so it shows no timer and books nothing.
import { planTimes } from './planner.ts';
import { isReviewed } from './review.ts';
import type { Point, Settings } from './types';

/** `reviewed`: gone through in the app. `came`: its time has passed. `ahead`: still to come. */
export type StarState = 'reviewed' | 'came' | 'ahead';

export interface DayLine {
  /** Each of today's reminders, as a place on the line (0 = first, 1 = last). */
  stars: { frac: number; state: StarState; at: Date }[];
  /** Where now sits on the line (0 to 1), moved only when the screen is drawn. */
  now: number;
  first: Date;
  last: Date;
}

const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/**
 * Today's line, drawn as if Awake (the screen fades it while Asleep). Null when nothing is planned today; a gap in quiet hours
 * shows as a wider space between stars. `since` is when the first point was written: no reminder came before it, so no star is drawn there.
 */
export function dayLine(settings: Settings, now: Date, since: Date | null = null, reviewed: readonly string[] = []): DayLine | null {
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const times = planTimes({ ...settings, asleep: false }, new Date(dayStart.getTime() - 1), 400).filter((d) => sameDay(d, now));
  if (times.length === 0) return null;
  const first = times[0];
  const last = times[times.length - 1];
  const span = last.getTime() - first.getTime();
  const place = (d: Date) => (span === 0 ? 0.5 : Math.min(1, Math.max(0, (d.getTime() - first.getTime()) / span)));
  const state = (d: Date): StarState => (d.getTime() > now.getTime() ? 'ahead' : isReviewed(reviewed, d) ? 'reviewed' : 'came');
  return {
    stars: times.filter((d) => !since || d.getTime() >= since.getTime()).map((at) => ({ at, frac: place(at), state: state(at) })),
    now: place(now),
    first,
    last,
  };
}

/** When the first point was written, or null with no points. Put-away points count: reminders came for them too. */
export function firstWritten(points: readonly Point[]): Date | null {
  const times = points.map((p) => Date.parse(p.createdAt)).filter(Number.isFinite);
  return times.length > 0 ? new Date(Math.min(...times)) : null;
}

/** The next reminder the saved settings plan, or null (Asleep, or nothing in the coming days). */
export const nextReminder = (settings: Settings, now: Date): Date | null => planTimes(settings, now, 1)[0] ?? null;

/** A place on the sky's arc: `frac` 0 to 1 from left to right, `lift` px higher in the middle than at the ends. */
export const arcAt = (frac: number, width: number, lift: number, pad: number): { x: number; y: number } => ({
  x: pad + frac * Math.max(0, width - 2 * pad),
  y: pad + lift - 4 * lift * frac * (1 - frac),
});

export interface DayStrip {
  /** Each planned reminder on an ordinary day, as a place on the 24-hour line (0 = midnight, 1 = next midnight). */
  stars: number[];
  /** Quiet hours as spans on the same line; a range that crosses midnight is two spans. */
  quiet: { from: number; to: number }[];
}

const minuteOf = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Settings' "Your day": the reminders the saved settings plan for an ordinary day, whatever Awake or Asleep says right now. */
export function dayStrip(settings: Settings, today: Date): DayStrip {
  const dayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const times = planTimes({ ...settings, asleep: false, session: null }, new Date(dayStart.getTime() - 1), 400).filter((d) => sameDay(d, today));
  const quiet: DayStrip['quiet'] = [];
  for (const r of settings.quiet) {
    const a = minuteOf(r.start);
    const b = minuteOf(r.end);
    if (a <= b) quiet.push({ from: a / 1440, to: b / 1440 });
    else quiet.push({ from: a / 1440, to: 1 }, { from: 0, to: b / 1440 });
  }
  return { stars: times.map((d) => (d.getHours() * 60 + d.getMinutes()) / 1440), quiet };
}
