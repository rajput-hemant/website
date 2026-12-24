/**
 * The linen tester on the resume: a round glass laid on the sheet that
 * shows the type under it magnified. Its place is the glass's centre in
 * the sheet's own pixels, kept so the whole glass stays on the paper.
 * Plain numbers, so the hand, the keys and the tests read the same values.
 */

export type Spot = { x: number; y: number };

/** How many times the glass magnifies. */
export const LOUPE_ZOOM = 2.5;

/** One arrow key's move, as a share of the sheet's side. */
export const LOUPE_STEP = 0.04;
/** One Page key's move down or up the sheet. */
export const LOUPE_PAGE = 0.2;

const clamp = (v: number, lo: number, hi: number) =>
  hi < lo ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v));

/** The glass's centre kept on a sheet `w` by `h` with a glass of radius `r`: never over the paper's edge. */
export function keepOnSheet(spot: Spot, w: number, h: number, r: number): Spot {
  const x = Number.isFinite(spot.x) ? spot.x : w / 2;
  const y = Number.isFinite(spot.y) ? spot.y : h / 2;
  return { x: clamp(x, r, w - r), y: clamp(y, r, h - r) };
}

/**
 * Where a key moves the glass on a sheet `w` by `h`: the arrows a step
 * each way, Page keys a fifth down or up, Home to the head of the sheet
 * and End to its foot. Null for a key the glass ignores.
 */
export function spotByKey(
  spot: Spot,
  key: string,
  w: number,
  h: number
): Spot | null {
  switch (key) {
    case "ArrowLeft":
      return { x: spot.x - LOUPE_STEP * w, y: spot.y };
    case "ArrowRight":
      return { x: spot.x + LOUPE_STEP * w, y: spot.y };
    case "ArrowUp":
      return { x: spot.x, y: spot.y - LOUPE_STEP * h };
    case "ArrowDown":
      return { x: spot.x, y: spot.y + LOUPE_STEP * h };
    case "PageUp":
      return { x: spot.x, y: spot.y - LOUPE_PAGE * h };
    case "PageDown":
      return { x: spot.x, y: spot.y + LOUPE_PAGE * h };
    case "Home":
      return { x: spot.x, y: 0 };
    case "End":
      return { x: spot.x, y: h };
    default:
      return null;
  }
}

/** How far down the sheet the glass is, 0 to 100, for the slider's value. */
export function downTheSheet(y: number, h: number, r: number): number {
  const run = h - 2 * r;
  if (!(run > 0)) return 0;
  return Math.round(Math.min(1, Math.max(0, (y - r) / run)) * 100);
}

/** The part of the sheet whose band holds `y`: the last part that starts at or above it. */
export function partAt(
  parts: readonly { name: string; top: number }[],
  y: number
): string {
  let name = parts[0]?.name ?? "";
  for (const part of parts) if (part.top <= y) name = part.name;
  return name;
}

/** What the glass says: the part under it and the size of the type there. */
export function sayGlass(part: string, px: number, down: number): string {
  const size = px > 0 ? `, ${Math.round(px)}px type` : "";
  return `Over ${part}${size}, ${down}% down the sheet`;
}
