import { silhouette } from "./mobile/silhouette";

/**
 * The stabile on the studio wall (/about): the materials as a standing
 * sculpture on a turntable, the other half of the sculptor's work beside the
 * mobile. One steel fin for each group of skills, set round a spine on its
 * own arm, oldest group at the top; a fin's area is its group's size (one
 * unit and a quarter for every skill in it, as a sheet's area is its years),
 * and its outline is cut from the group's id by the mobile's own cutter.
 * Turned, the fin square to you is the group you read. Nothing is typed
 * in: every fin is a group the page lists.
 */

export type StabileFin = {
  id: string;
  title: string;
  items: readonly string[];
  /** Where it stands round the spine, degrees clockwise seen from above. */
  angle: number;
  /** How far down the spine its arm is, 0 (top) to 1 (foot). */
  drop: number;
  /** Area in units: 1 + 0.25 per skill. */
  area: number;
  /** Its outline (`silhouette`), hole at the arm, y up, unit area. */
  outline: readonly number[];
};

export function stabile(
  groups: readonly { id: string; title: string; items: readonly string[] }[]
): StabileFin[] {
  const n = groups.length;
  return groups.map((group, i) => ({
    id: group.id,
    title: group.title,
    items: group.items,
    angle: n > 0 ? (360 / n) * i : 0,
    drop: n > 1 ? i / (n - 1) : 0.5,
    area: 1 + 0.25 * group.items.length,
    outline: silhouette(`stabile:${group.id}`).outline,
  }));
}

/** The turn (degrees) that brings a fin at `angle` square to the reader, nearest to `from`. */
export function faceTurn(angle: number, from: number): number {
  const target = -angle;
  return target + 360 * Math.round((from - target) / 360);
}

/** The fin most nearly square to the reader at turn `turn`, of `count` evenly set. */
export function facingFin(turn: number, count: number): number {
  if (count <= 0) return 0;
  const step = 360 / count;
  return Math.round((((-turn % 360) + 360) % 360) / step) % count;
}

/** The fin a key asks for, from `index` of `count`: null for a key it does not take. */
export function finKey(
  key: string,
  index: number,
  count: number
): number | null {
  if (count <= 0) return null;
  const last = count - 1;
  switch (key) {
    case "ArrowRight":
    case "ArrowUp":
    case "PageUp":
      return Math.min(last, index + 1);
    case "ArrowLeft":
    case "ArrowDown":
    case "PageDown":
      return Math.max(0, index - 1);
    case "Home":
      return 0;
    case "End":
      return last;
    default:
      return null;
  }
}

/** An SVG path of a fin standing on its hole, `size` px to a unit, in a box centred on the hole. */
export function finPath(outline: readonly number[], size: number): string {
  let d = "";
  for (let k = 0; k < outline.length; k += 2) {
    const x = (outline[k] ?? 0) * size;
    const y = (outline[k + 1] ?? 0) * size;
    d += `${k === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d ? `${d}Z` : "";
}

/** A fin's box on screen, as `getBoundingClientRect` gives it. */
export type FinBox = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

/**
 * The fin a press at (`x`, `y`) means. A fin turned nearly edge on is a
 * sliver a fingertip can miss by a few px and land on the fin beside or
 * behind it, so every fin narrower than `minWidth` is widened to it, round
 * its middle, and a press in that band takes the nearest such fin. Failing
 * that, the fin the press actually hit (`direct`), then any fin whose box,
 * so widened, holds the press; else none.
 */
export function pickFin(
  boxes: readonly FinBox[],
  x: number,
  y: number,
  minWidth: number,
  direct: number | null
): number | null {
  const slack = 6;
  let narrow: number | null = null;
  let narrowGap = Infinity;
  let any: number | null = null;
  let anyGap = Infinity;
  for (let i = 0; i < boxes.length; i += 1) {
    const box = boxes[i];
    if (!box) continue;
    const width = box.right - box.left;
    const middle = (box.left + box.right) / 2;
    const half = Math.max(width, minWidth) / 2;
    const gap = Math.abs(x - middle);
    if (gap > half || y < box.top - slack || y > box.bottom + slack) continue;
    if (width < minWidth && gap < narrowGap) {
      narrow = i;
      narrowGap = gap;
    }
    if (gap < anyGap) {
      any = i;
      anyGap = gap;
    }
  }
  return narrow ?? direct ?? any;
}
