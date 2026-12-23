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

/**
 * Writes the cut face for `depth` into `out` (x, y, z per vertex, in mm):
 * the section's points mapped onto the plane, first the right half
 * (positive x), then the left, mirrored. Mapping each point by its own
 * radius keeps the outline's order, so one triangulation of the section
 * at depth 0 fills every later cut. `out` needs `6 * points` floats.
 */
export function writeCutFace(
  section: Section,
  depth: number,
  out: Float32Array
): Float32Array {
  const { points } = section;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const p = points[i];
    if (!p) continue;
    const x = cutWidth(p.r, depth);
    out[i * 3] = x;
    out[i * 3 + 1] = p.y;
    out[i * 3 + 2] = depth;
    out[(n + i) * 3] = -x;
    out[(n + i) * 3 + 1] = p.y;
    out[(n + i) * 3 + 2] = depth;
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
  };
}

/**
 * The section as a drawing, in plate units (mm, y down, `cos` the camera's
 * foreshortening): the clay of the right half, from the foot's centre out
 * over the lip and back down the inside to the floor's centre. The paper
 * plate and the print use it when there is no live pot.
 */
export function sectionPath(section: Section, cos: number): string {
  const f = (n: number) => Math.round(n * 100) / 100;
  const pts = section.points.map((p) => `${f(p.r)} ${f(-p.y * cos)}`);
  return `M ${pts.join(" L ")} Z`;
}

/**
 * The hollow seen through the cut, in plate units: from the inside rim
 * down the inside wall to the floor's centre and back up the axis.
 */
export function hollowPath(section: Section, cos: number): string {
  const f = (n: number) => Math.round(n * 100) / 100;
  const inside = section.points.slice(section.inside);
  const top = inside[0];
  if (!top) return "";
  const pts = inside.map((p) => `${f(p.r)} ${f(-p.y * cos)}`);
  return `M 0 ${f(-top.y * cos)} L ${pts.join(" L ")} Z`;
}
