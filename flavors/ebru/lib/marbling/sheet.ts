import { hashString, sequence } from "./hash";
import type { Op } from "./marble";
import {
  INK_SETS,
  PAPERS,
  PIGMENTS,
  SUMI_SETS,
  type PaperId,
  type Pigment,
} from "./pigments";

/** What a sheet is read from: one project, as the sample book lists it. */
export type SheetSource = {
  slug: string;
  name: string;
  status: string;
  year: number | null;
  /** How many technologies the project names. */
  stack: number;
  featured: boolean;
};

/**
 * The pattern families, from the plainest to the richest of the combed
 * line, and suminagashi's floating rings beside them.
 */
export type Family =
  | "battal"
  | "gelgit"
  | "chevron"
  | "nonpareil"
  | "bouquet"
  | "suminagashi"
  | "nest";

type FamilyInfo = {
  /** The name the trade gives it. */
  name: string;
  /** What it is, for the key. */
  gloss: string;
};

export const FAMILIES: Record<Family, FamilyInfo> = {
  battal: {
    name: "Battal",
    gloss:
      "Stone: colours sprinkled one after another, each pushing the last into veins.",
  },
  gelgit: {
    name: "Gel-git",
    gloss:
      "Come and go: a stylus drawn up one line and down the next through the stone.",
  },
  chevron: {
    name: "Chevron",
    gloss: "Gel-git crossed by a second going and coming, into Vs.",
  },
  nonpareil: {
    name: "Nonpareil",
    gloss: "Gel-git, then a fine comb pulled across: rows of small arches.",
  },
  bouquet: {
    name: "Bouquet",
    gloss:
      "Nonpareil with a wide comb drawn back in a swing: fans, like a peacock's.",
  },
  suminagashi: {
    name: "Suminagashi",
    gloss:
      "Floating ink: ink and clear size touched in turn, rings inside rings, breathed on.",
  },
  nest: {
    name: "Bülbül yuvası",
    gloss:
      "The nightingale's nest: floated rings turned by the stylus into spirals.",
  },
};

export const STATUS_NAME: Record<string, string> = {
  active: "Active",
  maintained: "Maintained",
  wip: "In progress",
  archived: "Archived",
};

/** What each status puts in the bath, for the key. */
export const STATUS_READING: Record<string, string> = {
  archived:
    "Archived work is a plain stone (battal): the colours thrown and left.",
  maintained:
    "Maintained work is combed once, going and coming (gel-git, or chevron).",
  active: "Active work is combed fine (nonpareil).",
  wip: "Work in progress is still floating: suminagashi, never combed.",
};

/** The combed line, rung by rung. */
const LADDER: readonly Family[] = ["battal", "gelgit", "nonpareil", "bouquet"];
const BASE_RUNG: Record<string, number> = {
  archived: 0,
  maintained: 1,
  active: 2,
};

/**
 * The family from the status, the tools and the feature: a status sets the
 * first rung, five tools or more add one, a featured project one more, up
 * to the bouquet. Work in progress floats instead (suminagashi), and a
 * featured one is turned into the nightingale's nest. The gel-git rung
 * crosses into a chevron when the project names three tools or more.
 */
export function familyOf(
  status: string,
  stack: number,
  featured: boolean
): Family {
  if (status === "wip") return featured ? "nest" : "suminagashi";
  const rung = Math.min(
    LADDER.length - 1,
    (BASE_RUNG[status] ?? 0) + (stack >= 5 ? 1 : 0) + (featured ? 1 : 0)
  );
  const family = LADDER[rung] ?? "battal";
  return family === "gelgit" && stack >= 3 ? "chevron" : family;
}

export function plausibleYear(year: number | null): number | null {
  if (year === null || !Number.isFinite(year)) return null;
  const y = Math.round(year);
  return y >= 1950 && y <= 2200 ? y : null;
}

export function latestYear(sources: readonly SheetSource[]): number | null {
  let latest: number | null = null;
  for (const s of sources) {
    const y = plausibleYear(s.year);
    if (y !== null && (latest === null || y > latest)) latest = y;
  }
  return latest;
}

/** Years before the newest in the book: 0 to 6; an undated sheet counts 2. */
export function ageOf(year: number | null, latest: number | null): number {
  const y = plausibleYear(year);
  if (y === null || latest === null) return 2;
  return Math.min(6, Math.max(0, latest - y));
}

