import type {
  BladeBuffers,
  GrowthBuffers,
  MeshBuffers,
  SpecimenBuffers,
} from "./buffers";
import { decodeGrowth, type Specimen } from "./grow";
import { restYaw, silhouette, VIEW } from "./plate";

/**
 * The bed: every specimen of the collection grown side by side in one row,
 * drawn by the live scene in three draw calls (lines, blades, tubes) for the
 * whole bed. Each plant's buffers are merged into one set with a `plant`
 * index per vertex, so wilting, placing and growing them is a uniform
 * write. No three.js here.
 */

/** The most plants one bed draws (the shader's uniform arrays). */
export const BED_MAX = 24;
/** Scene units between neighbouring plants' stems. */
export const BED_SPACING = 1.35;

export type BedPlant = { slug: string; board: string };

const BED = "bed";

/** The slot's board for a bed: `bed|slug~g1....|slug~g1....`. */
export function encodeBed(plants: readonly BedPlant[]): string {
  return [BED, ...plants.map((p) => `${p.slug}~${p.board}`)].join("|");
}

export const isBedBoard = (board: string | null): board is string =>
  board?.startsWith(`${BED}|`) ?? false;

/** The plants of a bed board, in order; any that do not decode are left out. */
export function decodeBed(board: string): BedPlant[] {
  if (!isBedBoard(board)) return [];
  return board
    .split("|")
    .slice(1)
    .flatMap((part) => {
      const cut = part.indexOf("~");
      const slug = part.slice(0, cut);
      const growth = part.slice(cut + 1);
      return cut > 0 && decodeGrowth(growth) ? [{ slug, board: growth }] : [];
    })
    .slice(0, BED_MAX);
}

/** Where each plant stands along the row, centred on 0. */
export function bedPositions(count: number): number[] {
  const width = (count - 1) * BED_SPACING;
  return Array.from({ length: count }, (_, i) => i * BED_SPACING - width / 2);
}

export type BedBuffers = {
  lines: GrowthBuffers & { plant: Float32Array };
  blades: BladeBuffers & { plant: Float32Array };
  tubes: MeshBuffers & { plant: Float32Array };
};

/** Turns plant-space x and z by `yaw`, in place: each plant shows its best side. */
function turn(data: Float32Array, yaw: number) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  for (let i = 0; i < data.length; i += 3) {
    const x = data[i] ?? 0;
    const z = data[i + 2] ?? 0;
    data[i] = c * x + s * z;
    data[i + 2] = -s * x + c * z;
  }
}

function mergeGrowth(parts: readonly GrowthBuffers[], yaws: readonly number[]) {
  const vertices = parts.reduce((sum, p) => sum + p.vertices, 0);
  const position = new Float32Array(vertices * 3);
  const origin = new Float32Array(vertices * 3);
  const span = new Float32Array(vertices * 2);
  const tone = new Float32Array(vertices);
  const plant = new Float32Array(vertices);
  let at = 0;
  parts.forEach((p, i) => {
    const pos = p.position.slice();
    const org = p.origin.slice();
    turn(pos, yaws[i] ?? 0);
    turn(org, yaws[i] ?? 0);
    position.set(pos, at * 3);
    origin.set(org, at * 3);
    span.set(p.span, at * 2);
    tone.set(p.tone, at);
    plant.fill(i, at, at + p.vertices);
    at += p.vertices;
  });
  return { position, origin, span, tone, plant, vertices };
}

function mergeMesh(parts: readonly MeshBuffers[], yaws: readonly number[]) {
  const growth = mergeGrowth(parts, yaws);
  const normal = new Float32Array(growth.vertices * 3);
  const indices = parts.reduce((sum, p) => sum + p.index.length, 0);
  const index = new Uint32Array(indices);
  let vAt = 0;
  let iAt = 0;
  parts.forEach((p, i) => {
    const n = p.normal.slice();
    turn(n, yaws[i] ?? 0);
    normal.set(n, vAt * 3);
    for (let k = 0; k < p.index.length; k++) {
      index[iAt + k] = (p.index[k] ?? 0) + vAt;
    }
    vAt += p.vertices;
    iAt += p.index.length;
  });
  return { ...growth, normal, index };
}

function concat(parts: readonly Float32Array[]) {
  const out = new Float32Array(parts.reduce((sum, p) => sum + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** One set of buffers for the whole bed, each vertex tagged with its plant. */
export function mergeBed(
  plants: readonly SpecimenBuffers[],
  yaws: readonly number[]
): BedBuffers {
  return {
    lines: mergeGrowth(
      plants.map((p) => p.lines),
      yaws
    ),
    blades: {
      ...mergeMesh(
        plants.map((p) => p.blades),
        yaws
      ),
      leaf: concat(plants.map((p) => p.blades.leaf)),
    },
    tubes: mergeMesh(
      plants.map((p) => p.tubes),
      yaws
    ),
  };
}

/** The view's half-height at the plants' depth, in scene units. */
export const BED_HALF_H = VIEW.distance * Math.tan((VIEW.fov * Math.PI) / 360);
/** Where the soil line sits, as a share of the half-height below the middle. */
export const BED_SOIL = 0.9;

/** What the fit needs to know of a bed, worked out once when it is laid out. */
export type BedShape = {
  /** Each plant's height and its stem's place along the row. */
  heights: number[];
  xs: number[];
  tallest: number;
  /** The row's reach, leaves included, either side (scene units, unscaled). */
  left: number;
  right: number;
};

/** A bed's shape: its plants' heights and places, and how far their leaves reach. */
export function bedShape(specimens: readonly Specimen[]): BedShape {
  const xs = bedPositions(specimens.length);
  let left = 0;
  let right = 0;
  specimens.forEach((specimen, i) => {
    const yaw = restYaw(specimen.params.seed);
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const at = xs[i] ?? 0;
    for (const p of silhouette(specimen)) {
      const x = at + c * p.x + s * p.z;
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
  });
  const heights = specimens.map((s) => s.height);
  return {
    heights,
    xs,
    tallest: Math.max(0.5, ...heights),
    left,
    right,
  };
}

export type BedFit = { scale: number; x: number };

/**
 * How the bed sits in a view of half-height `halfH` (scene units at the
 * plants' depth) and `aspect`, written into `out` (the scene calls it every
 * frame it draws, so it allocates nothing): its scale, and the x it is
 * shifted by, the whole row with its leaves inside the view. With one plant
 * left (`focus`), the bed is drawn up round that plant until it stands most
 * of the view's height.
 */
export function bedFit(
  shape: Readonly<BedShape>,
  halfH: number,
  aspect: number,
  focus: number | null,
  out: BedFit
): BedFit {
  const width = Math.max(shape.right - shape.left, BED_SPACING);
  const scale = Math.min(
    (2 * halfH * aspect * 0.94) / width,
    (2 * halfH * 0.84) / shape.tallest
  );
  if (focus === null) {
    out.scale = scale;
    out.x = -((shape.left + shape.right) / 2) * scale;
    return out;
  }
  const h = Math.max(0.5, shape.heights[focus] ?? shape.tallest);
  const near = Math.min((2 * halfH * 0.84) / h, scale * 3.2);
  out.scale = near;
  out.x = -(shape.xs[focus] ?? 0) * near;
  return out;
}
