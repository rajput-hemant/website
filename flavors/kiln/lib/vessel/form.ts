import {
  clays,
  finishes,
  glazes,
  type ClayId,
  type Finish,
  type GlazeId,
} from "./glaze";
import { between, generator, hash, pick, type Random } from "./random";

/**
 * A project read as a potter would read an order: its slug, when it began,
 * how many materials went into it and where it stands. Everything is
 * `unknown` because CMS data is not checked at runtime; `readSource` turns
 * whatever arrives into a usable input, never a throw.
 */
export type VesselSource = {
  slug?: unknown;
  year?: unknown;
  stack?: unknown;
  status?: unknown;
};

export type Status = "active" | "maintained" | "archived" | "wip" | "unknown";

const STATUSES: readonly Status[] = ["active", "maintained", "archived", "wip"];

export type VesselInput = {
  slug: string;
  /** The year the project began, or null when it is missing or nonsense. */
  year: number | null;
  /** Materials in the stack (distinct, non-empty), 0 to 12. */
  parts: number;
  status: Status;
  /** The year the catalogue is printed; ages are counted to it. */
  now: number;
};

export type Family =
  "cup" | "bowl" | "cylinder" | "jar" | "vase" | "bottle" | "moon";

export const familyNames: Record<Family, string> = {
  cup: "Tea bowl",
  bowl: "Bowl",
  cylinder: "Cylinder",
  jar: "Lidless jar",
  vase: "Baluster vase",
  bottle: "Bottle",
  moon: "Moon jar",
};

/** One wave of the glaze's dipped edge, round the pot: height in mm, whole cycles, phase. */
export type Wave = readonly [amp: number, cycles: number, phase: number];
/** A run of glaze below the edge: its angle, length in mm and half-width in radians. */
export type Drip = readonly [angle: number, length: number, width: number];

export type VesselParams = {
  input: VesselInput;
  seed: number;
  family: Family;
  /** Thrown height to the rim, before the lip, in mm. */
  height: number;
  /** Widest radius, in mm. */
  radius: number;
  wall: number;
  glaze: GlazeId;
  clay: ClayId;
  finish: Finish;
  /** Where the glaze stops, in mm from the foot, before its waves and drips. */
  dip: number;
  waves: readonly [Wave, Wave, Wave];
  drips: readonly [Drip, Drip, Drip, Drip];
  /** Throwing rings: spacing and depth in mm. */
  rings: { pitch: number; depth: number };
  speckle: number;
  crawl: number;
  /** 0 when the glaze has not crazed; otherwise the crackle's cell size in mm. */
  crackle: number;
  cone: string;
  /** The profile's control points, r and y as fractions of radius and height. */
  controls: readonly (readonly [number, number])[];
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function readYear(value: unknown, now: number): number | null {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\s*\d{4}\s*$/.test(value)
        ? Number(value)
        : Number.NaN;
  if (!Number.isFinite(n)) return null;
  const year = Math.trunc(n);
  return year >= 1950 && year <= now + 1 ? year : null;
}

function readParts(value: unknown): number {
  if (!Array.isArray(value)) return 0;
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== "string") continue;
    const word = item.trim().toLowerCase();
    if (word) seen.add(word);
  }
  return Math.min(seen.size, 12);
}

function readStatus(value: unknown): Status {
  return STATUSES.find((status) => status === value) ?? "unknown";
}

/** Whatever the CMS sends, as an input the generator can throw. */
export function readSource(source: VesselSource, now: number): VesselInput {
  const year = Number.isFinite(now) ? Math.trunc(now) : 2026;
  const slug =
    typeof source.slug === "string" && source.slug.trim()
      ? source.slug.trim()
      : "vessel";
  return {
    slug,
    year: readYear(source.year, year),
    parts: readParts(source.stack),
    status: readStatus(source.status),
    now: year,
  };
}

/** Years on the wheel, counting the first: 1 for a project begun this year. */
export const seasons = (input: VesselInput) =>
  input.year === null ? 1 : clamp(input.now - input.year + 1, 1, 12);

const FINISH_OF: Record<Status, Finish> = {
  active: "gloss",
  maintained: "satin",
  archived: "crackle",
  wip: "raw",
  unknown: "satin",
};

