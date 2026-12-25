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

/** A horizontal band of the viewport the plate must not cover: the line being read. */
export type Band = { top: number; bottom: number };

/**
 * The offset from the docked plate's box that puts the plate beside the
 * pointer, always inside the viewport. With a `clear` band (the hovered
 * line) it is held above that line, or below it when there is no room
 * above, centred on the pointer across, so it never covers the name being
 * pointed at. Without a band, or when neither side fits, it sits to the
 * pointer's right with a gap, or to its left near the right edge. A
 * `ceiling` (px from the viewport's top: the top of the sheet's lines)
 * keeps the plate off the page's head and the case above the lines: held
 * above a line only when it fits under the ceiling, else below it; only in
 * a window too short for either does it rise above the line past the
 * ceiling, since the name pointed at matters more. Beside the pointer its
 * top stays at the ceiling at the least.
 * Writes into `out` and returns it.
 */
export function plateTarget(
  px: number,
  py: number,
  dock: Box,
  viewport: { width: number; height: number },
  gap: number,
  out: { x: number; y: number },
  clear: Band | null = null,
  ceiling = 0
) {
  const half = dock.width / 2;
  const halfH = dock.height / 2;
  const minX = half + EDGE;
  const maxX = Math.max(minX, viewport.width - half - EDGE);
  const minY = Math.max(EDGE, ceiling) + halfH;
  const maxY = Math.max(minY, viewport.height - halfH - EDGE);

  if (clear) {
    const above = clear.top - gap - halfH;
    const below = clear.bottom + gap + halfH;
    // Above the line under the ceiling, else below it; in a window too
    // short for either, above it as far as the window's edge, since the
    // name pointed at matters more than the page's head.
    const cy =
      above >= minY
        ? above
        : below <= maxY
          ? below
          : above >= EDGE + halfH
            ? above
            : null;
    if (cy !== null) {
      out.x = clamp(px, minX, maxX) - (dock.left + half);
      out.y = cy - (dock.top + halfH);
      return out;
    }
  }

  let cx = px + gap + half;
  if (cx + half > viewport.width - EDGE) cx = px - gap - half;
  cx = clamp(cx, minX, maxX);
  const cy = clamp(py, minY, maxY);
  out.x = cx - (dock.left + half);
  out.y = cy - (dock.top + halfH);
  return out;
}

/**
 * The offset down from the dock that sets the plate level with a line,
 * inside the viewport: where keyboard focus brings it, in its own column
 * (no offset across), so it covers no name, the focused one or the next.
 */
export function besideLine(
  line: { top: number; height: number },
  dock: { top: number; height: number },
  viewportHeight: number
): number {
  const top = line.top + line.height / 2 - dock.height / 2;
  const hi = Math.max(EDGE, viewportHeight - dock.height - EDGE);
  return clamp(top, EDGE, hi) - dock.top;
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
