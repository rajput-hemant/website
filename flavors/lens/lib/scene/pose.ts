/**
 * Where the glass sits on each page, and how scroll and the pointer move it.
 * No three.js, so the motion model is testable on its own.
 */

export type SceneRoute =
  | "index"
  | "projects"
  | "project"
  | "work"
  | "lab"
  | "about"
  | "now"
  | "ask"
  | "notfound";

/** Radians: `yaw` about the vertical, `pitch` about the horizontal, `roll` about the axis. */
export type Pose = { yaw: number; pitch: number; roll: number };

const POSES: Record<SceneRoute, Pose> = {
  index: { yaw: -0.38, pitch: 0.22, roll: 0.08 },
  projects: { yaw: 0.42, pitch: -0.18, roll: -0.12 },
  project: { yaw: -0.28, pitch: 0.3, roll: 0.2 },
  work: { yaw: 0.62, pitch: 0.12, roll: 0 },
  lab: { yaw: -0.7, pitch: -0.28, roll: 0.3 },
  about: { yaw: 0.18, pitch: 0.4, roll: -0.2 },
  now: { yaw: -0.5, pitch: 0.06, roll: 0.12 },
  ask: { yaw: 0.3, pitch: -0.36, roll: 0.06 },
  /* Out of focus: turned nearly edge on. */
  notfound: { yaw: 1.18, pitch: 0.12, roll: 0.5 },
};

const isRoute = (value: string): value is SceneRoute =>
  Object.prototype.hasOwnProperty.call(POSES, value);

export function poseFor(route: string): Pose {
  return isRoute(route) ? POSES[route] : POSES.index;
}

/** How far a full scroll of the page turns the glass, radians. */
export const SCROLL_YAW = 1.9;
export const SCROLL_PITCH = 0.45;
/** How far the glass leans toward the pointer at the edge of the viewport, radians. */
export const LEAN_YAW = 0.3;
export const LEAN_PITCH = 0.22;

/**
 * The pose to aim for: the page's own, turned by scroll progress (0..1)
 * and leaned toward the pointer (-1..1 each way, +y up). Writes into `out`.
 */
export function aim(
  base: Pose,
  progress: number,
  pointerX: number,
  pointerY: number,
  out: Pose
): Pose {
  const p = Math.min(1, Math.max(0, progress));
  const x = Math.min(1, Math.max(-1, pointerX));
  const y = Math.min(1, Math.max(-1, pointerY));
  out.yaw = base.yaw + p * SCROLL_YAW + x * LEAN_YAW;
  out.pitch = base.pitch + (p - 0.5) * SCROLL_PITCH - y * LEAN_PITCH;
  out.roll = base.roll + p * 0.3;
  return out;
}

/**
 * Exponential approach of `value` toward `target` at `rate` per 60th of a
 * second; frame-rate independent. Returns the next value.
 */
export function approach(
  value: number,
  target: number,
  rate: number,
  dt: number
): number {
  const d = target - value;
  if (Math.abs(d) < 1e-4) return target;
  return value + d * (1 - Math.pow(1 - rate, dt * 60));
}

/**
 * The re-form's breath: how much the refraction swells at morph `t` (0..1),
 * 0 at both ends and 1 in the middle, so a new plate arrives through a
 * short focus pull.
 */
export const breath = (t: number) =>
  Math.sin(Math.min(1, Math.max(0, t)) * Math.PI);
