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
  | "notfound";

/** Radians: `yaw` about the vertical, `pitch` about the horizontal, `roll` about the axis. */
export type Pose = { yaw: number; pitch: number; roll: number };

/*
 * Each page's pose at rest. Gentle on purpose: the glass is a reading
 * glass, nearly face on, turned just far enough to show its edge, so the
 * word under it stays a word. Only the 404 turns it edge on.
 */
const POSES: Record<SceneRoute, Pose> = {
  index: { yaw: -0.3, pitch: 0.16, roll: 0.05 },
  projects: { yaw: 0.28, pitch: -0.12, roll: -0.08 },
  project: { yaw: 0.26, pitch: -0.14, roll: 0.1 },
  work: { yaw: 0.34, pitch: 0.1, roll: 0 },
  lab: { yaw: -0.36, pitch: -0.16, roll: 0.14 },
  about: { yaw: 0.18, pitch: 0.22, roll: -0.1 },
  now: { yaw: -0.28, pitch: 0.06, roll: 0.08 },
  /* Out of focus: turned nearly edge on. */
  notfound: { yaw: 0.72, pitch: 0.12, roll: 0.3 },
};

const isRoute = (value: string): value is SceneRoute =>
  Object.prototype.hasOwnProperty.call(POSES, value);

export function poseFor(route: string): Pose {
  return isRoute(route) ? POSES[route] : POSES.index;
}

/** The glass's share of the bench's shorter side; the drawn lens uses the same. */
export const GLASS_SHARE = 0.64;
/** The scene camera's vertical field of view, degrees. */
export const GLASS_FOV = 26;

/** How far a full scroll of the page turns the glass, radians. */
export const SCROLL_YAW = 1.2;
export const SCROLL_PITCH = 0.3;
/** How far the glass leans toward the pointer at the edge of the viewport, radians. */
export const LEAN_YAW = 0.22;
export const LEAN_PITCH = 0.16;
/** How far a form's twist turns the glass at rest, radians per unit of twist. */
const TWIST_YAW = 0.35;
const TWIST_ROLL = 0.4;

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
  out.pitch = base.pitch + p * SCROLL_PITCH - y * LEAN_PITCH;
  out.roll = base.roll + p * 0.3;
  return out;
}

/**
 * The page's pose turned by a form's twist: where the glass rests at the
 * top of the page with the pointer away. The drawn poster is drawn at this
 * pose, so the handover to the live glass does not jump.
 */
export function restPose(route: string, twist: number): Pose {
  const base = poseFor(route);
  return {
    yaw: base.yaw + twist * TWIST_YAW,
    pitch: base.pitch,
    roll: base.roll + twist * TWIST_ROLL,
  };
}

/**
 * The camera's distance in glass radii: the glass spans `share` of the
 * bench's shorter side under a `fov` degree lens.
 */
export const cameraDistance = (share: number, fov: number) =>
  1 / share / Math.tan(((fov / 2) * Math.PI) / 180);

/**
 * A point of the glass (in glass radii, +y up, +z toward the eye) turned
 * by `pose` the way three.js turns an object (Euler XYZ) and seen from
 * `distance` on the axis: its place on the screen, in glass radii.
 * Writes into `out`.
 */
export function project(
  x: number,
  y: number,
  z: number,
  pose: Pose,
  distance: number,
  out: [number, number]
): [number, number] {
  const cz = Math.cos(pose.roll);
  const sz = Math.sin(pose.roll);
  const x1 = x * cz - y * sz;
  const y1 = x * sz + y * cz;
  const cy = Math.cos(pose.yaw);
  const sy = Math.sin(pose.yaw);
  const x2 = x1 * cy + z * sy;
  const z2 = -x1 * sy + z * cy;
  const cx = Math.cos(pose.pitch);
  const sx = Math.sin(pose.pitch);
  const y3 = y1 * cx - z2 * sx;
  const z3 = y1 * sx + z2 * cx;
  const k = distance / Math.max(1e-3, distance - z3);
  out[0] = x2 * k;
  out[1] = y3 * k;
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