/** A tray of 500 by 250 mm: the bath is 2 by 1, so a unit is 250 mm. */
export const MM_PER_UNIT = 250;

export type Sheet = {
  index: number;
  slug: string;
  name: string;
  status: string;
  year: number | null;
  featured: boolean;
  stack: number;
  age: number;
  family: Family;
  paper: Pigment;
  /** In the order they were thrown. */
  inks: Pigment[];
  ops: Op[];
  /** Drops floated, rake passes drawn, and the finest rake's pitch in mm. */
  drops: number;
  passes: number;
  pitch: number | null;
  /** Changes whenever anything the pattern is read from changes. */
  key: string;
};

const clampStack = (n: number) =>
  Number.isFinite(n) ? Math.max(0, Math.min(24, Math.round(n))) : 0;

type Rng = () => number;

/** How much more ink than the bath's area is thrown, to cover it. */
const COVER = 1.7;

/** The most drops a stone ground takes, leaving room in the shader's walk. */
const STONE_DROPS = 440;

/**
 * A stone ground: each colour sprinkled over the whole bath (and a margin,
 * so the edges are inked too) on a jittered grid, each later colour in
 * larger drops, the last largest, so the earlier ones are pushed into veins.
 * `fine` makes the drops smaller (an old sheet's finer stone, or a ground
 * meant for combing).
 */
function stone(
  ops: Op[],
  inks: number,
  rng: Rng,
  fine: number,
  combed: boolean
) {
  // The share of the bath each colour ends with, earliest first. A plain
  // stone leaves the last colour most of the sheet and the rest as veins;
  // a ground for combing is more even, so every colour makes stripes.
  const shares = combed
    ? [0.2, 0.24, 0.26, 0.3, 0.3]
    : inks <= 2
      ? [0.24, 0.76]
      : inks === 3
        ? [0.13, 0.17, 0.7]
        : [0.09, 0.11, 0.14, 0.66];
  // Rakes draw ink in from past the edges: the ground reaches further.
  const margin = combed ? 0.32 : 0.1;
  const w = 2 + margin * 2;
  const h = 1 + margin * 2;
  const total = shares.slice(0, inks).reduce((n, v) => n + v, 0);
  // A stone is small: a thumbnail's width on a full sheet.
  const radius = (k: number) =>
    (combed ? 0.15 : k === inks - 1 ? 0.07 : 0.05) * fine;
  // Each drop pushes everything before it outward, some of it past the
  // edges, so a marbler throws well over the bath's area to cover it.
  const countOf = (k: number, r: number) =>
    Math.max(
      6,
      Math.round(
        (COVER * w * h * ((shares[k] ?? 0.3) / total)) / (Math.PI * r * r)
      )
    );
  let thrown = 0;
  for (let k = 0; k < inks; k++) thrown += countOf(k, radius(k));
  // The live bath walks at most STONE_DROPS drops of stone: past that the
  // stones grow, keeping the same cover.
  const grow = Math.max(1, Math.sqrt(thrown / STONE_DROPS));
  for (let k = 0; k < inks; k++) {
    const r = radius(k) * grow;
    const n = countOf(k, r);
    // A jittered grid of about n cells over the bath and its margin.
    const cols = Math.max(2, Math.round(Math.sqrt((n * w) / h)));
    const rows = Math.max(2, Math.round(n / cols));
    const cw = w / cols;
    const ch = h / rows;
    const cells: number[] = [];
    for (let i = 0; i < cols * rows; i++) cells.push(i);
    // Thrown in a shuffled order, as a brush is shaken over the bath.
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = cells[i] ?? 0;
      cells[i] = cells[j] ?? 0;
      cells[j] = t;
    }
    for (const cell of cells) {
      const cx = cell % cols;
      const cy = Math.floor(cell / cols);
      ops.push({
        kind: "drop",
        x: -margin + (cx + 0.15 + rng() * 0.7) * cw,
        y: -margin + (cy + 0.15 + rng() * 0.7) * ch,
        r: r * (0.72 + rng() * 0.56),
        ink: k,
      });
    }
  }
}

