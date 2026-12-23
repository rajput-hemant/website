import type { Section } from "./profile";

/**
 * The half-section: a wire drawn through the pot from front to back, as a
 * potter cuts a test pot to check the wall. The cut is a vertical plane at
 * `depth` mm in front of the axis (0 cuts through the axis; the widest
 * radius or more cuts nothing). Pure, so the plate, the scene and the tests
 * read the same numbers.
 */

/** How far across the cut has gone, 0 to 1, as a plane depth in mm. */
export function cutDepth(section: Section, amount: number): number {
  const k = Math.min(1, Math.max(0, amount));
  return (section.radius + 2) * (1 - k);
}

/**
 * Where the plane at `depth` meets the section point at radius `r`: the
 * half-width of the cut there, `sqrt(r² - d²)`, or 0 where the plane
 * passes outside that radius.
 */
export const cutWidth = (r: number, depth: number) =>
  Math.sqrt(Math.max(0, r * r - depth * depth));

/** Floats `writeCutFace` writes for a triangulation of `indices` indices. */
export const cutFaceFloats = (indices: number) => indices * 12;

/** Scratch for one clipped triangle (up to four points, r and y). */
const clip = new Float64Array(8);

/**
 * Writes the cut face for `depth` into `out` (x, y, z per vertex, in mm,
 * non-indexed triangles), from `triangles`, a triangulation of the section
 * at depth 0 (three point indices per triangle, wound as the right half).
 *
 * The clay on the plane is every point whose radius, `sqrt(x² + d²)`, falls
 * inside the section at its height. So each triangle is first clipped to
 * `r >= depth` (the part the plane can reach) and only then mapped onto the
 * plane by `x = sqrt(r² - d²)`: clipped points land on the axis, and a
 * point the plane passes outside never drags a triangle with it. Each
 * triangle yields up to two, right half then mirrored left; what is clipped
 * away is written as a point, with no area. `out` needs
 * `cutFaceFloats(triangles.length)` floats. Allocates nothing.
 */
export function writeCutFace(
  section: Section,
  triangles: ArrayLike<number>,
  depth: number,
  out: Float32Array
): Float32Array {
  const { points } = section;
  const count = Math.floor(triangles.length / 3);
  const half = count * 18;
  for (let t = 0; t < count; t++) {
    // Sutherland-Hodgman against the half-plane r >= depth.
    let m = 0;
    for (let k = 0; k < 3; k++) {
      const p = points[triangles[t * 3 + k] ?? 0];
      const q = points[triangles[t * 3 + ((k + 1) % 3)] ?? 0];
      if (!p || !q) continue;
      const pin = p.r >= depth;
      if (pin) {
        clip[m * 2] = p.r;
        clip[m * 2 + 1] = p.y;
        m++;
      }
      if (pin !== q.r >= depth) {
        const w = (depth - p.r) / (q.r - p.r);
        clip[m * 2] = depth;
        clip[m * 2 + 1] = p.y + (q.y - p.y) * w;
        m++;
      }
    }
    // Fan (0, 1, 2) and (0, 2, 3); missing corners fall back to point 0.
    for (let f = 0; f < 2; f++) {
      for (let k = 0; k < 3; k++) {
        const corner = k === 0 ? 0 : f + k;
        const j = corner < m && m >= 3 ? corner : 0;
        const r = m >= 3 ? (clip[j * 2] ?? 0) : depth;
        const y = m >= 3 ? (clip[j * 2 + 1] ?? 0) : 0;
        const x = cutWidth(r, depth);
        const degenerate = f === 1 && m < 4;
        const right = (t * 6 + f * 3 + k) * 3;
        // The mirror reverses the winding so both halves face the camera.
        const left = half + (t * 6 + f * 3 + ((3 - k) % 3)) * 3;
        const xr = degenerate ? cutWidth(clip[0] ?? 0, depth) : x;
        const yr = degenerate ? (clip[1] ?? 0) : y;
        out[right] = xr;
        out[right + 1] = yr;
        out[right + 2] = depth;
        out[left] = -xr;
        out[left + 1] = yr;
        out[left + 2] = depth;
      }
    }
  }
  return out;
}

/** What the cut shows, measured from the section: wall, base and lip. */
export function cutReading(section: Section, wall: number) {
  const lip = section.points[section.lip];
  const inside = section.points[section.inside];
  return {
    wall: Math.round(wall * 10) / 10,
    base: Math.round(section.base * 10) / 10,
    /** The lip from its outer to its inner rim, in mm. */
    lip:
      lip && inside
        ? Math.round(Math.hypot(lip.r - inside.r, lip.y - inside.y) * 10) / 10
        : Math.round(wall * 10) / 10,
    depth: Math.round(section.height - section.floor),
    /** The widest radius and the lip's, mm, for the wall as the wire reads it. */
    outer: Math.round(section.radius * 10) / 10,
    rim: Math.round((lip?.r ?? section.rim) * 10) / 10,
  };
}

/**
 * The wall as the wire shows it at plane depth `d`: from the outside, at
 * radius `outer`, to the inside, `wall` mm in. Square to the axis (d = 0)
 * it is the wall itself; off the axis the plane meets the wall at a slant
 * and reads it thicker, and short of the hollow it is all clay.
 */
export function wallAt(outer: number, wall: number, d: number): number {
  const seen = cutWidth(outer, d) - cutWidth(outer - wall, d);
  return Math.round(seen * 10) / 10;
}

const f = (n: number) => Math.round(n * 100) / 100;

/** Clips the closed polygon `pts` to r >= d (Sutherland-Hodgman). */
function clipTo(pts: readonly { r: number; y: number }[], d: number) {
  const out: { r: number; y: number }[] = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length] ?? p;
    if (p.r >= d) out.push(p);
    if (p.r >= d !== q.r >= d) {
      out.push({ r: d, y: p.y + ((q.y - p.y) * (d - p.r)) / (q.r - p.r) });
    }
  });
  return out;
}

/**
 * What the wire leaves, drawn in plate units (mm, y down) as the camera
 * sees it: the plane at depth `d` in front of the axis, as the live cut is.
 * `face` is the clay the plane passes through, both halves; `hollow` the
 * inside seen through it. A point at radius r on the plane sits
 * `sqrt(r² - d²)` from the axis, and the plane's height is foreshortened by
 * `cos` and lifted by its depth times `sin`. Empty once the wire is out.
 */
export function planePaths(
  section: Section,
  d: number,
  cos: number,
  sin: number
): { face: string; hollow: string } {
  const path = (pts: readonly { r: number; y: number }[]) => {
    if (pts.length < 3) return "";
    const y = (p: { y: number }) => f(-(p.y * cos - d * sin));
    const right = pts.map((p) => `${f(cutWidth(p.r, d))} ${y(p)}`);
    const left = pts.map((p) => `${f(-cutWidth(p.r, d))} ${y(p)}`);
    return `M ${right.join(" L ")} Z M ${left.join(" L ")} Z`;
  };
  const inside = section.points.slice(section.inside);
  const top = inside[0];
  return {
    face: path(clipTo(section.points, d)),
    hollow: top ? path(clipTo([{ r: 0, y: top.y }, ...inside], d)) : "",
  };
}
