/**
 * Where to scroll so a row that has just opened is on screen, or null when it already is. `top` and `height` are the row's place in the
 * scrolling content, `offset` how far the page is scrolled now, `viewport` how tall the scrolling area is. A row taller than the screen shows from its top.
 */
export function revealOffset(top: number, height: number, offset: number, viewport: number, gap = 12): number | null {
  if (top - gap >= offset && top + height + gap <= offset + viewport) return null;
  const down = top + height + gap - viewport;
  const target = Math.max(0, Math.round(top - gap < offset || down > top - gap ? top - gap : down));
  return Math.abs(target - offset) < 4 ? null : target;
}