/** Floated rings: ink and clear size touched in turn at a few centres. */
function rings(ops: Op[], inks: number, centres: number, rng: Rng) {
  const points: { x: number; y: number }[] = [];
  // The first touch near the middle, so every crop of the sheet holds a
  // whole set of rings; the others spread along the bath.
  points.push({ x: 0.92 + rng() * 0.16, y: 0.44 + rng() * 0.12 });
  for (let i = 1; i < centres; i++) {
    points.push({
      x: 0.25 + ((i - 1 + 0.2 + rng() * 0.6) / Math.max(1, centres - 1)) * 1.5,
      y: 0.2 + rng() * 0.6,
    });
  }
  const touches = 36;
  for (let t = 0; t < touches; t++) {
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (!p) continue;
      // Ink, clear, ink, clear: the ink cycles through the pots.
      const ink = t % 2 === 0 ? (t / 2 + i) % inks : -1;
      ops.push({
        kind: "drop",
        x: p.x,
        y: p.y,
        r: (t % 2 === 0 ? 0.062 : 0.045) * (0.9 + rng() * 0.2),
        ink,
      });
    }
  }
  return points;
}

/** The sheet for one project, read deterministically from its data. */
export function sheetFor(
  source: SheetSource,
  index: number,
  latest: number | null
): Sheet {
  const stack = clampStack(source.stack);
  const featured = source.featured;
  const family = familyOf(source.status, stack, featured);
  const year = plausibleYear(source.year);
  const age = ageOf(source.year, latest);
  const seed = hashString(
    `${source.slug}|${source.status}|${year ?? "-"}|${stack}|${featured ? 1 : 0}|${age}`
  );
  const rng = sequence(seed);
  const ops: Op[] = [];
  const floating = family === "suminagashi" || family === "nest";

  // Inks: the last few of a set, in throwing order.
  // Each sample takes the next set of pots along the shelf, from where
  // its name puts it, so neighbouring plates rarely share a palette.
  const shelf = Math.max(0, index) + (seed % 7);
  const set = floating
    ? (SUMI_SETS[shelf % SUMI_SETS.length] ?? SUMI_SETS[0] ?? [])
    : (INK_SETS[shelf % INK_SETS.length] ?? INK_SETS[0] ?? []);
  const count = floating
    ? Math.min(set.length, stack >= 4 ? 3 : 2)
    : Math.min(set.length, 3 + (stack >= 4 ? 1 : 0) + (featured ? 1 : 0));
  const inkIds = set.slice(set.length - count);
  const inks = inkIds.map((id) => PIGMENTS[id]);
  const paperIds: PaperId[] = floating
    ? ["kozo", "wove"]
    : ["laid", "wove", "buff"];
  const paper = PAPERS[paperIds[(seed >>> 8) % paperIds.length] ?? "laid"];

  // More tools, a finer rake: 15 mm for none down to 8 mm for eight or more.
  const fineComb = Math.max(0.032, 0.06 - stack * 0.0035);
  let pitch: number | null = null;
  let passes = 0;

  if (floating) {
    const centres = Math.min(5, 2 + Math.floor(stack / 3));
    const points = rings(ops, inks.length, centres, rng);
    // Breathed on: two soft waves across the bath.
    ops.push({
      kind: "wave",
      axis: 0,
      amp: 0.035 + rng() * 0.02,
      period: 0.7 + rng() * 0.4,
      phase: rng() * 6.28,
    });
    ops.push({
      kind: "wave",
      axis: 1,
      amp: 0.03 + rng() * 0.02,
      period: 0.9 + rng() * 0.5,
      phase: rng() * 6.28,
    });
    passes = 2;
    for (const p of points) {
      const turned = family === "nest";
      ops.push({
        kind: "vortex",
        x: p.x + (rng() - 0.5) * 0.08,
        y: p.y + (rng() - 0.5) * 0.08,
        angle:
          (turned ? 2.6 + rng() * 1.2 : 0.5 + rng() * 0.5) *
          (rng() < 0.5 ? -1 : 1),
        lambda: turned ? 0.12 : 0.2,
      });
      passes++;
    }
  } else {
    // Older sheets break into a finer stone; combed grounds are finer still.
    const fine = Math.max(0.64, 1 - age * 0.06);
    stone(ops, inks.length, rng, fine, family !== "battal");
    if (family !== "battal") {
      // Gel-git: a stylus drawn across and back on lines 3 cm apart, then
      // up and down on lines 2 to 3 cm apart, drawing the stone into
      // stripes.
      const across = 0.12 + (seed % 3) * 0.01;
      const down = 0.08 + ((seed >>> 4) % 4) * 0.01;
      ops.push({
        kind: "comb",
        axis: 0,
        z: 0.26,
        lambda: across * 0.3,
        pitch: across,
        offset: rng() * across,
        alternate: true,
      });
      ops.push({
        kind: "comb",
        axis: 1,
        z: 0.3,
        lambda: down * 0.3,
        pitch: down,
        offset: rng() * down,
        alternate: true,
      });
      passes += 2;
      pitch = down;
    }
    if (family === "chevron") {
      // A comb drawn across and back, offset: the stripes fold into Vs.
      const vee = 0.07 + rng() * 0.02;
      ops.push({
        kind: "comb",
        axis: 0,
        z: 0.045,
        lambda: vee * 0.7,
        pitch: vee,
        offset: rng() * vee,
        alternate: true,
      });
      passes++;
      pitch = Math.min(pitch ?? vee, vee);
    }
    if (family === "nonpareil" || family === "bouquet") {
      // The nonpareil comb, pulled once across the stripes.
      ops.push({
        kind: "comb",
        axis: 0,
        z: fineComb * 0.9,
        lambda: fineComb * 0.3,
        pitch: fineComb,
        offset: rng() * fineComb,
        alternate: false,
      });
      passes++;
      pitch = fineComb;
    }
    if (family === "bouquet") {
      // A wide comb drawn down with a swing from side to side, gently, so
      // every arch is carried into a fan and none folds over.
      const wide = 0.09 + rng() * 0.03;
      ops.push({
        kind: "serpentine",
        axis: 1,
        z: 0.07,
        lambda: 0.05,
        pitch: wide,
        offset: rng() * wide,
        amp: 0.03,
        period: 0.28 + rng() * 0.06,
      });
      passes++;
    }
  }

  const drops = ops.reduce((n, op) => n + (op.kind === "drop" ? 1 : 0), 0);
  return {
    index,
    slug: source.slug,
    name: source.name,
    status: source.status,
    year,
    featured,
    stack,
    age,
    family,
    paper,
    inks,
    ops,
    drops,
    passes,
    pitch: pitch === null ? null : Math.round(pitch * MM_PER_UNIT),
    key: (seed >>> 0).toString(36),
  };
}

