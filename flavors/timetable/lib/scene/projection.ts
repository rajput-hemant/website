/**
 * The indicator's camera and its projection, as plain maths with no three.js,
 * so the live scene (`world.tsx`) and its SVG poster (`scene-poster.tsx`)
 * frame the sign from one source: the poster's corners land on the live
 * frame's pixels, and the hand-off from drawing to scene doesn't move.
 *
 * Sign units: the housing is centred on its face at the origin, x right, y
 * up, z towards the viewer. It hangs from a rail on two rods; the pivot is
 * the rail, so a swing turns the sign about that line.
 */
import { EXTRAS, HOUSING, MINI_H, type Pose } from "./poses";

/** Vertical field of view, degrees. */
export const FOV = 26;
/** Rod length from the housing's top to the rail it hangs from. */
export const ROD = 0.42;
/** The rail's square section. */
export const RAIL = 0.09;
/** The rail's length: past the slot's edges at any aspect we use. */
export const RAIL_LENGTH = 24;
/** The rail's centre line (and the swing's pivot), in sign units. */
export const PIVOT_Y = HOUSING.H / 2 + ROD + RAIL / 2;
/** Space kept under the housing's bottom edge. */
const FOOT = 0.16;
/** Space kept above the rail. */
const HEAD = 0.1;
/** Slack either side of the housing (and its object), as a fraction. */
const SIDE = 1.035;

export type Vec3 = readonly [number, number, number];

/** What the camera frames on a pose: a box in sign units, centred at `cx, cy`. */
export type Framing = { cx: number; cy: number; w: number; h: number };

/** The frame for a pose: the housing, its route object and the rail above. */
export function framing(pose: Pose): Framing {
  const h = pose.mini ? MINI_H : HOUSING.H;
  const extra = pose.extra ? EXTRAS[pose.extra] : null;
  const right = Math.max(
    HOUSING.W / 2,
    extra ? extra.x + extra.reach + 0.15 : 0
  );
  const left = -HOUSING.W / 2;
  const top = PIVOT_Y + RAIL / 2 + HEAD;
  const bottom = HOUSING.H / 2 - h - FOOT;
  const fit = Math.min(1, Math.max(0.3, pose.fit));
  return {
    cx: (left + right) / 2,
    cy: (top + bottom) / 2,
    w: ((right - left) * SIDE) / fit,
    h: top - bottom,
  };
}

/** Camera distance that keeps a `w` by `h` box in view at a slot aspect. */
export function distanceFor(w: number, h: number, aspect: number) {
  const t = Math.tan((FOV * Math.PI) / 360);
  return Math.max(h / 2 / t, w / 2 / (t * aspect));
}

/** The camera for a frame: at `[cx, cy, distance]`, looking down -z. */
export function cameraAt(frame: Framing, aspect: number): Vec3 {
  return [frame.cx, frame.cy, distanceFor(frame.w, frame.h, aspect)];
}

/**
 * A sign-local point after the sign turns on its pivot: pitch about x, then
 * yaw about y, then roll about z (three.js's default XYZ Euler order, so
 * `pivot.rotation.set(pitch, yaw, roll)` matches).
 */
export function turn(
  p: Vec3,
  pitch: number,
  yaw: number,
  roll = 0
): [number, number, number] {
  const x0 = p[0];
  const y0 = p[1] - PIVOT_Y;
  const z0 = p[2];
  // Rz
  const cz = Math.cos(roll);
  const sz = Math.sin(roll);
  const x1 = x0 * cz - y0 * sz;
  const y1 = x0 * sz + y0 * cz;
  const z1 = z0;
  // Ry
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const x2 = x1 * cy + z1 * sy;
  const y2 = y1;
  const z2 = -x1 * sy + z1 * cy;
  // Rx
  const cx = Math.cos(pitch);
  const sx = Math.sin(pitch);
  const x3 = x2;
  const y3 = y2 * cx - z2 * sx;
  const z3 = y2 * sx + z2 * cx;
  return [x3, y3 + PIVOT_Y, z3];
}

/** A world point to slot coordinates: `[0..1, 0..1]`, y down. */
export function toSlot(
  p: Vec3,
  camera: Vec3,
  aspect: number
): [number, number] {
  const t = Math.tan((FOV * Math.PI) / 360);
  const depth = camera[2] - p[2];
  const x = (p[0] - camera[0]) / depth / (t * aspect);
  const y = (p[1] - camera[1]) / depth / t;
  return [(x + 1) / 2, (1 - y) / 2];
}

/**
 * Projects sign-local points for a pose at rest: what the poster draws, and
 * what the scene shows once its springs have settled.
 */
export function projector(pose: Pose, aspect: number) {
  const camera = cameraAt(framing(pose), aspect);
  const at = (p: Vec3) => toSlot(turn(p, pose.pitch, pose.yaw), camera, aspect);
  /** True when the face with this outward normal turns towards the camera. */
  const facing = (centre: Vec3, normal: Vec3) => {
    const c = turn(centre, pose.pitch, pose.yaw);
    const tip = turn(
      [centre[0] + normal[0], centre[1] + normal[1], centre[2] + normal[2]],
      pose.pitch,
      pose.yaw
    );
    return (
      (tip[0] - c[0]) * (camera[0] - c[0]) +
        (tip[1] - c[1]) * (camera[1] - c[1]) +
        (tip[2] - c[2]) * (camera[2] - c[2]) >
      0
    );
  };
  return { camera, at, facing };
}
