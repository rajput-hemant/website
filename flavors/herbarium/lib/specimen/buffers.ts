import {
  bladePoint,
  bladeU,
  stemFrame,
  type Blade,
  type MarkTone,
  type Specimen,
  type Tone,
} from "./grow";
import { addScaled, cross, normalize, scale, sub, type Vec3 } from "./vec";

/**
 * The specimen as flat vertex arrays, built once per specimen. Every vertex
 * carries where it ends up (`position`), where it grows from (`origin`) and
 * when (`span`, two numbers in 0..1 of the whole growth), so one uniform in
 * the vertex shader grows the plant: a vertex sits at its origin until its
 * span starts and reaches its position as it ends. No three.js here.
 */
export type GrowthBuffers = {
  position: Float32Array;
  origin: Float32Array;
  span: Float32Array;
  /**
   * Which colour slot: lines 0 ink, 1 soft, 2 accent, 3 the seed coat
   * (fades); blades 0 leaf, 1 dried, 2 bloom. Plus {@link SWAY} on parts
   * that flutter (blades, their outlines, flowers and seed heads); stems
   * never do, or their pieces would part.
   */
  tone: Float32Array;
  vertices: number;
};

export type MeshBuffers = GrowthBuffers & {
  normal: Float32Array;
  index: Uint32Array;
};

/**
 * A blade's fills also know where on the blade each vertex is: along the
 * midrib (0 at the base, 1 at the tip), across it (-1 to 1), and how many
 * pairs of side veins the blade has. The shader raises the midrib and the
 * veins from these, so the pressed leaf has relief under a raking light.
 */
export type BladeBuffers = MeshBuffers & { leaf: Float32Array };

export type SpecimenBuffers = {
  /** Roots, fine stems, blade outlines, veins and marks: `LineSegments`. */
  lines: GrowthBuffers;
  /** Translucent leaf and petal fills. */
  blades: BladeBuffers;
  /** The inked main stems, as thin tubes. */
  tubes: MeshBuffers;
};

const LINE_TONE: Record<MarkTone | "vein", number> = {
  ink: 0,
  soft: 1,
  vein: 1,
  accent: 2,
  seed: 3,
};
const BLADE_TONE: Record<Tone, number> = { leaf: 0, dried: 1, bloom: 2 };

/** Added to a tone for a part that flutters in the stir. */
export const SWAY = 8;

/**
 * Midrib steps per blade in the live scene: enough that the margin is a
 * curve and not a polygon even under the hand lens at x6.
 */
export const BLADE_STEPS = 24;
/** Sides of a stem tube: enough for an inked line a few pixels wide. */
const RADIAL = 5;
/**
 * How far each tube runs past its own ends, in its radius: pieces of a stem
 * overlap at every joint, so no hairline gap opens where they meet, even
 * under the hand lens at x6.
 */
const OVERLAP = 0.9;

function writer(withNormals: boolean) {
  const position: number[] = [];
  const origin: number[] = [];
  const span: number[] = [];
  const tone: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  const vertex = (
    p: Vec3,
    o: Vec3,
    t0: number,
    t1: number,
    k: number,
    n?: Vec3
  ) => {
    position.push(p.x, p.y, p.z);
    origin.push(o.x, o.y, o.z);
    span.push(t0, t1);
    tone.push(k);
    if (withNormals && n) normal.push(n.x, n.y, n.z);
    return tone.length - 1;
  };
  const done = (): MeshBuffers => ({
    position: Float32Array.from(position),
    origin: Float32Array.from(origin),
    span: Float32Array.from(span),
    tone: Float32Array.from(tone),
    normal: Float32Array.from(normal),
    index: Uint32Array.from(index),
    vertices: tone.length,
  });
  return { vertex, index, done };
}

function bladeEdges(blade: Blade) {
  const left: Vec3[] = [];
  const right: Vec3[] = [];
  const mid: Vec3[] = [];
  for (let i = 0; i <= BLADE_STEPS; i++) {
    const u = bladeU(i, BLADE_STEPS);
    left.push(bladePoint(blade, u, -1));
    right.push(bladePoint(blade, u, 1));
    mid.push(bladePoint(blade, u, 0));
  }
  return { left, right, mid };
}

