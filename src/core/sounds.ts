// Which sound a reminder plays. Android fixes a channel's sound when the channel is created, so every sound has a
// channel of its own; the file names are listed in app.json, which puts them in the app at build time.
import type { Settings } from './types';

/** The slider's stops, quiet to loud. Fixed, because each one is a sound file and a channel. */
export const LOUDNESS = [1, 2, 3, 4, 5] as const;
export type Loudness = (typeof LOUDNESS)[number];
/** `gentle` is the first version's short chime; `phone` (Android only) is whatever tune the user picks in the phone's settings. */
export const TUNES = ['chime', 'bells', 'bowl', 'gentle', 'phone'] as const;
export type Tune = (typeof TUNES)[number];

export const SILENT_CHANNEL = 'points';

export interface ReminderSound {
  channel: string;
  /** A bundled file, `default` for the phone's own notification sound, or null for silence. */
  file: string | null;
}

/** Only our own longer tunes come in five strengths. */
export const hasLoudness = (tune: Tune): boolean => tune !== 'gentle' && tune !== 'phone';

/** Saved before the slider: the same three sounds are now stops 3, 4 and 5. */
const OLD_LOUDNESS: Record<string, Loudness> = { soft: 3, medium: 4, loud: 5 };
export const savedLoudness = (v: unknown): Loudness | undefined =>
  LOUDNESS.find((x) => x === v) ?? (typeof v === 'string' && Object.hasOwn(OLD_LOUDNESS, v) ? OLD_LOUDNESS[v] : undefined);

/** The stop under a finger at `x` on a slider `width` wide, where each stop has an equal share. */
export function loudnessAt(x: number, width: number): Loudness {
  const i = width > 0 ? Math.floor((x / width) * LOUDNESS.length) : 0;
  return LOUDNESS[Math.min(LOUDNESS.length - 1, Math.max(0, i))];
}

export function soundFor(s: Pick<Settings, 'sound' | 'tune' | 'loudness'>): ReminderSound {
  if (!s.sound) return { channel: SILENT_CHANNEL, file: null };
  // The first version's channel keeps its name, so a sound a user already chose for it in the phone's settings stays.
  if (s.tune === 'gentle') return { channel: 'points-gentle', file: 'gentle.wav' };
  if (s.tune === 'phone') return { channel: 'points-phone', file: 'default' };
  return { channel: `points-${s.tune}-${s.loudness}`, file: `${s.tune}_${s.loudness}.wav` };
}

/** Our sound channels that no reminder uses any more, so the phone's settings list only the one in use. */
export const unusedChannels = (existing: readonly string[], inUse: string): string[] =>
  existing.filter((c) => c.startsWith('points-') && c !== inUse);
