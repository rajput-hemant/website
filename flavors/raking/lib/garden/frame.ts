/**
 * The view from the veranda: one camera per plate shape, set low and close
 * so the gravel recedes. The poster, the labels and the live scene all
 * project through these numbers, so they agree to the pixel.
 */
export type Vec3 = readonly [number, number, number];

export type Shape = "wide" | "tall";

export type Frame = {
  shape: Shape;
  /** Width over height of the plate. */
  aspect: number;
  /** Vertical field of view, degrees. */
  fov: number;
  eye: Vec3;
  target: Vec3;
  /** Camera basis: right, up and forward, unit length. */
  right: Vec3;
  up: Vec3;
  forward: Vec3;
  /** tan(fov / 2). */
  tanHalf: number;
  /** Where the gravel starts to fade into the page, and where it is gone. */
  fogNear: number;
  fogFar: number;
  /** Least gap between drawn rows, in drawing units; by shape when unset. */
  rowGap?: number;
  /** Seen from high above: the gravel fills the plate to its top edge. */
  overhead?: boolean;
};

/** The plate is wide (2:1) from 768px up and tall (4:5) below. */
export const WIDE_ASPECT = 2;
export const TALL_ASPECT = 4 / 5;
export const WIDE_MIN_PX = 768;

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export function makeFrame(
  shape: Shape,
  aspect: number,
  fov: number,
  eye: Vec3,
  target: Vec3
): Frame {
  const forward = unit(sub(target, eye));
  const right = unit(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const reach = Math.hypot(...sub(target, eye));
  return {
    shape,
    aspect,
    fov,
    eye,
    target,
    right,
    up,
    forward,
    tanHalf: Math.tan((fov * Math.PI) / 360),
    fogNear: reach * 1.2,
    fogFar: reach * 2.9,
  };
}

/** Seated on the boards: eyes a little over a metre above the gravel. */
export const FRAMES: Record<Shape, Frame> = {
  wide: makeFrame("wide", WIDE_ASPECT, 19, [0, 1.32, 6.4], [0, 0, -0.3]),
  tall: makeFrame("tall", TALL_ASPECT, 30, [0, 1.6, 5.0], [0, 0, -0.4]),
};

export const frameFor = (aspect: number): Frame =>
  aspect >= 1 ? FRAMES.wide : FRAMES.tall;

/** A point on screen: 0..1 across and down, and its distance along the view. */
export type ScreenPoint = { x: number; y: number; depth: number };

export function project(frame: Frame, p: Vec3): ScreenPoint {
  const v = sub(p, frame.eye);
  const depth = dot(v, frame.forward);
  const safe = Math.max(depth, 1e-4);
  const nx = dot(v, frame.right) / (safe * frame.tanHalf * frame.aspect);
  const ny = dot(v, frame.up) / (safe * frame.tanHalf);
  return { x: (nx + 1) / 2, y: (1 - ny) / 2, depth };
}

/**
 * Where a point on screen meets the gravel (y = 0), or null above the
 * horizon. Writes into `out` so the scene can call it every frame.
 */
export function groundAt(
  frame: Frame,
  sx: number,
  sy: number,
  out: [number, number] = [0, 0]
): [number, number] | null {
  const nx = (sx * 2 - 1) * frame.tanHalf * frame.aspect;
  const ny = (1 - sy * 2) * frame.tanHalf;
  const { right, up, forward, eye } = frame;
  const dx = forward[0] + right[0] * nx + up[0] * ny;
  const dy = forward[1] + right[1] * nx + up[1] * ny;
  const dz = forward[2] + right[2] * nx + up[2] * ny;
  if (dy >= -1e-4) return null;
  const t = -eye[1] / dy;
  out[0] = eye[0] + dx * t;
  out[1] = eye[2] + dz * t;
  return out;
}
