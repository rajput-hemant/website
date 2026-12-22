/**
 * The travelling plate's speed, written by the index's follower layer and
 * read by the 3D sheet each frame, so the paper bends against its own
 * travel. One shared object, never replaced, so neither side allocates.
 */
export const drift: {
  /** px per second, screen axes. */
  vx: number;
  vy: number;
  /** Set by the live scene: asks the shared clock for a frame. */
  wake: (() => void) | null;
} = { vx: 0, vy: 0, wake: null };

/** The bend speed maps to, clamped: about a quarter turn of lean at a fast flick. */
export function driftLean(v: number): number {
  const lean = v / 4000;
  return Math.max(-0.35, Math.min(0.35, lean));
}
