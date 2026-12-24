import type { ProjectStatus } from "@/lib/data/types";

import { createRng, hashString } from "./random";
import {
  addScaled,
  basis,
  cross,
  normalize,
  sub,
  tilt,
  UP,
  vec,
  type Vec3,
} from "./vec";

/**
 * The specimen generator: a seeded turtle that grows one plant per project,
 * the same plant every time for the same slug. It runs once per specimen
 * (never per frame); the 3D scene and the static SVG plate both draw what it
 * returns, so the poster and the live scene show one plant.
 */

/** What a project's status looks like on the sheet. */
export type Phenology = "flowering" | "leafing" | "seedling" | "seeding";
export type Habit = "erect" | "opposite" | "rosette";
export type LeafShape = "lanceolate" | "ovate" | "elliptic";
export type BladeShape = LeafShape | "petal" | "round";

export const phenologyOf: Record<ProjectStatus, Phenology> = {
  active: "flowering",
  maintained: "leafing",
  wip: "seedling",
  archived: "seeding",
};

const HABITS: readonly [Habit, ...Habit[]] = ["erect", "opposite", "rosette"];
const SHAPES: readonly [LeafShape, ...LeafShape[]] = [
  "lanceolate",
  "ovate",
  "elliptic",
];
const PHENOLOGIES: readonly [Phenology, ...Phenology[]] = [
  "flowering",
  "leafing",
  "seedling",
  "seeding",
];

const pick = <T>(list: readonly [T, ...T[]], i: number): T =>
  list[Math.abs(i) % list.length] ?? list[0];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Height a plant adds per season of growth, in scene units: the plate's scale bar. */
export const SEASON = 0.42;
export const MAX_AGE = 8;
/** A seedling's season: its scale bar is honest to its slower growth. */
const SEEDLING_SEASON = 0.08;

export type GrowthParams = {
  /** From the slug: the same plant every time. */
  seed: number;
  /** Seasons since the project was first collected (its year), 1 to 8. */
  age: number;
  /** Nodes on the main axis: three plus one per technology in the stack. */
  nodes: number;
  /** Orders of branching: none for a seedling, more for older plants. */
  orders: number;
  phenology: Phenology;
  habit: Habit;
  leaf: LeafShape;
};

export type GrowthInput = {
  slug: string;
  year: number | null;
  stack: readonly string[];
  status: ProjectStatus;
};

/**
 * A project's real data as growth: its age (seasons since its year), its
 * stack (nodes on the main axis) and its status (the phenology). The habit
 * and leaf shape come from the slug's hash, so each project keeps its own.
 */
export function growthParams(
  input: GrowthInput,
  thisYear: number
): GrowthParams {
  const seed = hashString(input.slug);
  // A missing or malformed year (CMS data is not checked at runtime) counts as this season.
  const year =
    input.year !== null && Number.isFinite(input.year) ? input.year : thisYear;
  const age = clamp(Math.round(thisYear - year) + 1, 1, MAX_AGE);
  // So does a status this edition does not know: it is kept in leaf.
  const phenology = Object.hasOwn(phenologyOf, input.status)
    ? phenologyOf[input.status]
    : "leafing";
  return {
    seed,
    age,
    nodes: clamp(3 + input.stack.length, 4, 11),
    orders: phenology === "seedling" ? 0 : age >= 4 ? 2 : 1,
    phenology,
    habit: pick(HABITS, seed),
    leaf: pick(SHAPES, seed >>> 3),
  };
}

/** The board a slot carries: growth parameters, never recomputed from dates in the browser. */
export function encodeGrowth(p: GrowthParams): string {
  return [
    "g1",
    p.seed.toString(36),
    p.age,
    p.nodes,
    p.orders,
    PHENOLOGIES.indexOf(p.phenology),
    HABITS.indexOf(p.habit),
    SHAPES.indexOf(p.leaf),
  ].join(".");
}

