import { DEG } from "@/lib/scene/math";

import {
  craftAngle,
  litAt,
  occluded,
  orbitPoint,
  rigAngles,
  SITE,
  sph,
  view,
  type Board,
  type Pose,
  type V3,
} from "./poses";
import { satSlot, yearOf } from "./satellites";

/**
 * The globe as a hidden-line drawing, in globe radii with y up: the same
 * projection the scene renders, so the SVG poster and the canvas agree line
 * for line. Pure, for the poster and the tests.
 */

const N = 64;
const ORBIT = 96;
const r3 = (n: number) => Math.round(n * 1000) / 1000;
/** A viewed point on the page: SVG y runs down. */
const flat = (p: V3): [number, number] => [r3(p[0]), r3(-p[1])];

/** Joins visible points into one path, lifting the pen where a point hides. */
function trace(points: V3[], hidden: (p: V3) => boolean) {
  let d = "";
  let pen = false;
  for (const p of points) {
    if (hidden(p)) {
      pen = false;
      continue;
    }
    d += `${pen ? "L" : "M"}${r3(p[0])} ${r3(-p[1])}`;
    pen = true;
  }
  return d;
}

export type GlobeDrawing = {
  /** The 15 degree graticule, front face only. */
  graticule: string;
  orbits: { d: string; lit: boolean; craft: [number, number] | null }[];
  /** The launch site, or null when it is round the back. */
  site: [number, number] | null;
  /** The missions in orbit on this pose, where the globe doesn't hide them. */
  sats: { at: [number, number]; line: number }[];
};

/** A mission as the poster draws it: its launch year and state line. */
export type PosterMission = { year: number; line: number };

export function drawGlobe(
  board: Board,
  pose: Pose,
  t = board.now,
  missions: readonly PosterMission[] = []
): GlobeDrawing {
  const { yaw, pitch } = rigAngles(pose);
  const seen = (p: V3) => view(p, yaw, pitch);
  const back = (p: V3) => p[2] < 0;

  let graticule = "";
  for (let lat = -75; lat <= 75; lat += 15) {
    const ring: V3[] = [];
    for (let i = 0; i <= N; i++)
      ring.push(seen(sph(lat * DEG, (i / N) * 2 * Math.PI)));
    graticule += trace(ring, back);
  }
  for (let lon = 0; lon < 360; lon += 15) {
    const meridian: V3[] = [];
    for (let i = 0; i <= N / 2; i++) {
      meridian.push(seen(sph((i / (N / 2) - 0.5) * Math.PI, lon * DEG)));
    }
    graticule += trace(meridian, back);
  }

  const orbits = board.orbits.map((orbit, i) => {
    const ring: V3[] = [];
    for (let k = 0; k <= ORBIT; k++) {
      ring.push(seen(orbitPoint(orbit, i, (k / ORBIT) * 2 * Math.PI)));
    }
    const lit = litAt(pose, orbit, t);
    const c = lit ? seen(orbitPoint(orbit, i, craftAngle(orbit, t))) : null;
    return {
      d: trace(ring, occluded),
      lit,
      craft: c && !occluded(c) ? flat(c) : null,
    };
  });

  const s = seen(sph(SITE.lat * DEG, SITE.lon * DEG));
  const now = yearOf(board.t0, t);
  const first = Math.min(...missions.map((m) => m.year));
  const sats: GlobeDrawing["sats"] = [];
  if (pose.sats) {
    missions.forEach((m, i) => {
      if (m.year > now) return;
      const p = seen(satSlot(i, missions.length, m.year, first));
      if (!occluded(p)) sats.push({ at: flat(p), line: m.line });
    });
  }
  return {
    graticule,
    orbits,
    site: s[2] > 0 ? flat(s) : null,
    sats,
  };
}