export function buildBuffers(specimen: Specimen): SpecimenBuffers {
  const lines = writer(false);
  const blades = writer(true);
  const tubes = writer(true);
  const leaf: number[] = [];

  const segment = (
    a: Vec3,
    b: Vec3,
    o: Vec3,
    t0: number,
    t1: number,
    k: number
  ) => {
    lines.vertex(a, o, t0, t1, k);
    lines.vertex(b, o, t0, t1, k);
  };
  const polyline = (
    points: Vec3[],
    o: Vec3,
    t0: number,
    t1: number,
    k: number
  ) => {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      if (a && b) segment(a, b, o, t0, t1, k);
    }
  };

  for (const s of specimen.stems) {
    if (s.order < 0 || s.order > 1) {
      // The start stays put; the end runs out from it as the piece grows.
      lines.vertex(s.a, s.a, s.t0, s.t1, 0);
      lines.vertex(s.b, s.a, s.t0, s.t1, 0);
      continue;
    }
    const { e1, e2 } = stemFrame(s);
    const axis = normalize(sub(s.b, s.a));
    const a0 = addScaled(s.a, axis, -s.r0 * OVERLAP);
    const b0 = addScaled(s.b, axis, s.r1 * OVERLAP);
    const ring: number[] = [];
    for (let j = 0; j < RADIAL; j++) {
      const a = (j / RADIAL) * Math.PI * 2;
      const n = normalize(addScaled(scale(e1, Math.cos(a)), e2, Math.sin(a)));
      const start = addScaled(a0, n, s.r0);
      const end = addScaled(b0, n, s.r1);
      ring.push(
        tubes.vertex(start, start, s.t0, s.t1, 0, n),
        tubes.vertex(end, start, s.t0, s.t1, 0, n)
      );
    }
    for (let j = 0; j < RADIAL; j++) {
      const a0 = ring[j * 2] ?? 0;
      const a1 = ring[j * 2 + 1] ?? 0;
      const b0 = ring[((j + 1) % RADIAL) * 2] ?? 0;
      const b1 = ring[((j + 1) % RADIAL) * 2 + 1] ?? 0;
      tubes.index.push(a0, b0, a1, b0, b1, a1);
    }
  }

  for (const blade of specimen.blades) {
    const { left, right, mid } = bladeEdges(blade);
    const n = normalize(cross(blade.side, blade.dir));
    const k = BLADE_TONE[blade.tone] + SWAY;
    // Petals have no veins: a flat relief but for a faint midline.
    const veins = blade.shape === "petal" ? 0 : blade.veins;
    const l: number[] = [];
    const r: number[] = [];
    for (let i = 0; i <= BLADE_STEPS; i++) {
      const pl = left[i];
      const pr = right[i];
      if (!pl || !pr) continue;
      const u = bladeU(i, BLADE_STEPS);
      l.push(blades.vertex(pl, blade.base, blade.t0, blade.t1, k, n));
      r.push(blades.vertex(pr, blade.base, blade.t0, blade.t1, k, n));
      leaf.push(u, -1, veins, u, 1, veins);
    }
    for (let i = 0; i < l.length - 1; i++) {
      const l0 = l[i] ?? 0;
      const l1 = l[i + 1] ?? 0;
      const r0 = r[i] ?? 0;
      const r1 = r[i + 1] ?? 0;
      blades.index.push(l0, r0, l1, r0, r1, l1);
    }
    polyline(left, blade.base, blade.t0, blade.t1, SWAY);
    polyline(right, blade.base, blade.t0, blade.t1, SWAY);
    polyline(mid, blade.base, blade.t0, blade.t1, 1 + SWAY);
    if (blade.shape !== "petal") {
      for (let v = 1; v <= blade.veins; v++) {
        const u = (v / (blade.veins + 1)) * 0.82 + 0.06;
        const reach = Math.min(1, u + 0.16);
        const from = bladePoint(blade, u, 0);
        segment(
          from,
          bladePoint(blade, reach, -0.82),
          blade.base,
          blade.t0,
          blade.t1,
          1 + SWAY
        );
        segment(
          from,
          bladePoint(blade, reach, 0.82),
          blade.base,
          blade.t0,
          blade.t1,
          1 + SWAY
        );
      }
    }
  }

  for (const m of specimen.marks) {
    polyline(m.points, m.anchor, m.t0, m.t1, LINE_TONE[m.tone] + SWAY);
  }

  const built = lines.done();
  return {
    lines: {
      position: built.position,
      origin: built.origin,
      span: built.span,
      tone: built.tone,
      vertices: built.vertices,
    },
    blades: { ...blades.done(), leaf: Float32Array.from(leaf) },
    tubes: tubes.done(),
  };
}