export function decodeGrowth(board: string | null): GrowthParams | null {
  if (!board) return null;
  const parts = board.split(".");
  if (parts.length !== 8 || parts[0] !== "g1") return null;
  const seed = Number.parseInt(parts[1] ?? "", 36);
  const [age, nodes, orders, phenology, habit, leaf] = parts
    .slice(2)
    .map((part) => Number.parseInt(part, 10));
  if (
    !Number.isFinite(seed) ||
    age === undefined ||
    nodes === undefined ||
    orders === undefined ||
    phenology === undefined ||
    habit === undefined ||
    leaf === undefined ||
    [age, nodes, orders, phenology, habit, leaf].some(
      (n) => !Number.isInteger(n) || n < 0
    )
  ) {
    return null;
  }
  const phen = PHENOLOGIES[phenology];
  const hab = HABITS[habit];
  const shape = SHAPES[leaf];
  if (!phen || !hab || !shape) return null;
  return {
    seed,
    age: clamp(age, 1, MAX_AGE),
    nodes: clamp(nodes, 2, 11),
    orders: clamp(orders, 0, 2),
    phenology: phen,
    habit: hab,
    leaf: shape,
  };
}

export type Tone = "leaf" | "dried" | "bloom";
export type MarkTone = "ink" | "soft" | "accent" | "seed";

/** One piece of stem or root, from `a` to `b`, growing over `t0..t1` (0..1 of the whole growth). */
export type Stem = {
  a: Vec3;
  b: Vec3;
  r0: number;
  r1: number;
  t0: number;
  t1: number;
  /** 0 the main axis, 1 and 2 branches; roots are -1. */
  order: number;
};

/** A leaf, cotyledon or petal: a flat blade that unfolds from its base. */
export type Blade = {
  base: Vec3;
  dir: Vec3;
  side: Vec3;
  length: number;
  width: number;
  /** How far the tip arches down, as a share of the length. */
  droop: number;
  shape: BladeShape;
  tone: Tone;
  /** Pairs of lateral veins. */
  veins: number;
  t0: number;
  t1: number;
};

/** A fine line (seed coat, pappus, stamen) that grows out of `anchor`. */
export type Mark = {
  points: Vec3[];
  anchor: Vec3;
  tone: MarkTone;
  t0: number;
  t1: number;
};

export type Specimen = {
  params: GrowthParams;
  stems: Stem[];
  blades: Blade[];
  marks: Mark[];
  /** The shoot's height, in scene units. */
  height: number;
  /** Scene units per season: the scale bar. */
  season: number;
};

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
/** A full-size leaf's length, as a share of the plant's height. */
const LEAF = 0.3;
/** Past this many blades a plant stops leafing: a sheet, not a thicket. */
const MAX_BLADES = 64;
const DOWN = vec(0, -1, 0);
const TOWARD = vec(0, 0, 1);
/** How much depth a pressed part keeps: the rest is folded into the sheet's plane. */
const PRESS = 0.3;

/**
 * A direction as a collector presses it: its depth (z) folded sideways into
 * the plane of the sheet, so leaves and branches fan out flat to the viewer
 * the way they lie on a mounted specimen, instead of pointing at it edge on.
 * Keeps a little depth so the plant still turns in the jar.
 */
export function press(d: Vec3): Vec3 {
  const side = d.x >= 0 ? 1 : -1;
  const x = side * Math.sqrt(d.x * d.x + d.z * d.z * (1 - PRESS * PRESS));
  return normalize(vec(x, d.y, d.z * PRESS));
}

/** Half-width of a blade at `u` (0 base, 1 tip), as a share of its full width. */
export function bladeWidth(shape: BladeShape, u: number): number {
  const s = Math.sin(Math.PI * clamp(u, 0, 1));
  switch (shape) {
    case "lanceolate":
      return Math.pow(s, 0.9) * (1 - 0.35 * u);
    case "ovate":
      return Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.7));
    case "elliptic":
      return s;
    case "petal":
      return Math.pow(Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.8)), 0.8);
    case "round":
      return Math.sqrt(Math.max(0, 1 - Math.pow(2 * u - 1, 2)));
  }
}

/**
 * Where step `i` of `steps` falls along a blade (0 base, 1 tip): closer
 * together at both ends, where the margin turns fastest, so the base runs
 * round into the petiole and the tip comes to its point in a curve, with
 * no straight cut and no corner even under the hand lens.
 */
