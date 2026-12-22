/**
 * The projects index's travelling plate (components/index/plate-follower.tsx),
 * as plain numbers: where the plate should sit beside the pointer, and a
 * damped step toward it that reports its own speed, so the 3D sheet can bend
 * with it and the loop can stop when it lands. No DOM here.
 */

export type Box = { left: number; top: number; width: number; height: number };

export type Follow = {
  /** Offset from the dock, px. */
  x: number;
  y: number;
  /** Where it is headed, px from the dock. */
  tx: number;
  ty: number;
  /** Speed, px per second, from the last step. */
  vx: number;
  vy: number;
};

export const createFollow = (): Follow => ({
  x: 0,
  y: 0,
  tx: 0,
  ty: 0,
  vx: 0,
  vy: 0,
});

/** The margin kept between the plate and the viewport's edges, px. */
const EDGE = 12;

/**
 * The offset from the docked plate's box that puts the plate beside the
 * pointer: to its right with a gap, or to its left when the right would
 * leave the viewport, and always inside the viewport vertically. Writes
 * into `out` and returns it.
 */
export function plateTarget(
  px: number,
  py: number,
  dock: Box,
  viewport: { width: number; height: number },
  gap: number,
  out: { x: number; y: number }
) {
  const half = dock.width / 2;
  let cx = px + gap + half;
  if (cx + half > viewport.width - EDGE) cx = px - gap - half;
  cx = clamp(
    cx,
    half + EDGE,
    Math.max(half + EDGE, viewport.width - half - EDGE)
  );
  const halfH = dock.height / 2;
  const cy = clamp(
    py,
    halfH + EDGE,
    Math.max(halfH + EDGE, viewport.height - halfH - EDGE)
  );
  out.x = cx - (dock.left + half);
  out.y = cy - (dock.top + halfH);
  return out;
}

/**
 * One damped step toward the target, frame-rate independent. Returns true
 * while it is still travelling; it lands exactly once it is within a
 * quarter pixel, and its speed is then zero.
 */
export function stepFollow(f: Follow, dt: number, rate = 0.16): boolean {
  const dx = f.tx - f.x;
  const dy = f.ty - f.y;
  if (Math.abs(dx) < 0.25 && Math.abs(dy) < 0.25) {
    f.x = f.tx;
    f.y = f.ty;
    f.vx = 0;
    f.vy = 0;
    return false;
  }
  const k = 1 - Math.pow(1 - rate, Math.max(0, dt) * 60);
  const sx = dx * k;
  const sy = dy * k;
  f.x += sx;
  f.y += sy;
  const step = Math.max(dt, 1 / 240);
  f.vx = sx / step;
  f.vy = sy / step;
  return true;
}

/** Puts the plate on its target at once (motion off): no travel, no speed. */
export function landFollow(f: Follow) {
  f.x = f.tx;
  f.y = f.ty;
  f.vx = 0;
  f.vy = 0;
}

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}
