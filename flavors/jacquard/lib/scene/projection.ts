import { poses, type SceneRoute } from "./poses";

/**
 * The cloth's geometry and the camera that looks at it, without three.js, so
 * the flat poster can be drawn in the same projection as the live cloth and
 * the hand-off between them does not double the image.
 */

/** Cloth width and height in world units. */
export const CW = 3;
export const CH = 3.9;
/** The rod overhangs the cloth by this much at each end. */
export const ROD_OVERHANG = 0.25;
export const ROD_Y = CH / 2 + 0.02;
/** The rig hangs a little below the camera's axis and leans back a touch. */
export const RIG_Y = -0.05;
export const RIG_PITCH = 0.04;
/** Half the vertical field of view, as its tangent (the camera's fov is 28°). */
export const HALF_FOV_TAN = Math.tan((14 * Math.PI) / 180);

/** The camera's distance for a canvas of this aspect (width / height). */
export function cameraDistance(aspect: number) {
  const t = HALF_FOV_TAN;
  return Math.max(2.3 / t, 1.95 / (t * Math.max(aspect, 0.01)));
}

/**
 * The drape the vertex shader gives a point on the cloth at rest (no ripple):
 * pleats that deepen toward the hem, and the hem drawn in a little. Keep this
 * in step with `drape()` in `components/scene/shaders.ts`.
 */
export function drapeAt(
  x: number,
  y: number,
  drape: number
): [number, number, number] {
  const t = (CH * 0.5 - y) / CH;
  const z =
    Math.sin(x * 2.6 + 0.8) * 0.09 * (0.3 + t) * drape +
    Math.sin(x * 6.1 + 1.7) * 0.03 * t * drape;
  return [x * (1 - 0.035 * t * drape), y, z];
}

/** Just the depth of {@link drapeAt}, for per-frame use without an array. */
export function drapeZ(x: number, y: number, drape: number): number {
  const t = (CH * 0.5 - y) / CH;
  return (
    Math.sin(x * 2.6 + 0.8) * 0.09 * (0.3 + t) * drape +
    Math.sin(x * 6.1 + 1.7) * 0.03 * t * drape
  );
}

export type Point = readonly [number, number];

/**
 * A point in the rig's space, turned by the route's yaw, as viewBox units of
 * the poster (400 by 480, drawn with `meet`). The viewBox maps the canvas's
 * height to 480 units, so the result does not depend on the box's width once
 * the height binds (any slot as wide as 5:6 or wider).
 */
export function project(
  p: readonly [number, number, number],
  yaw: number,
  aspect: number
): Point {
  const [x, y, z] = p;
  // Ry(yaw), then Rx(pitch), then the rig's offset (three's XYZ Euler order).
  const x1 = x * Math.cos(yaw) + z * Math.sin(yaw);
  const z1 = -x * Math.sin(yaw) + z * Math.cos(yaw);
  const y2 = y * Math.cos(RIG_PITCH) - z1 * Math.sin(RIG_PITCH);
  const z2 = y * Math.sin(RIG_PITCH) + z1 * Math.cos(RIG_PITCH);
  const wy = y2 + RIG_Y;
  const depth = cameraDistance(aspect) - z2;
  const k = 240 / (depth * HALF_FOV_TAN);
  return [200 + x1 * k, 240 - wy * k];
}

/** Where the poster draws the cloth for a route: its outline, strips, rod and finials. */
export type PosterFrame = {
  /** Columns of the cloth's surface, left to right: `[top, hem]` at each column edge. */
  columns: { top: Point; hem: Point }[];
  rod: { from: Point; to: Point; width: number };
};

/** Column edges across the cloth, enough that the strips read as one surface. */
export const POSTER_STRIPS = 12;

export function posterFrame(route: SceneRoute, aspect = 5 / 6): PosterFrame {
  const pose = poses[route];
  const columns = Array.from({ length: POSTER_STRIPS + 1 }, (_, i) => {
    const x = (i / POSTER_STRIPS - 0.5) * CW;
    return {
      top: project(drapeAt(x, CH / 2, pose.drape), pose.yaw, aspect),
      hem: project(drapeAt(x, -CH / 2, pose.drape), pose.yaw, aspect),
    };
  });
  const end = CW / 2 + ROD_OVERHANG;
  const from = project([-end, ROD_Y, 0], pose.yaw, aspect);
  const to = project([end, ROD_Y, 0], pose.yaw, aspect);
  const mid = project([0, ROD_Y, 0], pose.yaw, aspect);
  const near = project([0, ROD_Y + 0.035, 0], pose.yaw, aspect);
  return {
    columns,
    rod: { from, to, width: Math.abs(mid[1] - near[1]) * 2 },
  };
}

/**
 * The affine map taking three points in the cloth's uv space (0 to 1 across,
 * 0 to 1 down from the rod) onto three points of the poster, as an SVG
 * `matrix()`. Two of these per strip draw the cloth in perspective, piece by
 * piece, with the weave drawn once in uv space.
 */
export function affineFrom(
  uv: readonly [Point, Point, Point],
  to: readonly [Point, Point, Point]
): string {
  const [p0, p1, p2] = uv;
  const [q0, q1, q2] = to;
  const pa = p1[0] - p0[0];
  const pb = p1[1] - p0[1];
  const pc = p2[0] - p0[0];
  const pd = p2[1] - p0[1];
  const det = pa * pd - pb * pc || 1;
  // P^-1 for the columns (pa, pb) and (pc, pd).
  const ia = pd / det;
  const ib = -pb / det;
  const ic = -pc / det;
  const id = pa / det;
  const qa = q1[0] - q0[0];
  const qb = q1[1] - q0[1];
  const qc = q2[0] - q0[0];
  const qd = q2[1] - q0[1];
  const a = qa * ia + qc * ib;
  const b = qb * ia + qd * ib;
  const c = qa * ic + qc * id;
  const d = qb * ic + qd * id;
  const e = q0[0] - a * p0[0] - c * p0[1];
  const f = q0[1] - b * p0[0] - d * p0[1];
  const r = (n: number) => Number(n.toFixed(4));
  return `matrix(${r(a)} ${r(b)} ${r(c)} ${r(d)} ${r(e)} ${r(f)})`;
}
