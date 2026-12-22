/**
 * A click on a jewel in the movement, passed from the lazy scene chunk to
 * the page: a plain window event, so the page needs no scene code to hear
 * it. The register turns the picked jewel to twelve.
 */
const PICK = "calibre:pick";

export function pickJewel(n: number) {
  window.dispatchEvent(new CustomEvent(PICK, { detail: n }));
}

export function onPickJewel(listener: (n: number) => void) {
  const handle = (event: Event) => {
    if (event instanceof CustomEvent) {
      const n: unknown = event.detail;
      if (typeof n === "number" && Number.isInteger(n) && n > 0) listener(n);
    }
  };
  window.addEventListener(PICK, handle);
  return () => window.removeEventListener(PICK, handle);
}

/** How far, px, a press may travel and still count as a click, not a turn. */
export const CLICK_SLOP = 6;

/** The jewel nearest (x, y) within `reach` px, from 1, or 0 for none. */
export function nearestJewel(
  centres: ReadonlyMap<number, { x: number; y: number }>,
  x: number,
  y: number,
  reach: number
): number {
  let best = 0;
  let bestD = reach;
  for (const [n, c] of centres) {
    const d = Math.hypot(c.x - x, c.y - y);
    if (d <= bestD) {
      best = n;
      bestD = d;
    }
  }
  return best;
}
