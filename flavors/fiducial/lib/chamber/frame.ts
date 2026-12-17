/**
 * The camera of the chamber: one per plate shape, looking straight down the
 * magnetic field through the front glass. At rest it is centred; the scene
 * slides it a little with the pointer, and an off-axis frustum keeps the
 * middle of the liquid (z = 0, where every event happens) pinned to the
 * plate. The poster, the labels and the live scene all project through
 * these numbers, so the vertices agree to the pixel.
 */
export type Shape = "wide" | "tall";

/** A rounded window in the chamber body, in z = 0 units as seen at rest. */
export type Window = {
  /** Centre and half extents. */
  cx: number;
  cy: number;
  hx: number;
  hy: number;
  /** Corner radius. */
  r: number;
};

export type Frame = {
  shape: Shape;
  /** Width over height of the plate. */
  aspect: number;
  /** Half the plate's extent at z = 0, in chamber units. */
  halfW: number;
  halfH: number;
  /** Camera distance from the z = 0 plane. */
  distance: number;
  /** Vertical field of view at rest, degrees. */
  fov: number;
  /** Drawing units across and down: the poster's viewBox. */
  width: number;
  height: number;
  /**
   * One em of the plate's labels in drawing units, at the narrowest plate
   * of this shape (labels are sized in container units, so it holds).
   */
  em: number;
  window: Window;
  /** Depth of the front and back glass. */
  front: number;
  back: number;
  /** Where vertices may sit, in chamber units. */
  safe: { x0: number; x1: number; y0: number; y1: number };
};

/** The plate is wide (2:1) from 768px up and tall (4:5) below. */
export const WIDE_ASPECT = 2;
export const TALL_ASPECT = 4 / 5;

const DISTANCE = 7;

function makeFrame(
  shape: Shape,
  halfW: number,
  width: number,
  em: number,
  margin: number,
  strip: number,
  radius: number,
  safe: Frame["safe"]
): Frame {
  const halfH = 1;
  return {
    shape,
    aspect: halfW / halfH,
    halfW,
    halfH,
    distance: DISTANCE,
    fov: (Math.atan(halfH / DISTANCE) * 360) / Math.PI,
    width,
    height: (width * halfH) / halfW,
    em,
    window: {
      cx: 0,
      cy: strip / 2,
      hx: halfW - margin,
      hy: halfH - margin / 2 - strip / 2 - margin / 2,
      r: radius,
    },
    front: 0.62,
    back: -0.62,
    safe,
  };
}

export const FRAMES: Record<Shape, Frame> = {
  wide: makeFrame("wide", 2, 1000, 12.5, 0.075, 0.16, 0.42, {
    x0: -1.5,
    x1: 1.08,
    y0: -0.5,
    y1: 0.68,
  }),
  tall: makeFrame("tall", 0.8, 400, 10.4, 0.06, 0.16, 0.3, {
    x0: -0.42,
    x1: 0.32,
    y0: -0.6,
    y1: 0.76,
  }),
};

export const frameFor = (aspect: number): Frame =>
  aspect >= 1 ? FRAMES.wide : FRAMES.tall;

/**
 * A chamber point on the plate, in drawing units, seen from a camera slid
 * to (cx, cy). Writes into `out` so the scene can call it every frame.
 */
export function project(
  frame: Frame,
  x: number,
  y: number,
  z: number,
  out: [number, number] = [0, 0],
  cx = 0,
  cy = 0
): [number, number] {
  const k = frame.distance / Math.max(frame.distance - z, 1e-3);
  const px = cx + (x - cx) * k;
  const py = cy + (y - cy) * k;
  out[0] = ((px / frame.halfW + 1) / 2) * frame.width;
  out[1] = ((1 - py / frame.halfH) / 2) * frame.height;
  return out;
}

/** A plate position (0..1 across and down) on the z = 0 plane. */
export function plateToChamber(
  frame: Frame,
  u: number,
  v: number,
  out: [number, number] = [0, 0]
): [number, number] {
  out[0] = (u * 2 - 1) * frame.halfW;
  out[1] = (1 - v * 2) * frame.halfH;
  return out;
}

/** Signed distance to the window's edge, negative inside. */
export function windowDistance(w: Window, x: number, y: number): number {
  const qx = Math.abs(x - w.cx) - (w.hx - w.r);
  const qy = Math.abs(y - w.cy) - (w.hy - w.r);
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - w.r;
}
