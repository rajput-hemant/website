import type { Form } from "@/flavors/lens/lib/optics";

/**
 * The lens as a closed surface on a latitude by longitude grid, written into
 * caller-owned arrays so a re-form allocates nothing. No three.js here, so
 * the shape is testable on its own.
 *
 * Row 0 is the front pole (facing the camera, +z), row `rows` the back pole.
 * Columns wrap round, so there is no seam to shade. The profile is a
 * superellipse of revolution: `crown` 1 is a smooth biconvex lens, 0 a flat
 * faced prism with softened edges. The outline is a regular polygon of
 * `sides`, rounded by `round`, and the back face turns by `twist`.
 */

export type Grid = { columns: number; rows: number };

/** Vertices in a grid: every row has every column, poles included. */
export const vertexCount = ({ columns, rows }: Grid) => columns * (rows + 1);

/** Triangle indices for a grid, two per quad, wrapping round the columns. */
export function gridIndex({ columns, rows }: Grid): Uint16Array {
  const out = new Uint16Array(columns * rows * 6);
  let k = 0;
  for (let v = 0; v < rows; v++) {
    for (let u = 0; u < columns; u++) {
      const next = (u + 1) % columns;
      const a = v * columns + u;
      const b = v * columns + next;
      const c = (v + 1) * columns + u;
      const d = (v + 1) * columns + next;
      out[k++] = a;
      out[k++] = c;
      out[k++] = b;
      out[k++] = b;
      out[k++] = c;
      out[k++] = d;
    }
  }
  return out;
}

/** The outline's radius at angle `theta` for a regular polygon of `sides` (circumradius 1). */
export function outline(theta: number, sides: number, round: number): number {
  if (sides < 3) return 1;
  const sector = (Math.PI * 2) / sides;
  const local = theta - Math.floor(theta / sector) * sector - sector / 2;
  const polygon = Math.cos(Math.PI / sides) / Math.cos(local);
  return polygon + (1 - polygon) * Math.min(1, Math.max(0, round));
}

const signedPow = (x: number, e: number) =>
  Math.sign(x) * Math.pow(Math.abs(x), e);

/** Writes the form's positions into `positions` (xyz per vertex). */
export function writePositions(
  form: Form,
  grid: Grid,
  positions: Float32Array
) {
  const { columns, rows } = grid;
  const e = 0.16 + Math.min(1, Math.max(0, form.crown)) * 0.84;
  for (let v = 0; v <= rows; v++) {
    const phi = (v / rows) * Math.PI;
    const s = Math.pow(Math.sin(phi), e);
    const zUnit = signedPow(Math.cos(phi), e);
    const z = zUnit * form.depth;
    const turn = form.twist * zUnit * 0.5;
    for (let u = 0; u < columns; u++) {
      const theta = (u / columns) * Math.PI * 2;
      const r = outline(theta - turn, form.sides, form.round) * s;
      const i = (v * columns + u) * 3;
      positions[i] = Math.cos(theta) * r;
      positions[i + 1] = Math.sin(theta) * r;
      positions[i + 2] = z;
    }
  }
}

function accumulate(
  normals: Float32Array,
  at: number,
  x: number,
  y: number,
  z: number
) {
  normals[at] = (normals[at] ?? 0) + x;
  normals[at + 1] = (normals[at + 1] ?? 0) + y;
  normals[at + 2] = (normals[at + 2] ?? 0) + z;
}

/**
 * Smooth vertex normals into `normals`: each vertex sums the area-weighted
 * normals of its faces, then normalises. Facets stay soft, corners read.
 */
export function writeNormals(
  positions: Float32Array,
  index: Uint16Array,
  normals: Float32Array
) {
  normals.fill(0);
  for (let k = 0; k < index.length; k += 3) {
    const a = (index[k] ?? 0) * 3;
    const b = (index[k + 1] ?? 0) * 3;
    const c = (index[k + 2] ?? 0) * 3;
    const ax = positions[a] ?? 0;
    const ay = positions[a + 1] ?? 0;
    const az = positions[a + 2] ?? 0;
    const e1x = (positions[b] ?? 0) - ax;
    const e1y = (positions[b + 1] ?? 0) - ay;
    const e1z = (positions[b + 2] ?? 0) - az;
    const e2x = (positions[c] ?? 0) - ax;
    const e2y = (positions[c + 1] ?? 0) - ay;
    const e2z = (positions[c + 2] ?? 0) - az;
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;
    accumulate(normals, a, nx, ny, nz);
    accumulate(normals, b, nx, ny, nz);
    accumulate(normals, c, nx, ny, nz);
  }
  for (let i = 0; i < normals.length; i += 3) {
    const x = normals[i] ?? 0;
    const y = normals[i + 1] ?? 0;
    const z = normals[i + 2] ?? 0;
    const length = Math.hypot(x, y, z) || 1;
    normals[i] = x / length;
    normals[i + 1] = y / length;
    normals[i + 2] = z / length;
  }
}

/** Positions then normals for `form`, into the caller's arrays. */
export function writeForm(
  form: Form,
  grid: Grid,
  index: Uint16Array,
  positions: Float32Array,
  normals: Float32Array
) {
  writePositions(form, grid, positions);
  writeNormals(positions, index, normals);
}

/** Bakes a blend: `into = into + (from - into) * t`, per component. */
export function blendInto(into: Float32Array, from: Float32Array, t: number) {
  for (let i = 0; i < into.length; i++) {
    const a = into[i] ?? 0;
    into[i] = a + ((from[i] ?? 0) - a) * t;
  }
}