/** Forms that suit a stack of this size: a few materials make a simple pot. */
function familiesFor(parts: number): readonly [Family, ...Family[]] {
  if (parts <= 0) return ["cup", "bowl"];
  if (parts <= 2) return ["bowl", "cup", "cylinder"];
  if (parts <= 4) return ["cylinder", "jar", "vase", "bowl"];
  if (parts <= 6) return ["vase", "jar", "moon", "bottle"];
  return ["bottle", "vase", "moon"];
}

/** Height in mm for one season, and width over height. */
const PROPORTION: Record<Family, { height: number; aspect: number }> = {
  cup: { height: 92, aspect: 0.98 },
  bowl: { height: 78, aspect: 2.25 },
  cylinder: { height: 150, aspect: 0.6 },
  jar: { height: 165, aspect: 0.88 },
  vase: { height: 215, aspect: 0.56 },
  bottle: { height: 238, aspect: 0.56 },
  moon: { height: 205, aspect: 1.02 },
};

type Point = readonly [number, number];

/** Each family's control polygon, varied by the seed. */
function controlsFor(family: Family, random: Random): Point[] {
  const v = (a: number, b: number) => between(random, a, b);
  switch (family) {
    case "cup": {
      const foot = v(0.56, 0.66);
      return [
        [foot, 0],
        [foot + 0.04, 0.05],
        [v(0.82, 0.9), 0.24],
        [v(0.96, 1), v(0.52, 0.62)],
        [v(0.9, 0.97), 1],
      ];
    }
    case "bowl": {
      const foot = v(0.33, 0.4);
      return [
        [foot, 0],
        [foot + 0.03, 0.06],
        [v(0.6, 0.66), 0.22],
        [v(0.86, 0.9), v(0.54, 0.6)],
        [v(0.97, 1), 1],
      ];
    }
    case "cylinder": {
      const foot = v(0.82, 0.88);
      return [
        [foot, 0],
        [foot + 0.06, 0.04],
        [v(0.96, 0.99), 0.18],
        [1, v(0.45, 0.55)],
        [v(0.93, 0.97), v(0.82, 0.88)],
        [v(0.97, 1.03), 1],
      ];
    }
    case "jar": {
      const foot = v(0.52, 0.6);
      const belly = v(0.46, 0.56);
      const neck = v(0.56, 0.66);
      return [
        [foot, 0],
        [foot + 0.08, 0.06],
        [0.92, belly - 0.2],
        [1, belly],
        [v(0.84, 0.9), 0.78],
        [neck, 0.91],
        [neck + v(0.02, 0.07), 1],
      ];
    }
    case "vase": {
      const foot = v(0.46, 0.54);
      const belly = v(0.3, 0.4);
      const waist = v(0.4, 0.5);
      return [
        [foot, 0],
        [foot + 0.08, 0.06],
        [0.94, belly - 0.12],
        [1, belly],
        [v(0.68, 0.76), 0.62],
        [waist, 0.78],
        [waist + 0.05, 0.9],
        [waist + v(0.15, 0.24), 1],
      ];
    }
    case "bottle": {
      const foot = v(0.54, 0.62);
      const shoulder = v(0.5, 0.6);
      const neck = v(0.17, 0.23);
      return [
        [foot, 0],
        [foot + 0.08, 0.05],
        [0.96, 0.2],
        [1, shoulder - 0.2],
        [v(0.84, 0.9), shoulder],
        [neck + 0.2, shoulder + 0.13],
        [neck, shoulder + 0.25],
        [neck + 0.01, 0.94],
        [neck + v(0.05, 0.1), 1],
      ];
    }
    case "moon": {
      const foot = v(0.34, 0.4);
      const rim = v(0.44, 0.52);
      return [
        [foot, 0],
        [foot + 0.12, 0.05],
        [0.84, 0.2],
        [1, v(0.46, 0.54)],
        [0.86, 0.78],
        [rim + 0.1, 0.91],
        [rim, 0.96],
        [rim + 0.03, 1],
      ];
    }
  }
}

/**
 * The deterministic part: a project's input becomes a form, a clay, a glaze
 * and the accidents of its firing. The same input always gives the same pot.
 */
