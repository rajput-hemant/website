/** Pixels of drag (or sideways wheel) that flip one sleeve. */
export const FLIP_PX = 56;

/** An index kept inside a crate of `count` sleeves (0 when it is empty). */
export function clampIndex(index: number, count: number): number {
  if (count <= 0 || !Number.isFinite(index)) return 0;
  return Math.min(count - 1, Math.max(0, Math.trunc(index)));
}

/**
 * Sleeves flipped by a drag of `delta` px: towards the reader (down, or a
 * swipe to the left) is forward. Whole sleeves only, rounded towards zero,
 * so a small wobble flips nothing.
 */
export function flipsFor(delta: number, px = FLIP_PX): number {
  if (!Number.isFinite(delta) || px <= 0) return 0;
  return Math.trunc(delta / px);
}

/** Where a key moves the front of the crate, or null for a key it ignores. */
export function keyTarget(
  key: string,
  current: number,
  count: number
): number | null {
  switch (key) {
    case "ArrowDown":
    case "ArrowRight":
      return clampIndex(current + 1, count);
    case "ArrowUp":
    case "ArrowLeft":
      return clampIndex(current - 1, count);
    case "Home":
      return 0;
    case "End":
      return clampIndex(count - 1, count);
    default:
      return null;
  }
}
