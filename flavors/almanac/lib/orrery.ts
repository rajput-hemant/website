import { hash } from "./sky";

/**
 * The observer's orrery (docs/flavors/almanac.md): one planet per case of
 * instruments (a skill group), one moon per instrument, on circular orbits
 * seen at a tilt. Periods follow Kepler's third law from the orbit's
 * radius, so the inner cases run fastest; the phases are seeded from the
 * group, so the same skills always make the same orrery. Pure; no DOM.
 */

export type OrreryGroup = {
  id: string;
  title: string;
  items: readonly string[];
};

export type Planet = {
  index: number;
  id: string;
  title: string;
  /** Orbit radius, in drawing units. */
  radius: number;
  /** Turns of this planet per turn of the innermost one. */
  rate: number;
  /** Starting angle, degrees. */
  phase: number;
  /** Disc radius, from how many instruments it holds. */
  size: number;
  moons: number;
};

/** The drawing's half width; orbits fit inside it. */
export const ORRERY_R = 460;
/** The view's tilt: the orbital plane seen this many degrees from edge on. */
export const TILT = 32;
/** The innermost orbit, and the step between orbits. */
const INNER = 120;

export function orrery(groups: readonly OrreryGroup[]): Planet[] {
  const n = groups.length;
  const step = n > 1 ? (ORRERY_R - 40 - INNER) / (n - 1) : 0;
  return groups.map((g, i) => {
    const radius = INNER + i * step;
    return {
      index: i,
      id: g.id,
      title: g.title,
      radius,
      rate: Math.pow(INNER / radius, 1.5),
      // Spread by the golden angle, nudged by the group, so no two start together.
      phase: (i * 137.5 + (hash(`orrery\u0000${g.id}`) % 200) / 10 + 200) % 360,
      size: 9 + Math.min(14, Math.sqrt(g.items.length) * 4),
      moons: g.items.length,
    };
  });
}

/** A planet's angle in degrees at orrery time `t` (turns of the innermost planet). */
export const planetAngle = (p: Planet, t: number) =>
  (((p.phase + t * 360 * p.rate) % 360) + 360) % 360;

/**
 * Where a planet stands in the drawing at time `t`, about the sun: x across,
 * y down the page (the far side of the orbit is up), and depth from -1
 * (far) to 1 (near), for drawing order and size.
 */
export function planetAt(p: Planet, t: number) {
  const a = (planetAngle(p, t) * Math.PI) / 180;
  const s = Math.sin((TILT * Math.PI) / 180);
  return {
    x: p.radius * Math.cos(a),
    y: p.radius * Math.sin(a) * s,
    depth: Math.sin(a),
  };
}

/**
 * The case nearest the reader at orrery time `t`: the planet furthest round
 * to the front of its orbit. Turning the orrery reads whichever case it
 * brings forward. -1 for an empty orrery.
 */
export function frontPlanet(planets: readonly Planet[], t: number): number {
  let best = -1;
  let most = -Infinity;
  for (const p of planets) {
    const depth = planetAt(p, t).depth;
    if (depth > most) {
      most = depth;
      best = p.index;
    }
  }
  return best;
}

/** The orbit's ellipse radii in the drawing. */
export const orbitRadii = (p: Planet) => ({
  rx: p.radius,
  ry: p.radius * Math.sin((TILT * Math.PI) / 180),
});

/** A stretch of orrery time over which one case stays at the front. */
export type FrontRun = { index: number; from: number; to: number };

/**
 * The cases in the order turning brings them to the front, over `turns`
 * turns of the innermost planet, sampled `perTurn` times a turn. The outer
 * cases turn slowly, so one of them can hold the front for most of a turn;
 * these runs let a step of the control go straight to the next case.
 */
export function frontRuns(
  planets: readonly Planet[],
  turns: number,
  perTurn = 400
): FrontRun[] {
  const runs: FrontRun[] = [];
  const n = Math.max(1, Math.round(turns * perTurn));
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * turns;
    const front = frontPlanet(planets, t);
    const last = runs.at(-1);
    if (last && last.index === front) last.to = t;
    else runs.push({ index: front, from: t, to: t });
  }
  return runs.filter((r) => r.index !== -1);
}

/**
 * Where one step of the control goes from time `t`: the middle of the next
 * run (or the one before), so each step brings a different case forward.
 * Stays put at either end.
 */
export function stepCase(
  runs: readonly FrontRun[],
  t: number,
  dir: 1 | -1
): number {
  const i = runs.findIndex((r) => t >= r.from && t <= r.to);
  const here = i === -1 ? (dir > 0 ? -1 : runs.length) : i;
  const next = runs[here + dir];
  if (!next) return t;
  return Math.round(((next.from + next.to) / 2) * 100) / 100;
}
