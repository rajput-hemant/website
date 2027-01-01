/* Kept apart from drawing.ts: the plate is drawn on the client, its model is not. */
import type { StoneShape } from "./drawing";

/**
 * The box the stones' outlines fill, whole units, a unit to spare: where a
 * filter laid over every stone needs to paint, rather than the whole plate.
 */
export function stonesBox(stones: readonly StoneShape[]) {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const { outline } of stones) {
    const n = outline.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    n.forEach((value, i) => (i % 2 ? ys : xs).push(value));
  }
  if (xs.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  const x = Math.floor(Math.min(...xs)) - 1;
  const y = Math.floor(Math.min(...ys)) - 1;
  return {
    x,
    y,
    width: Math.ceil(Math.max(...xs)) + 1 - x,
    height: Math.ceil(Math.max(...ys)) + 1 - y,
  };
}
