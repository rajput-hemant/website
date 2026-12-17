import { hashString, sequence } from "./hash";

/** What a figure is read from: one project, as the catalogue lists it. */
export type FigureSource = {
  slug: string;
  name: string;
  status: string;
  year: number | null;
  /** How many technologies the project names. */
  stack: number;
  featured: boolean;
};

/**
 * One pendulum's swing: amplitude (of the figure's half width), frequency
 * (in swings of the first pendulum), phase (radians) and damping (per swing
 * of the first pendulum, so `amp * exp(-damp * t)` is what is left at t).
 */
export type Swing = {
  amp: number;
  freq: number;
  phase: number;
  damp: number;
};

export type Figure = {
  index: number;
  slug: string;
  name: string;
  status: string;
  year: number | null;
  featured: boolean;
  /** Frequencies of the pen's two pendulums, across : along, in small whole numbers. */
  ratio: readonly [number, number];
  /** The pen's lateral pendulums: across (x) and along (y) the card. */
  x: Swing;
  y: Swing;
  /** The table's rotary pendulum, hung for a featured project only. */
  table: Swing | null;
  /** How long the pen stays down, in swings of the first pendulum. */
  swings: number;
  /** Years the project ran, read into `swings`. */
  years: number;
  /** What is left of the swing when the pen lifts, 0..1. */
  rest: number;
  /** The figure is divided by this to fit the unit disc. */
  reach: number;
  /** Seeds every phase and detuning: a figure never changes. */
  seed: number;
};

/** Every figure is drawn at this many points per swing of its fastest pendulum. */
export const POINTS_PER_SWING = 40;
/** The most points a figure (or a nudge) is drawn with. */
export const MAX_POINTS = 6400;

/**
 * The frequency ratio from the stack: a single tool swings in unison, and
 * each tool more reaches for a less simple ratio. Near-unison ratios make
 * the best figures, so they come first.
 */
const RATIOS: readonly (readonly [number, number])[] = [
  [1, 1],
  [1, 1],
  [2, 1],
  [3, 2],
  [4, 3],
  [5, 4],
  [5, 3],
  [7, 5],
  [7, 4],
];

/** How much of the swing is left when the pen lifts, by status. */
const REST_BY_STATUS: Record<string, number> = {
  active: 0.46,
  wip: 0.3,
  maintained: 0.2,
  archived: 0.06,
};

export const STATUS_NAME: Record<string, string> = {
  active: "Active",
  wip: "In progress",
  maintained: "Maintained",
  archived: "Archived",
};

/** How the figure ends, by status: the swing still wide, or wound to rest. */
export const ENDING_BY_STATUS: Record<string, string> = {
  active: "lifted while the swing is still wide",
  wip: "lifted part way down",
  maintained: "drawn well down towards rest",
  archived: "wound almost to rest",
};

export const restOf = (status: string) => REST_BY_STATUS[status] ?? 0.2;

export const endingOf = (status: string) =>
  ENDING_BY_STATUS[status] ?? "drawn well down towards rest";

/** Years outside the plausible range read as undated. */
export function plausibleYear(year: number | null): number | null {
  if (year === null || !Number.isFinite(year)) return null;
  const y = Math.round(year);
  return y >= 1950 && y <= 2200 ? y : null;
}

export function ratioOf(stack: number): readonly [number, number] {
  const n = Number.isFinite(stack) ? Math.max(0, Math.floor(stack)) : 0;
  return RATIOS[Math.min(n, RATIOS.length - 1)] ?? [1, 1];
}

/**
 * Years the project has run, to the newest year in the catalogue: one at
 * least, six at most; an undated project counts two.
 */
export function yearsOf(year: number | null, latest: number | null): number {
  const y = plausibleYear(year);
  if (y === null || latest === null) return 2;
  return Math.min(6, Math.max(1, latest - y + 1));
}

/** Swings with the pen down: thirty, and ten more for every year. */
export const swingsOf = (years: number) => 30 + 10 * years;

const TAU = Math.PI * 2;

