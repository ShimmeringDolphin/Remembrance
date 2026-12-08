// The first-run tips on Home and Settings. A few short cards, one at a time, each shown once, each pointing at one control.
// Pure: what has been seen is one short string kept by the app; this decides which tip is next.

/**
 * In the order they are offered. Home first: the box to write a point in (pinned at the bottom, so always on screen, and the most basic step),
 * then the rest in the order they sit on Home, top to bottom, so a tip never waits behind one that is off screen.
 * Then Settings, top to bottom. Each screen passes only its own ids as visible, so the two sets never wait on each other.
 */
export const HOME_TIPS = ['add', 'settings', 'awake', 'listen', 'latest'] as const;
export const SETTINGS_TIPS = ['when', 'quiet', 'pace'] as const;
export const TIP_IDS = [...HOME_TIPS, ...SETTINGS_TIPS] as const;
export type TipId = (typeof TIP_IDS)[number];

/** What has been seen: tips done one by one, or all of them switched off with "Skip tips". */
export interface TipState {
  off: boolean;
  seen: TipId[];
}

export const NO_TIPS_SEEN: TipState = { off: false, seen: [] };

/** Reads the stored string ("off" or "awake,latest"); anything unreadable counts as nothing seen. */
export function parseTips(stored: string | null): TipState {
  if (stored === 'off') return { off: true, seen: [] };
  if (!stored) return NO_TIPS_SEEN;
  const seen = stored.split(',').filter((id): id is TipId => (TIP_IDS as readonly string[]).includes(id));
  return { off: false, seen };
}

export const tipsToString = (s: TipState): string => (s.off ? 'off' : s.seen.join(','));

/** The tip to show now: the first one not seen whose control is on screen. Null when none or switched off. */
export function nextTip(state: TipState, visible: readonly TipId[]): TipId | null {
  if (state.off) return null;
  return TIP_IDS.find((id) => !state.seen.includes(id) && visible.includes(id)) ?? null;
}

export const markSeen = (s: TipState, id: TipId): TipState => (s.seen.includes(id) ? s : { off: s.off, seen: [...s.seen, id] });
export const skipAll = (): TipState => ({ off: true, seen: [] });

/**
 * Where the small arrow on a tip card sits, so it points at the control the tip explains.
 * `edge` is the side of the card the arrow grows from (top: the control is above the card; bottom: below it).
 * `align` is where along that edge: the menu and Listen button sit at the right, the Awake/Asleep toggle at the left, the latest button in the middle.
 * The add tip sits just above the box it explains (arrow down, at the left where the box starts); so does the How often tip, above its card, whose hours and number of points are at the top (arrow down, at the left); the other Settings tips sit under the card they explain (arrow up, at the left where its choices start).
 */
export interface TipPointer {
  edge: 'top' | 'bottom';
  align: 'left' | 'middle' | 'right';
}
export const tipPointer = (id: TipId): TipPointer =>
  id === 'add' ? { edge: 'bottom', align: 'left' }
  : id === 'pace' ? { edge: 'bottom', align: 'left' }
  : id === 'when' || id === 'quiet' ? { edge: 'top', align: 'left' }
  : id === 'settings' ? { edge: 'top', align: 'right' }
  : id === 'awake' ? { edge: 'top', align: 'left' }
  : id === 'listen' ? { edge: 'top', align: 'right' }
  : { edge: 'bottom', align: 'middle' };

/**
 * Where to scroll so a new tip and the control it explains are both on screen: the offset to scroll to, or null to leave the page where it is
 * (the tip is already in view, or the page is already there). `y` and `height` are the card's place in the scrolling content, `offset` is how far the page
 * is scrolled now and `viewport` how tall the scrolling area is. A tip with its arrow up explains a card above it, so it is left room for that card (almost half the screen) above it.
 */
export function tipScrollTarget(edge: TipPointer['edge'], y: number, height: number, offset: number, viewport: number): number | null {
  const lead = (edge === 'top' ? 0.45 : 0.15) * viewport;
  const inView = y - offset >= lead / 2 && y + height - offset <= viewport;
  if (inView) return null;
  // Room above for the control, but never so much that the tip itself ends up below the visible area (a tall card, or a large font).
  const target = Math.max(0, Math.round(Math.max(y - lead, y + height - viewport + 16)));
  return Math.abs(target - offset) < 4 ? null : target;
}
