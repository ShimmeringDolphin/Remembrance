// The first-run tips on Settings. A few short cards, one at a time, each shown once, each pointing at one control.
// (Home has none: its symbols are explained once, in Help.)
// Pure: what has been seen is one short string kept by the app; this decides which tip is next.

/** In the order they are offered: top to bottom on Settings. */
export const TIP_IDS = ['when', 'quiet', 'pace'] as const;
export type TipId = (typeof TIP_IDS)[number];

/** What has been seen: tips done one by one, or all of them switched off with "Skip tips". */
export interface TipState {
  off: boolean;
  seen: TipId[];
}

export const NO_TIPS_SEEN: TipState = { off: false, seen: [] };

/** Reads the stored string ("off" or "when,quiet"); ids of tips that no longer exist are dropped, and anything unreadable counts as nothing seen. */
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
 * The side of the card its small arrow grows from, so it points at the control the tip explains: up from a card that sits under its
 * control, or down for the How often tip, which sits above its card because the hours and number of points are at the top of that card.
 */
export const tipEdge = (id: TipId): 'top' | 'bottom' => (id === 'pace' ? 'bottom' : 'top');

/**
 * Where to scroll so a new tip and the control it explains are both on screen: the offset to scroll to, or null to leave the page where it is
 * (the tip is already in view, or the page is already there). `y` and `height` are the card's place in the scrolling content, `offset` is how far the page
 * is scrolled now and `viewport` how tall the scrolling area is. A tip with its arrow up explains a card above it, so it is left room for that card (almost half the screen) above it.
 */
export function tipScrollTarget(edge: 'top' | 'bottom', y: number, height: number, offset: number, viewport: number): number | null {
  const lead = (edge === 'top' ? 0.45 : 0.15) * viewport;
  const inView = y - offset >= lead / 2 && y + height - offset <= viewport;
  if (inView) return null;
  // Room above for the control, but never so much that the tip itself ends up below the visible area (a tall card, or a large font).
  const target = Math.max(0, Math.round(Math.max(y - lead, y + height - viewport + 16)));
  return Math.abs(target - offset) < 4 ? null : target;
}