export function bladeU(i: number, steps: number): number {
  return (1 - Math.cos((Math.PI * i) / steps)) / 2;
}

/** A point on a blade: along its midrib at `u`, `edge` -1..1 across it. */
export function bladePoint(blade: Blade, u: number, edge: number): Vec3 {
  const along = addScaled(blade.base, blade.dir, u * blade.length);
  const arched = addScaled(along, DOWN, blade.droop * u * u * blade.length);
  return addScaled(
    arched,
    blade.side,
    (edge * blade.width * bladeWidth(blade.shape, u)) / 2
  );
}

type Axis = {
  from: Vec3;
  dir: Vec3;
  length: number;
  nodes: number;
  order: number;
  t: number;
  radius: number;
  speed: number;
  leafScale: number;
  azimuth: number;
  /** A rosette's scape carries bracts, not leaves. */
  bracts: boolean;
};

/** Grows the plant a project's parameters describe. Deterministic for equal params. */
export function growSpecimen(params: GrowthParams): Specimen {
  const rng = createRng(params.seed);
  const stems: Stem[] = [];
  const blades: Blade[] = [];
  const marks: Mark[] = [];
  const seedling = params.phenology === "seedling";
  const seeding = params.phenology === "seeding";
  // A seedling is still establishing: it puts on height slowly.
  const season = seedling ? SEEDLING_SEASON : SEASON;
  const height = (seedling ? 0.42 : 0.5) + season * params.age;
  /** Raw time is path length; leaves unfold over this much of it. */
  const unfold = 0.24 * height;
  const shootStart = 0.3 * height;

  const blade = (
    node: Vec3,
    raw: Vec3,
    size: number,
    shape: BladeShape,
    tone: Tone,
    t: number,
    droop: number
  ) => {
    // The blade lies face up on the sheet: its width runs across the plane.
    const dir = press(raw);
    const side = normalize(
      cross(dir, Math.abs(dir.z) > 0.98 ? vec(1, 0, 0) : TOWARD)
    );
    const length = height * LEAF * size;
    const aspect =
      shape === "lanceolate"
        ? 0.26
        : shape === "ovate"
          ? 0.5
          : shape === "elliptic"
            ? 0.38
            : shape === "round"
              ? 0.62
              : 0.62;
    blades.push({
      base: addScaled(node, dir, length * 0.08),
      dir,
      side,
      length,
      width: length * aspect * (tone === "dried" ? 0.72 : 1),
      droop,
      shape,
      tone,
      veins: shape === "petal" || shape === "round" ? 1 : 4,
      t0: t,
      t1: t + unfold * (0.6 + 0.4 * size),
    });
  };

  const leafAt = (
    node: Vec3,
    axisDir: Vec3,
    azimuth: number,
    size: number,
    t: number,
    rel: number
  ) => {
    if (blades.length >= MAX_BLADES) return;
    if (seeding && rel > 0.62 && !rng.chance(0.25)) return;
    const elevation = rng.range(0.5, 0.95);
    const dir = tilt(axisDir, Math.PI / 2 - elevation + 0.35, azimuth);
    const dried = seeding && rng.chance(0.7);
    blade(
      node,
      dir,
      size * rng.range(0.85, 1.1),
      params.leaf,
      dried ? "dried" : "leaf",
      t + rng.range(0, 0.04) * height,
      dried ? rng.range(0.35, 0.6) : rng.range(0.08, 0.3)
    );
  };

  const flower = (at: Vec3, dir: Vec3, size: number, t: number) => {
    const petals = params.seed % 2 === 0 ? 5 : 4;
    const turn = rng.next() * Math.PI;
    // Pressed face up, as flowers are mounted: the corolla a flat star.
    for (let j = 0; j < petals; j++) {
      const a = turn + (j / petals) * Math.PI * 2;
      const petalDir = vec(Math.cos(a), Math.sin(a), 0.2);
      blade(at, petalDir, size * 0.62, "petal", "bloom", t + j * 0.004, 0);
    }
    for (let j = 0; j < 5; j++) {
      const stamen = tilt(dir, 0.35, turn + j * 1.3);
      const tip = addScaled(at, stamen, height * LEAF * size * 0.4);
      marks.push({
        points: [at, tip],
        anchor: at,
        tone: "ink",
        t0: t + unfold * 0.3,
        t1: t + unfold,
      });
    }
  };

  /** A shoot tip still unfolding: two young leaves folded towards the axis. */
  const bud = (at: Vec3, dir: Vec3, size: number, t: number) => {
    const turn = rng.next() * Math.PI;
    for (const side of [0, Math.PI]) {
      blade(
        at,
        tilt(dir, 0.32, turn + side),
        size * 0.42,
        params.leaf,
        "leaf",
        t,
        0.04
      );
    }
  };

  const seedhead = (at: Vec3, dir: Vec3, size: number, t: number) => {
    const rays = 13 + (params.seed % 7);
    const reach = height * 0.07 * size;
    for (let j = 0; j < rays; j++) {
      const z = 1 - (j + 0.5) / rays;
      const rayDir = tilt(dir, Math.acos(z) * 1.1, j * GOLDEN);
      const end = addScaled(at, rayDir, reach);
      const t0 = t + (j / rays) * unfold * 0.3;
      marks.push({
        points: [at, end],
        anchor: at,
        tone: "soft",
        t0,
        t1: t0 + unfold,
      });
      for (let k = -1; k <= 1; k++) {
        marks.push({
          points: [
            end,
            addScaled(end, tilt(rayDir, 0.45, k * 2.1), reach * 0.28),
          ],
          anchor: at,
          tone: "soft",
          t0,
          t1: t0 + unfold,
        });
      }
    }
  };

  const apex = (
    at: Vec3,
    dir: Vec3,
    order: number,
    t: number,
    umbel: boolean
  ) => {
    const size = order === 0 ? 0.55 : 0.42;
    if (params.phenology === "flowering") {
      if (umbel) {
        const rays = 5;
        for (let j = 0; j < rays; j++) {
          const rayDir = tilt(
            dir,
            0.55,
            (j / rays) * Math.PI * 2 + rng.next() * 0.3
          );
          const end = addScaled(at, rayDir, height * 0.06);
          stems.push({
            a: at,
            b: end,
            r0: 0.004,
            r1: 0.003,
            t0: t,
            t1: t + 0.06 * height,
            order: 2,
          });
          flower(end, rayDir, size * 0.7, t + 0.06 * height);
        }
      } else {
        flower(at, dir, size, t);
      }
    } else if (seeding) {
      seedhead(at, dir, umbel ? 1.3 : size * 1.6, t);
    } else if (seedling) {
      for (const side of [0, Math.PI]) {
        blade(
          at,
          tilt(dir, 0.45, side + 0.4),
          0.3,
          params.leaf,
          "leaf",
          t,
          0.02
        );
      }
    } else if (order === 0) {
      bud(at, dir, size, t);
    }
  };

  const grow = (axis: Axis) => {
    let p = axis.from;
    let d = axis.dir;
    let t = axis.t;
    let azimuth = axis.azimuth;
    const n = axis.nodes;
    // A seedling's first internode is its hypocotyl: long, under the cotyledons.
    const weights = Array.from({ length: n }, (_, i) =>
      seedling ? (i === 0 ? 1.5 : 1) : 1 - (0.4 * i) / n
    );
    const total = weights.reduce((sum, w) => sum + w, 0);
    let travelled = 0;
    for (let i = 0; i < n; i++) {
      const internode = ((weights[i] ?? 1) / total) * axis.length;
      const steps = 3;
      for (let k = 0; k < steps; k++) {
        const wander = vec(rng.signed(), rng.signed() * 0.3, rng.signed());
        d = normalize(
          addScaled(
            addScaled(d, UP, axis.order > 0 ? 0.08 : 0.035),
            wander,
            0.05
          )
        );
        const step = internode / steps;
        const q = addScaled(p, d, step);
        const f0 = travelled / axis.length;
        const f1 = (travelled + step) / axis.length;
        stems.push({
          a: p,
          b: q,
          r0: axis.radius * (1 - 0.62 * f0),
          r1: axis.radius * (1 - 0.62 * f1),
          t0: t,
          t1: t + step / axis.speed,
          order: axis.order,
        });
        p = q;
        t += step / axis.speed;
        travelled += step;
      }
      const rel = (i + 1) / n;
      const size = axis.leafScale * (1 - 0.5 * rel) * (i === 0 ? 0.8 : 1);
      if (axis.bracts) {
        if (i % 2 === 1 && rel < 0.9) {
          leafAt(p, d, azimuth, size * 0.4, t, rel);
          azimuth += GOLDEN;
        }
        continue;
      }
      if (seedling) {
        if (i === 0) {
          for (const side of [0, Math.PI]) {
            blade(
              p,
              tilt(d, 1.25, azimuth + side),
              1.1,
              "round",
              "leaf",
              t,
              0.14
            );
          }
        } else {
          // The first true leaves: a pair, smaller than the cotyledons below.
          leafAt(p, d, azimuth, 0.85, t, rel);
          leafAt(p, d, azimuth + Math.PI, 0.78, t, rel);
        }
        azimuth += Math.PI / 2;
        continue;
      }
      const opposite = params.habit === "opposite";
      const sides = opposite ? [azimuth, azimuth + Math.PI] : [azimuth];
      for (const side of sides) leafAt(p, d, side, size, t, rel);
      const canBranch =
        axis.order < params.orders && i >= 1 && i < n - 1 && rel < 0.82;
      const branchHere = opposite
        ? i % 2 === 1 && rng.chance(axis.order === 0 ? 0.6 : 0.25)
        : rng.chance(axis.order === 0 ? 0.62 : 0.32);
      if (canBranch && branchHere) {
        // Only the main axis branches in pairs; a branch's own branches alternate.
        const from = axis.order === 0 ? sides : [sides[0] ?? azimuth];
        for (const side of from) {
          grow({
            from: p,
            dir: press(
              tilt(d, rng.range(0.62, 0.95), side + rng.signed() * 0.2)
            ),
            length: (axis.length - travelled) * rng.range(0.55, 0.78),
            nodes: Math.max(2, Math.round((n - i) * 0.7)),
            order: axis.order + 1,
            t: t + 0.05 * height,
            radius: axis.radius * (1 - 0.62 * (travelled / axis.length)) * 0.62,
            speed: axis.speed * 0.85,
            leafScale: axis.leafScale * 0.72,
            azimuth: side + Math.PI / 2,
            bracts: false,
          });
        }
      }
      azimuth += opposite ? Math.PI / 2 : GOLDEN;
    }
    apex(p, d, axis.order, t, axis.bracts);
  };

  // The seed coat: drawn from the start, the first thing on the sheet; the
  // scene lets it fade once the shoot is up (tone "seed").
  const seedR = 0.016 * height;
  const coat: Vec3[] = [];
  for (let j = 0; j <= 18; j++) {
    const a = (j / 18) * Math.PI * 2;
    coat.push(
      vec(Math.cos(a) * seedR, Math.sin(a) * seedR * 0.62 - seedR * 0.4, 0)
    );
  }
  marks.push({
    points: coat,
    anchor: vec(0, 0, 0),
    tone: "seed",
    t0: -2,
    t1: -1,
  });

  // The root: the radicle first, then a few laterals, so growth starts below the collar.
  const rootLength = height * (seedling ? 0.38 : 0.24);
  const rootTime = shootStart * 1.6;
  let rp = vec(0, 0, 0);
  let rd = DOWN;
  const taproot: { p: Vec3; d: Vec3; t: number }[] = [];
  const rootSteps = 6;
  for (let k = 0; k < rootSteps; k++) {
    rd = normalize(addScaled(rd, vec(rng.signed(), 0, rng.signed()), 0.18));
    const q = addScaled(rp, rd, rootLength / rootSteps);
    const t0 = (k / rootSteps) * rootTime;
    stems.push({
      a: rp,
      b: q,
      r0: 0.004,
      r1: 0.003,
      t0,
      t1: t0 + rootTime / rootSteps,
      order: -1,
    });
    taproot.push({ p: q, d: rd, t: t0 + rootTime / rootSteps });
    rp = q;
  }
  const laterals = 3 + (params.seed % 3);
  for (let j = 0; j < laterals; j++) {
    const from = taproot[1 + ((j * 7) % (rootSteps - 2))];
    if (!from) continue;
    let lp = from.p;
    let ld = tilt(DOWN, rng.range(0.8, 1.2), rng.next() * Math.PI * 2);
    const reach = rootLength * rng.range(0.3, 0.55);
    for (let k = 0; k < 3; k++) {
      ld = normalize(
        addScaled(
          addScaled(ld, DOWN, 0.15),
          vec(rng.signed(), 0, rng.signed()),
          0.2
        )
      );
      const q = addScaled(lp, ld, reach / 3);
      const t0 = from.t + (k * rootTime) / 8;
      stems.push({
        a: lp,
        b: q,
        r0: 0.002,
        r1: 0.0015,
        t0,
        t1: t0 + rootTime / 8,
        order: -1,
      });
      lp = q;
    }
  }

  const baseRadius = 0.006 + 0.002 * Math.sqrt(params.age);
  if (params.habit === "rosette" && !seedling) {
    const count = params.nodes + 2;
    for (let j = 0; j < count; j++) {
      // Pressed, a rosette fans out across the sheet: the golden ratio
      // spreads the leaves round the fan without two landing together.
      const fan = ((j * GOLDEN) / (Math.PI * 2)) % 1;
      const lean = (fan * 2 - 1) * 1.38;
      const dir = vec(Math.sin(lean), Math.cos(lean), rng.signed() * 0.12);
      const dried = seeding && rng.chance(0.75);
      blade(
        vec(0, 0.01 * height, 0),
        dir,
        rng.range(1.15, 1.45),
        params.leaf,
        dried ? "dried" : "leaf",
        shootStart + j * 0.025 * height,
        dried ? 0.55 : rng.range(0.2, 0.42)
      );
    }
    const scapes = 1 + params.orders;
    for (let j = 0; j < scapes; j++) {
      grow({
        from: vec(0, 0.01 * height, 0),
        dir: press(
          tilt(UP, j === 0 ? 0.06 : rng.range(0.18, 0.32), j * 2.4 + 0.5)
        ),
        length: height * (j === 0 ? 1 : rng.range(0.62, 0.82)),
        nodes: Math.max(3, params.nodes - 2),
        order: 0,
        t: shootStart + 0.15 * height + j * 0.1 * height,
        radius: baseRadius * 0.7,
        speed: 1,
        leafScale: 0.9,
        azimuth: j,
        bracts: true,
      });
    }
  } else {
    grow({
      from: vec(0, 0, 0),
      dir: UP,
      length: height,
      // Pairs fill a node twice over: an opposite plant gets fewer, longer internodes.
      nodes: seedling
        ? 2
        : params.habit === "opposite"
          ? Math.max(3, Math.round(params.nodes * 0.62))
          : params.nodes,
      order: 0,
      t: shootStart,
      radius: seedling ? baseRadius * 0.6 : baseRadius,
      speed: 1,
      leafScale: 1,
      azimuth: (params.seed % 360) * (Math.PI / 180),
      bracts: false,
    });
  }

  // Normalise raw time to 0..1 of the whole growth.
  let end = 0;
  for (const s of stems) end = Math.max(end, s.t1);
  for (const b of blades) end = Math.max(end, b.t1);
  for (const m of marks) end = Math.max(end, m.t1);
  const norm = (v: number) => v / end;
  return {
    params,
    stems: stems.map((s) => ({ ...s, t0: norm(s.t0), t1: norm(s.t1) })),
    blades: blades.map((b) => ({ ...b, t0: norm(b.t0), t1: norm(b.t1) })),
    marks: marks.map((m) => ({ ...m, t0: norm(m.t0), t1: norm(m.t1) })),
    height,
    season,
  };
}

/** Unit vectors across a stem piece, for its tube. */
export const stemFrame = (stem: Stem) => basis(normalize(sub(stem.b, stem.a)));

export type { Vec3 };
