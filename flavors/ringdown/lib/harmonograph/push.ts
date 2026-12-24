/** A click's push, in figure units, and the most a drag may give. */
export const CLICK = 0.38;
export const MOST = 0.7;

type Rect = Pick<
  DOMRect,
  "left" | "top" | "right" | "bottom" | "width" | "height"
>;

const clamp = (v: number) => Math.max(-MOST, Math.min(MOST, v));

/**
 * The push a press on the instrument gives when it is let go at (x, y):
 * a drag pushes the pen's pendulums the way it went (across the card for
 * one, along it for the other), a click without a drag pushes them from
 * the middle towards the pointer (a click dead centre pushes both alike). Let go off the instrument, the press is
 * withdrawn, like a button's. A tap on touch is how a scroll is stopped
 * or a page is read: only a drag pushes there. Shared by the live scene's
 * input (pointer.ts) and the poster (poster-push.tsx).
 */
export function pushFrom(
  r: Rect,
  start: { x: number; y: number },
  x: number,
  y: number,
  pointerType: string
): [number, number] | null {
  if (!r.width || !r.height) return null;
  if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
  const dx = x - start.x;
  const dy = y - start.y;
  const scale = Math.min(r.width, r.height);
  if (Math.hypot(dx, dy) > 6) {
    return [clamp((dx / scale) * 1.6), clamp((-dy / scale) * 1.6)];
  }
  if (pointerType === "touch") return null;
  const u = (x - r.left) / r.width - 0.5;
  const v = (y - r.top) / r.height - 0.5;
  const len = Math.hypot(u, v);
  // Dead centre has no direction: push both pendulums alike, so a click
  // there still swings the pen.
  if (len < 1e-3) return [CLICK * Math.SQRT1_2, CLICK * Math.SQRT1_2];
  return [(u / len) * CLICK, (-v / len) * CLICK];
}