/** One project's figure: deterministic from its data and its slug. */
export function figureFor(
  source: FigureSource,
  index: number,
  latest: number | null
): Figure {
  const seed = hashString(`${source.slug}|${source.slug ? "" : index}`);
  const next = sequence(seed);
  const ratio = ratioOf(source.stack);
  const years = yearsOf(source.year, latest);
  const swings = swingsOf(years);
  const rest = restOf(source.status);
  // Damping per swing that leaves `rest` of the swing at the end, varied a
  // little per pendulum: no two pendulums lose their swing alike.
  const damp = -Math.log(rest) / swings;
  const vary = () => damp * (0.86 + next() * 0.28);
  // A small detuning makes the figure precess, as a real instrument does.
  const sign = next() < 0.5 ? -1 : 1;
  const detune = (sign * (0.0016 + next() * 0.0034)) / ratio[1];
  const along = (ratio[1] / ratio[0]) * (1 + detune);
  const x: Swing = {
    amp: 0.82 + next() * 0.18,
    freq: 1,
    phase: next() * TAU,
    damp: vary(),
  };
  const y: Swing = {
    amp: 0.82 + next() * 0.18,
    freq: along,
    phase: next() * TAU,
    damp: vary(),
  };
  const tableSign = next() < 0.5 ? -1 : 1;
  const table: Swing | null = source.featured
    ? {
        amp: 0.24 + next() * 0.1,
        freq: 1 + tableSign * (0.003 + next() * 0.004),
        phase: next() * TAU,
        damp: vary(),
      }
    : null;
  return {
    index,
    slug: source.slug,
    name: source.name,
    status: source.status,
    year: plausibleYear(source.year),
    featured: source.featured,
    ratio,
    x,
    y,
    table,
    swings,
    years,
    rest,
    reach: reachOf({ x, y, table }),
    seed,
  };
}

/** The newest plausible year among the sources, or null. */
export function latestYear(sources: readonly FigureSource[]): number | null {
  let latest: number | null = null;
  for (const s of sources) {
    const y = plausibleYear(s.year);
    if (y !== null && (latest === null || y > latest)) latest = y;
  }
  return latest;
}

export function figuresFor(sources: readonly FigureSource[]): Figure[] {
  const latest = latestYear(sources);
  return sources.map((s, i) => figureFor(s, i, latest));
}

/** The swing's reach: the figure is scaled by it to fit inside the unit disc. */
export function reachOf(f: Pick<Figure, "x" | "y" | "table">): number {
  const t = f.table ? f.table.amp : 0;
  return Math.max(f.x.amp + t, f.y.amp + t, 1e-6);
}

const swingAt = (s: Swing, t: number) =>
  s.amp * Math.exp(-s.damp * t) * Math.sin(TAU * s.freq * t + s.phase);

const swingCos = (s: Swing, t: number) =>
  s.amp * Math.exp(-s.damp * t) * Math.cos(TAU * s.freq * t + s.phase);

/**
 * Where the pens and the table are at time t (in swings), written into
 * `out` without allocating: [0, 1] the pen (x across, y along), [2, 3] the
 * table, [4, 5] the line on the card (pen less table), all scaled to the
 * unit disc. y runs away from the viewer, up the card.
 */
export function positionAt(f: Figure, t: number, out: Float32Array | number[]) {
  const k = 1 / f.reach;
  const px = swingAt(f.x, t) * k;
  const py = swingAt(f.y, t) * k;
  const tx = f.table ? swingAt(f.table, t) * k : 0;
  const ty = f.table ? swingCos(f.table, t) * k : 0;
  out[0] = px;
  out[1] = py;
  out[2] = tx;
  out[3] = ty;
  out[4] = px - tx;
  out[5] = py - ty;
}

/** Points per swing for this figure: enough for its fastest pendulum. */
export function pointsPerSwing(f: Pick<Figure, "x" | "y" | "table">): number {
  const fastest = Math.max(f.x.freq, f.y.freq, f.table ? f.table.freq : 0);
  return Math.ceil(POINTS_PER_SWING * Math.max(1, fastest));
}

