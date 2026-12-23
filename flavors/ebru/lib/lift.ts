/**
 * The pull, as a shape: a sheet lying on the size, lifted from its near
 * edge toward the reader. The part still on the bath lies flat; past the
 * hinge the paper curls up round a bend of fixed length and then runs on
 * straight at the lift's full angle, as a marbler peels a sheet off by its
 * two near corners. Pure, so the deformation is tested apart from WebGL.
 */

/** The most the sheet turns, radians: peeled back over itself, face up. */
export const LIFT_MAX = (150 * Math.PI) / 180;
/** The bend's length as a share of the sheet's depth. */
export const BEND = 0.32;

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
  const lift = Math.min(1, Math.max(0, t));
  // The hinge walks back from the near edge as the sheet comes up.
  const hinge = depth / 2 - lift * depth * 0.95;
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

/**
 * How far the sheet is lifted for where its figure stands in the view:
 * flat while it enters from the foot of the screen, lifted most once it
 * reaches the upper third. `top` and `height` are the figure's box, `view`
 * the viewport's height.
 */
export function liftForScroll(top: number, height: number, view: number) {
  if (view <= 0) return 0;
  const centre = top + height / 2;
  const start = view * 0.95;
  const end = view * 0.35;
  const t = (start - centre) / (start - end);
  return Math.min(0.85, Math.max(0, t * 0.85));
}

/** The meniscus: how far the size climbs a wall at `d` from it (0..1). */
export const meniscus = (d: number, width: number) =>
  Math.exp(-Math.max(0, d) / Math.max(1e-4, width));

/** How far the paper at `z` is turned up from the size, radians (see `liftPoint`). */
export function liftAngle(z: number, depth: number, t: number): number {
  const lift = Math.min(1, Math.max(0, t));
  const hinge = depth / 2 - lift * depth * 0.95;
  const s = z - hinge;
  const angle = lift * LIFT_MAX;
  if (s <= 0 || angle <= 1e-5) return 0;
  return Math.min(angle, (angle / (BEND * depth)) * s);
}
