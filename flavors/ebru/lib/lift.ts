/**
 * The pull, as a shape: a sheet lying on the size, lifted from its near
 * edge toward the reader. The part still on the bath lies flat; past the
 * hinge the paper turns up round a short bend and then runs on straight,
 * just past upright, so the painted underside stands square to the reader
 * while a wet strip of its far edge still lies on the size. The near edge
 * is held by its two corners, so its middle sags a little between them
 * and the wet paper bellies toward the reader. Pure, so the deformation
 * is tested apart from WebGL.
 */

/** The most the sheet turns, radians: just past upright, leaning back. */
export const LIFT_MAX = (104 * Math.PI) / 180;
/** The bend's length as a share of the sheet's depth. */
export const BEND = 0.16;
/** The share of the sheet's depth still lying on the size when fully lifted. */
export const WET = 0.05;
/** How far the held edge sags between its corners, as a share of the depth. */
export const SAG = 0.06;
/** How far the wet paper bellies toward the reader, as a share of the depth. */
export const BOW = 0.025;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** Where the hinge is for a lift `t`: it walks back from the near edge. */
const hingeAt = (depth: number, lift: number) =>
  depth / 2 - lift * depth * (1 - WET);

/**
 * Where a point of the sheet goes when it is lifted by `t` (0 flat, 1 all
 * the way). `z` runs from the far edge (-depth / 2) to the near edge
 * (+depth / 2); the result is its (z, y) in the sheet's own frame, y up
 * from the size. Writes into `out`.
 */
export function liftPoint(
  z: number,
  depth: number,
  t: number,
  out: [number, number]
): [number, number] {
  const lift = clamp01(t);
  const hinge = hingeAt(depth, lift);
  const s = z - hinge;
  const angle = lift * LIFT_MAX;
  if (s <= 0 || angle <= 1e-5) {
    out[0] = z;
    out[1] = 0;
    return out;
  }
  const bend = BEND * depth;
  const k = angle / bend;
  if (s <= bend) {
    out[0] = hinge + Math.sin(k * s) / k;
    out[1] = (1 - Math.cos(k * s)) / k;
    return out;
  }
  const bz = hinge + Math.sin(angle) / k;
  const by = (1 - Math.cos(angle)) / k;
  const rest = s - bend;
  out[0] = bz + Math.cos(angle) * rest;
  out[1] = by + Math.sin(angle) * rest;
  return out;
}

/** How far the paper at `z` is turned up from the size, radians (see `liftPoint`). */
export function liftAngle(z: number, depth: number, t: number): number {
  const lift = clamp01(t);
  const s = z - hingeAt(depth, lift);
  const angle = lift * LIFT_MAX;
  if (s <= 0 || angle <= 1e-5) return 0;
  return Math.min(angle, (angle / (BEND * depth)) * s);
}

const flat: [number, number] = [0, 0];

/**
 * A point of a square sheet of side `size` lifted by `t`, held by the two
 * corners of its near edge: `x` across (-size / 2 to size / 2), `z` from
 * the far edge to the near. The lifted part sags between the corners (the
 * middle of the held edge hangs lower, the corners stay where the hands
 * are) and bellies out toward the reader; the part on the size is flat.
 * Writes (x, y, z) into `out`.
 */
export function heldPoint(
  x: number,
  z: number,
  size: number,
  t: number,
  out: [number, number, number]
): [number, number, number] {
  const lift = clamp01(t);
  const hinge = hingeAt(size, lift);
  const len = size / 2 - hinge;
  let s = z - hinge;
  // Across: 1 in the middle, 0 at the held corners.
  const u = 2 * (x / size);
  const across = Math.max(0, 1 - u * u);
  if (s > 0 && len > 1e-6) {
    const f = s / len;
    s -= SAG * size * lift * across * f * f;
  }
  liftPoint(s > 0 ? hinge + s : z, size, lift, flat);
  let pz = flat[0];
  let py = flat[1];
  if (s > 0 && len > 1e-6) {
    // The belly, along the underside's normal (toward the reader).
    const a = liftAngle(hinge + s, size, lift);
    const b = BOW * size * lift * Math.sin(Math.PI * Math.min(1, s / len));
    pz += Math.sin(a) * b;
    py -= Math.cos(a) * b;
  }
  out[0] = x;
  out[1] = Math.max(0, py);
  out[2] = pz;
  return out;
}

/**
 * How far the sheet is lifted for where its figure stands in the view:
 * flat while it enters from the foot of the screen, lifted all the way
 * once its middle reaches a little above the middle of the view. `top`
 * and `height` are the figure's box, `view` the viewport's height.
 */
export function liftForScroll(top: number, height: number, view: number) {
  if (view <= 0) return 0;
  const centre = top + height / 2;
  const start = view * 0.95;
  const end = view * 0.45;
  return clamp01((start - centre) / (start - end));
}

/**
 * The lift a drag gives: `from` where the press began, `dy` the pointer's
 * travel down the screen in pixels, `reach` the pixels of travel for a
 * whole lift. Up lifts, down lays the sheet back.
 */
export function liftForDrag(from: number, dy: number, reach: number) {
  return clamp01(from - dy / Math.max(1, reach));
}

/** The meniscus: how far the size climbs a wall at `d` from it (0..1). */
export const meniscus = (d: number, width: number) =>
  Math.exp(-Math.max(0, d) / Math.max(1e-4, width));

/**
 * The normals of a grid of `cols` by `rows` vertices (row-major, as a
 * plane geometry lays them, rows running toward the reader), from its
 * positions by central differences, written in place: a bent, sagging
 * sheet shades as it lies. No allocation, so it can run every frame.
 */
export function gridNormals(
  pos: ArrayLike<number>,
  normal: { [i: number]: number },
  cols: number,
  rows: number
) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const l = r * cols + Math.max(0, c - 1);
      const rt = r * cols + Math.min(cols - 1, c + 1);
      const up = Math.max(0, r - 1) * cols + c;
      const dn = Math.min(rows - 1, r + 1) * cols + c;
      const ax = (pos[rt * 3] ?? 0) - (pos[l * 3] ?? 0);
      const ay = (pos[rt * 3 + 1] ?? 0) - (pos[l * 3 + 1] ?? 0);
      const az = (pos[rt * 3 + 2] ?? 0) - (pos[l * 3 + 2] ?? 0);
      const bx = (pos[dn * 3] ?? 0) - (pos[up * 3] ?? 0);
      const by = (pos[dn * 3 + 1] ?? 0) - (pos[up * 3 + 1] ?? 0);
      const bz = (pos[dn * 3 + 2] ?? 0) - (pos[up * 3 + 2] ?? 0);
      // Down the rows (b) across (a): up for a flat sheet.
      const nx = by * az - bz * ay;
      const ny = bz * ax - bx * az;
      const nz = bx * ay - by * ax;
      const n = Math.hypot(nx, ny, nz) || 1;
      normal[i * 3] = nx / n;
      normal[i * 3 + 1] = ny / n;
      normal[i * 3 + 2] = nz / n;
    }
  }
}