/** How many points a figure is drawn with, capped. */
export function pointCount(f: Pick<Figure, "x" | "y" | "table" | "swings">) {
  return Math.min(MAX_POINTS, Math.ceil(f.swings * pointsPerSwing(f)) + 1);
}

/**
 * The line on the card from `from` to `to` swings, as xy pairs written into
 * `out` (which must hold `count * 2` floats). Allocates nothing.
 */
export function traceInto(
  f: Figure,
  from: number,
  to: number,
  count: number,
  out: Float32Array,
  scratch: Float32Array | number[]
): void {
  const n = Math.max(2, count);
  for (let i = 0; i < n; i++) {
    const t = from + ((to - from) * i) / (n - 1);
    positionAt(f, t, scratch);
    out[i * 2] = scratch[4] ?? 0;
    out[i * 2 + 1] = scratch[5] ?? 0;
  }
}

/** The whole figure as card points, for the drawing and the tests. */
export function trace(f: Figure): Float32Array {
  const count = pointCount(f);
  const out = new Float32Array(count * 2);
  traceInto(f, 0, f.swings, count, out, [0, 0, 0, 0, 0, 0]);
  return out;
}

/**
 * A push on the pen's pendulums at time t (roughly the swing it adds, in
 * figure units): each keeps where it is and takes the push into its speed, so the swing grows (or checks) and its phase
 * moves. Returns the figure that follows, timed from 0 at the push, with
 * the same damping and its own length.
 */
export function nudged(
  f: Figure,
  t: number,
  push: readonly [number, number],
  /** What is left of the swing beyond the damping (after the pen lifted). */
  left = 1
): Figure {
  const k = f.reach;
  const table = f.table
    ? {
        ...f.table,
        amp: f.table.amp * Math.exp(-f.table.damp * t) * left,
        phase: TAU * f.table.freq * t + f.table.phase,
      }
    : null;
  // Kept within the old reach, so the new line stays on the same card. Only
  // the push is limited: the pen stays exactly where it was.
  const cap = Math.max(0, k - (table?.amp ?? 0));
  const after = (s: Swing, dv: number): Swing => {
    const w = TAU * s.freq;
    const e = Math.exp(-s.damp * t) * left;
    const theta = w * t + s.phase;
    // Position and speed (in swing units), ignoring damping's small share.
    const pos = s.amp * e * Math.sin(theta);
    let speed = s.amp * e * Math.cos(theta) + dv * k;
    if (Math.hypot(pos, speed) > cap) {
      const room = Math.sqrt(Math.max(0, cap * cap - pos * pos));
      speed = Math.sign(speed) * room;
    }
    return {
      ...s,
      amp: Math.hypot(pos, speed),
      phase: Math.atan2(pos, speed),
    };
  };
  return {
    ...f,
    x: after(f.x, push[0]),
    y: after(f.y, push[1]),
    table,
    swings: Math.min(36, Math.max(10, Math.ceil(f.swings * 0.6))),
    reach: k,
  };
}

/** "3 : 2". */
export const ratioText = (f: Pick<Figure, "ratio">) =>
  `${f.ratio[0]} : ${f.ratio[1]}`;

/** The phase between the two pens, in quarters of a turn: "0.62π". */
export function phaseText(f: Pick<Figure, "x" | "y">): string {
  const d = (((f.y.phase - f.x.phase) % TAU) + TAU) % TAU;
  return `${(d / Math.PI).toFixed(2)}π`;
}

/** Mean damping per swing: "0.051". */
export function dampingText(f: Pick<Figure, "x" | "y">): string {
  return ((f.x.damp + f.y.damp) / 2).toFixed(3);
}

const NUMERALS: [number, string][] = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/** Plate numbers as the catalogue sets them: 1 → "I", 14 → "XIV". */
export function roman(n: number): string {
  let left = Math.max(1, Math.floor(n));
  let out = "";
  for (const [value, numeral] of NUMERALS) {
    while (left >= value) {
      out += numeral;
      left -= value;
    }
  }
  return out;
}

/** The plate a figure is printed on: index 0 → "I". */
export const plateOf = (index: number) => roman(index + 1);
