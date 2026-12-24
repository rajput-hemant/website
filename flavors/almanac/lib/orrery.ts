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

/** A run the control can step to, and the time it stops at. */
export type StepRun = FrontRun & { at: number };

/**
 * The runs a step of the control stops on: a run shorter than `least` turns
 * (a case that only grazes the front between two others) folds into the
 * longer of its neighbours, and neighbours left on the same case join, so
 * every step turns the planets visibly as the reading changes. Each stops
 * in the middle of its own case's longest stretch. A folded case is still
 * read on the way by dragging, and picked by its radio.
 */
export function stepRuns(runs: readonly FrontRun[], least = 0.1): StepRun[] {
  type Piece = FrontRun & { best: FrontRun };
  const out: Piece[] = runs.map((r) => ({ ...r, best: r }));
  const join = (into: Piece, from: Piece) => {
    into.from = Math.min(into.from, from.from);
    into.to = Math.max(into.to, from.to);
    if (
      from.index === into.index &&
      from.best.to - from.best.from > into.best.to - into.best.from
    )
      into.best = from.best;
  };
  for (;;) {
    let shortest = -1;
    for (let i = 0; i < out.length; i++) {
      const r = out[i];
      if (!r || r.to - r.from >= least || out.length < 2) continue;
      if (
        shortest < 0 ||
        r.to - r.from < (out[shortest]?.to ?? 0) - (out[shortest]?.from ?? 0)
      )
        shortest = i;
    }
    if (shortest < 0) break;
    const r = out[shortest];
    const before = out[shortest - 1];
    const after = out[shortest + 1];
    if (!r) break;
    const into =
      before && (!after || before.to - before.from >= after.to - after.from)
        ? before
        : after;
    if (!into) break;
    join(into, r);
    out.splice(shortest, 1);
    // Neighbours now on one case become one run.
    for (let i = 1; i < out.length; i++) {
      const a = out[i - 1];
      const b = out[i];
      if (a && b && a.index === b.index) {
        join(a, b);
        out.splice(i, 1);
        i--;
      }
    }
  }
  return out.map(({ index, from, to, best }) => ({
    index,
    from,
    to,
    at: Math.round(((best.from + best.to) / 2) * 100) / 100,
  }));
}

/**
 * Where one step of the control goes from time `t`: the stop of the next
 * run (or the one before), so each step brings a different case forward.
 * Stays put at either end.
 */
export function stepCase(
  runs: readonly StepRun[],
  t: number,
  dir: 1 | -1
): number {
  const i = runs.findIndex((r) => t >= r.from && t <= r.to);
  const here = i === -1 ? (dir > 0 ? -1 : runs.length) : i;
  const next = runs[here + dir];
  if (!next) return t;
  return next.at;
}

/** How far the reader may tilt the orrery's plane, degrees from edge on. */
export const TILT_RANGE = { min: 16, max: 64 };
/** The eye's distance from the sun, in drawing units: the perspective. */
const EYE = 2200;

/** A projector for the orrery seen at `tilt` degrees from edge on. */
export type OrreryView = {
  tilt: number;
  /** Drawing-wide scale, so every tilt fits the frame the default fills. */
  fit: number;
  /**
   * A point on the plane at angle `deg` and radius `r`: screen x and y
   * about the sun, `k` the perspective size factor (near is larger) and
   * `depth` from -1 (far) to 1 (near).
   */
  at: (
    deg: number,
    r: number
  ) => { x: number; y: number; k: number; depth: number };
};

const project = (tilt: number, deg: number, r: number) => {
  const e = (tilt * Math.PI) / 180;
  const a = (deg * Math.PI) / 180;
  const z = r * Math.sin(a);
  const k = EYE / (EYE - z * Math.cos(e));
  return {
    x: r * Math.cos(a) * k,
    y: z * Math.sin(e) * k,
    k,
    depth: Math.sin(a),
  };
};

/** The outer orbit's reach above and below the sun, at a tilt. */
const reach = (tilt: number, r: number) => ({
  up: -project(tilt, -90, r).y,
  down: project(tilt, 90, r).y,
});

/**
 * The orrery seen at `tilt`, in perspective: the near side of each orbit
 * swells and drops, the far side shrinks and rises, and the whole is
 * scaled down where a steep tilt would outgrow the frame the default
 * tilt fills (`outer` is the outermost orbit's radius).
 */
export function orreryView(tilt: number, outer: number = ORRERY_R): OrreryView {
  const t = Math.min(TILT_RANGE.max, Math.max(TILT_RANGE.min, tilt));
  const frame = reach(TILT, outer);
  const now = reach(t, outer);
  const fit = Math.min(
    1,
    frame.up / Math.max(1, now.up),
    frame.down / Math.max(1, now.down)
  );
  return {
    tilt: t,
    fit,
    at: (deg, r) => {
      const p = project(t, deg, r);
      return { x: p.x * fit, y: p.y * fit, k: p.k * fit, depth: p.depth };
    },
  };
}

/** The frame every tilt is fitted to: the default tilt's reach, in drawing units. */
export const orreryFrame = (outer: number = ORRERY_R) => reach(TILT, outer);
