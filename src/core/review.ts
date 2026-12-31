// Which reminders the user has gone through, so the day line can show them bright. Pure: a short list of due times.

/** Reviews older than this are dropped; the day line only ever shows today. */
const KEEP_MS = 2 * 86400000;
/** A due time and its star can differ by the few minutes a reminder is moved so it does not feel like a clock. */
const NEAR_MS = 5 * 60000;

/** The stored list of due times (ISO); damaged data reads as none. */
export function parseReviewed(json: string | null | undefined): string[] {
  try {
    const v: unknown = json ? JSON.parse(json) : null;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && Number.isFinite(Date.parse(x))) : [];
  } catch {
    return [];
  }
}

/** Adds one reminder by its due time, once, and forgets those from before yesterday. */
export function markReviewed(list: readonly string[], at: string, now: Date): string[] {
  if (!Number.isFinite(Date.parse(at))) return [...list];
  return [...new Set([...list, at])].filter((x) => now.getTime() - Date.parse(x) < KEEP_MS);
}

/** Has the reminder due at this time been gone through? */
export const isReviewed = (list: readonly string[], at: Date): boolean => list.some((x) => Math.abs(Date.parse(x) - at.getTime()) <= NEAR_MS);
