import { nowAt, type Flight } from "@/flavors/mission/lib/flight";

import { DEG } from "@/lib/scene/math";
import { isRouteIn } from "@/lib/scene/routes";

/**
 * Fig. 1, the globe: its route states and the orbits it carries. No three.js
 * here, so the poster, the loader and the scene read the same numbers.
 */
export type SceneRoute =
  | "home"
  | "projects"
  | "work"
  | "lab"
  | "about"
  | "now"
  | "ask"
  | "resume"
  | "notfound";

export type Pose = {
  /** Turn away from the launch site, radians (0 faces Mathura). */
  yaw: number;
  /** Tilt toward the viewer, radians. */
  pitch: number;
  /** Which orbits burn red: those active today, all of them, or none. */
  lit: "now" | "all" | "none";
  /** The missions fly as satellites (the pages that list them). */
  sats?: boolean;
};

export const poses: Record<SceneRoute, Pose> = {
  home: { yaw: 0, pitch: 0.3, lit: "now", sats: true },
  projects: { yaw: -0.25, pitch: 0.34, lit: "now", sats: true },
  work: { yaw: 0.4, pitch: 0.42, lit: "now" },
  lab: { yaw: -1.1, pitch: -0.2, lit: "none" },
  about: { yaw: 0, pitch: 0.12, lit: "now" },
  now: { yaw: 0.2, pitch: 0.3, lit: "now" },
  ask: { yaw: 0.9, pitch: 0.36, lit: "now" },
  resume: { yaw: 0, pitch: 0.3, lit: "all" },
  notfound: { yaw: 2.6, pitch: -0.6, lit: "none" },
};

/** The shared store holds any edition's route; this narrows it to ours. */
export const asSceneRoute = (route: string): SceneRoute =>
  isRouteIn(poses, route) ? route : "home";

/** The launch site, Mathura, in degrees. */
export const SITE: { readonly lat: number; readonly lon: number } = {
  lat: 27.49,
  lon: 77.67,
};

/** One orbit: the phase's span in months from T-0, its inclination and node in degrees. */
export type Orbit = { a: number; b: number | null; inc: number; node: number };

/**
 * What the globe carries, through the slot's `data-scene-board`: T-0 as a
 * month index, today in months from it, and one orbit per phase.
 */
export type Board = { t0: number; now: number; orbits: Orbit[] };

export const boardFor = (flight: Flight): Board => ({
  t0: flight.t0,
  now: flight.now,
  orbits: flight.phases.map(({ a, b, inc, node }) => ({ a, b, inc, node })),
});

/**
 * The board on another day: today moves, and so does the inclination of the
 * orbit still in flight (whole months served x 4), as in `advance`.
 */
export function advanceBoard(board: Board, today: Date): Board {
  const now = nowAt(board.t0, today);
  if (now === board.now) return board;
  return {
    ...board,
    now,
    orbits: board.orbits.map((o) =>
      o.b === null ? { ...o, inc: Math.round(Math.max(0, now - o.a)) * 4 } : o
    ),
  };
}

/** `t0@now|a,b,inc,node;…`, with an empty `b` for the phase still in flight. */
export function encodeBoard(board: Board): string {
  const orbits = board.orbits
    .map((o) => `${o.a},${o.b ?? ""},${o.inc},${o.node}`)
    .join(";");
  return `${board.t0}@${board.now.toFixed(2)}|${orbits}`;
}

export function decodeBoard(value: string | null): Board | null {
  if (!value) return null;
  const [head = "", body = ""] = value.split("|");
  const [start, at] = head.split("@");
  const t0 = Number(start);
  const now = Number(at);
  if (!start || !at || !Number.isFinite(t0) || !Number.isFinite(now))
    return null;
  const orbits: Orbit[] = [];
  for (const part of body.split(";")) {
    if (!part) continue;
    const [a, b, inc, node] = part.split(",");
    const orbit = {
      a: Number(a),
      b: b ? Number(b) : null,
      inc: Number(inc),
      node: Number(node),
    };
    if (![orbit.a, orbit.inc, orbit.node].every(Number.isFinite)) return null;
    orbits.push(orbit);
  }
  return { t0, now, orbits };
}

/** Whether an orbit is lit at `t` in this pose. */
export function litAt(pose: Pose, orbit: Orbit, t: number) {
  if (pose.lit === "none") return false;
  if (pose.lit === "all") return true;
  return t >= orbit.a && t < (orbit.b ?? Infinity);
}

/** Radius of the n-th orbit, in globe radii. */
export const orbitRadius = (i: number) => 1.2 + i * 0.1;

/** Half the view, in globe radii, for up to seven orbits. */
export const VIEW = 1.92;

/** Half the view for a board: never tighter than {@link VIEW}, and wide enough for its widest orbit. */
export const viewFor = (board: Board) =>
  Math.max(VIEW, orbitRadius(board.orbits.length - 1) + 0.12);

export type V3 = [number, number, number];

/** A point on the sphere: y up, z toward the viewer at lon 0. */
export const sph = (lat: number, lon: number, r = 1): V3 => [
  r * Math.cos(lat) * Math.sin(lon),
  r * Math.sin(lat),
  r * Math.cos(lat) * Math.cos(lon),
];

const rotX = ([x, y, z]: V3, a: number): V3 => [
  x,
  y * Math.cos(a) - z * Math.sin(a),
  y * Math.sin(a) + z * Math.cos(a),
];

const rotY = ([x, y, z]: V3, a: number): V3 => [
  x * Math.cos(a) + z * Math.sin(a),
  y,
  -x * Math.sin(a) + z * Math.cos(a),
];

/** The rig's turn for a pose: yaw brings the launch site round to face the viewer. */
export const rigAngles = (pose: Pose) => ({
  yaw: -SITE.lon * DEG + pose.yaw,
  pitch: pose.pitch,
});

/** A world point seen through the rig (three's Euler XYZ: Rx · Ry · p). */
export const view = (p: V3, yaw: number, pitch: number) =>
  rotX(rotY(p, yaw), pitch);

/** A point on orbit i at angle u, before the rig turns it. */
export const orbitPoint = (orbit: Orbit, i: number, u: number): V3 =>
  rotY(
    rotX(
      [Math.cos(u) * orbitRadius(i), 0, Math.sin(u) * orbitRadius(i)],
      orbit.inc * DEG
    ),
    orbit.node * DEG
  );

/** Hidden by the globe: behind it and inside its disc. */
export const occluded = ([x, y, z]: V3) => z < 0 && x * x + y * y < 1;

/** Where the craft on a lit orbit sits at `t`: one lap a year. */
export const craftAngle = (orbit: Orbit, t: number) =>
  (-(t - orbit.a) / 12) * 2 * Math.PI;