export function vesselParams(input: VesselInput): VesselParams {
  const seed = hash(input.slug);
  const random = generator(seed);
  const age = seasons(input);
  const family = pick(random, familiesFor(input.parts));
  const proportion = PROPORTION[family];
  // Older work stands taller: a season adds about six per cent.
  const height = clamp(
    proportion.height *
      (0.86 + 0.06 * Math.min(age, 6)) *
      between(random, 0.94, 1.06),
    64,
    320
  );
  const radius = (height * proportion.aspect * between(random, 0.95, 1.05)) / 2;
  const wall = clamp(height * 0.028, 4, 7.5);
  const finish = FINISH_OF[input.status];
  const glaze = pick(random, finishes[finish].glazes);
  const clay = pick<ClayId>(
    random,
    family === "cup" || family === "bowl"
      ? ["porcelain", "speckled", "stoneware", "porcelain"]
      : glazes[glaze].atmosphere === "oxidation"
        ? ["earthenware", "speckled", "stoneware"]
        : ["stoneware", "speckled", "porcelain"]
  );
  const controls = controlsFor(family, random);
  const dip =
    finish === "raw"
      ? height * between(random, 0.42, 0.58)
      : height * between(random, 0.07, 0.16) + 4;
  const waves: [Wave, Wave, Wave] = [
    [between(random, 1.4, 3.2), 1, between(random, 0, Math.PI * 2)],
    [
      between(random, 0.6, 1.6),
      2 + Math.floor(random() * 2),
      between(random, 0, Math.PI * 2),
    ],
    [
      between(random, 0.3, 0.9),
      5 + Math.floor(random() * 3),
      between(random, 0, Math.PI * 2),
    ],
  ];
  const runny = finish === "gloss" ? 1 : finish === "raw" ? 0.45 : 0.7;
  const drip = (): Drip => [
    between(random, 0, Math.PI * 2),
    between(random, 3, 13) * runny,
    between(random, 0.05, 0.13),
  ];
  const drips: [Drip, Drip, Drip, Drip] = [drip(), drip(), drip(), drip()];
  const g = glazes[glaze];
  const c = clays[clay];
  const crackle =
    finish === "crackle"
      ? between(random, 7, 13)
      : glaze === "celadon" && random() < 0.25
        ? 16
        : 0;
  const cone =
    clay === "earthenware"
      ? "Cone 04"
      : g.atmosphere === "oxidation"
        ? "Cone 6"
        : "Cone 10";
  return {
    input,
    seed,
    family,
    height,
    radius,
    wall,
    glaze,
    clay,
    finish,
    dip,
    waves,
    drips,
    rings: {
      pitch: between(random, 7, 11),
      depth: finish === "raw" ? 0.9 : between(random, 0.25, 0.5),
    },
    speckle: clamp(c.speckle * 0.7 + g.speckle * 0.5, 0, 1),
    crawl:
      finish === "raw" || g.crawl > 0.3 ? clamp(g.crawl + 0.15, 0, 1) : g.crawl,
    crackle,
    cone,
    controls,
  };
}

/** The input written into `data-scene-board`, so the scene throws the same pot. */
export function encodeVessel(input: VesselInput): string {
  return [
    "k1",
    input.year ?? "x",
    input.parts,
    input.status,
    input.now,
    encodeURIComponent(input.slug),
  ].join("|");
}

/** The board back to an input, or null when it is not one. */
export function decodeVessel(board: string | null): VesselInput | null {
  if (!board) return null;
  const [tag, year, parts, status, now, slug] = board.split("|");
  if (tag !== "k1" || slug === undefined || now === undefined) return null;
  let text: string;
  try {
    text = decodeURIComponent(slug);
  } catch {
    return null;
  }
  return readSource(
    {
      slug: text,
      year: year === "x" ? null : Number(year),
      stack: Array.from(
        { length: clamp(Number(parts) || 0, 0, 12) },
        (_, i) => `part ${i}`
      ),
      status,
    },
    Number(now)
  );
}

/**
 * The glaze's dipped edge at angle `phi`, in mm from the foot. The shader
 * computes the same sum, so the live pot and the plate share one edge.
 */
export function edgeAt(params: VesselParams, phi: number): number {
  let y = params.dip;
  for (const [amp, cycles, phase] of params.waves) {
    y += amp * Math.sin(cycles * phi + phase);
  }
  for (const [angle, length, width] of params.drips) {
    const d = Math.atan2(Math.sin(phi - angle), Math.cos(phi - angle)) / width;
    y -= length * Math.exp(-d * d);
  }
  return y;
}
