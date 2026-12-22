import { DEG } from "@/lib/scene/math";

import { SITE, sph, type V3 } from "./poses";

/**
 * The missions on the globe: every project as a satellite in low orbit,
 * under the career's phase orbits, on a shell by launch year (later
 * launches sit higher) and spread round the launch site. Each one rises
 * from Mathura along a launch arc when it is launched. Pure, so the poster,
 * the scene and the tests place them alike.
 */

/** A mission state as the scene item carries it (`data-scene-line`). */
export const STATE_LINE = {
  nominal: 1,
  operational: 2,
  inflight: 3,
  deorbited: 4,
} satisfies Record<string, number>;

export const isInflight = (line: number | null) => line === STATE_LINE.inflight;
export const isDeorbited = (line: number | null) =>
  line === STATE_LINE.deorbited;

const LATS = [18, -12, 32, -24, 6, 44, -36, 24, -4, 38, -20, 12];

/** The shell a launch year sits on, in globe radii. */
export const shell = (year: number, first: number) =>
  1.07 + Math.min(4, Math.max(0, year - first)) * 0.028;

/** Where mission `i` of `n` sits, before the rig turns it. */
export function satSlot(i: number, n: number, year: number, first: number): V3 {
  const spread = Math.min(1, n / 8) * 220 * DEG;
  const lon = SITE.lon * DEG + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0);
  const lat = (LATS[i % LATS.length] ?? 0) * DEG;
  return sph(lat, lon, shell(year, first));
}

const SITE_DIR = sph(SITE.lat * DEG, SITE.lon * DEG);

/**
 * A point on the launch arc to `slot`, `e` of the way (0 on the pad, 1 in
 * orbit): the direction swings from the site to the slot while the height
 * climbs, with a lift in the middle so the arc clears the globe. Writes
 * into `out` and returns it, so the scene allocates nothing a frame.
 */
export function launchPoint(slot: V3, e: number, out: V3): V3 {
  const r = Math.hypot(slot[0], slot[1], slot[2]);
  let x = SITE_DIR[0] * (1 - e) + (slot[0] / r) * e;
  let y = SITE_DIR[1] * (1 - e) + (slot[1] / r) * e;
  let z = SITE_DIR[2] * (1 - e) + (slot[2] / r) * e;
  const len = Math.hypot(x, y, z) || 1;
  const h = 1 + (r - 1) * e + 0.32 * Math.sin(Math.PI * e);
  x = (x / len) * h;
  y = (y / len) * h;
  z = (z / len) * h;
  out[0] = x;
  out[1] = y;
  out[2] = z;
  return out;
}

/** The launch year mission time `t` (months from T-0) falls in. */
export const yearOf = (t0: number, t: number) =>
  Math.floor((t0 + Math.floor(t)) / 12);

/** The scene item a mission carries on the page: `data-scene-*` attributes. */
export function missionItem(
  slug: string,
  year: number,
  line: number,
  code: string
) {
  return {
    "data-scene-item": `mission:${slug}`,
    "data-scene-href": `/projects/${slug}`,
    "data-scene-weight": year,
    "data-scene-line": line,
    "data-scene-label": code,
  };
}
