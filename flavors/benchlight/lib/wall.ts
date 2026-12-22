import type { Sign } from "./neon/sign";
import { drawingOf } from "./neon/svg";

/** The margin a sign is drawn with on the wall, in x-heights. */
export const WALL_MARGIN = 0.55;

export type Hang = {
  /** The drawing's width over its height. */
  aspect: number;
  /** Columns of the wall's twelve the sign takes from `lg`, and of six from `sm`. */
  span: 3 | 4 | 5 | 6;
  small: 3 | 6;
  /** Its strike's delay when the master switch lights the wall, ms. */
  delay: number;
};

/**
 * Where and how a sign hangs on the wall, from its drawing alone: a long
 * one-line sign takes half the wall, a two-line or short one less (the
 * drops and tilts of a salon hang are the stylesheet's, by position).
 * Pure and deterministic, so the server's layout is the first paint.
 */
export function hangOf(sign: Sign, index: number): Hang {
  const [, , w = 1, h = 1] = drawingOf(sign, WALL_MARGIN)
    .viewBox.split(" ")
    .map(Number);
  const aspect = h > 0 ? w / h : 1;
  const span = aspect >= 6 ? 6 : aspect >= 4 ? 5 : aspect >= 2.6 ? 4 : 3;
  return {
    aspect: Math.round(aspect * 1000) / 1000,
    span,
    small: span >= 5 ? 6 : 3,
    delay: Math.round(((index * 7) % 11) * 70 + index * 25),
  };
}