export function sheetsFor(sources: readonly SheetSource[]): Sheet[] {
  const latest = latestYear(sources);
  return sources.map((s, i) => sheetFor(s, i, latest));
}

/** Two-digit sample numbers: 0 → "01". */
export const sampleNo = (index: number) => String(index + 1).padStart(2, "0");

/** The pattern's trade name. */
export const patternName = (s: Pick<Sheet, "family">) =>
  FAMILIES[s.family].name;

/** "112 drops, 2 rakes, comb at 9 mm": what went into the bath. */
export function recipeLine(
  s: Pick<Sheet, "drops" | "passes" | "pitch" | "family">
) {
  const parts = [`${s.drops} drops`];
  if (s.passes > 0) {
    const what =
      s.family === "suminagashi" || s.family === "nest" ? "stirs" : "rakes";
    parts.push(`${s.passes} ${s.passes === 1 ? what.slice(0, -1) : what}`);
  }
  if (s.pitch !== null) parts.push(`tines at ${s.pitch} mm`);
  return parts.join(", ");
}

/** The marbler's note that explains a sheet from its project. */
export function noteOf(s: Sheet): string {
  const status = STATUS_READING[s.status] ?? STATUS_READING.archived ?? "";
  const tools =
    s.stack === 0
      ? "No tools named, so the coarsest comb."
      : `${s.stack} ${s.stack === 1 ? "tool" : "tools"} named${s.pitch !== null ? `, so tines at ${s.pitch} mm` : ""}.`;
  const age =
    s.age === 0
      ? "The newest in the book: a broad stone."
      : `${s.age} ${s.age === 1 ? "year" : "years"} before the newest: the stone thrown finer.`;
  const feature = s.featured ? " Featured: carried one step further." : "";
  return `${status} ${tools} ${age}${feature}`;
}
