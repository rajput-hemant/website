import { PRINT_H, PRINT_W } from "./prints";

/**
 * The developer tray's measures and the camera that frames it, with no
 * three.js, so the scene builds from these numbers and the poster projects
 * the same tray through the same camera: the poster is the scene's first
 * frame drawn in SVG, not a different picture of it.
 */

/** Tray width, depth, wall thickness and wall height (scene units). */
export const TRAY_W = 4.3;
export const TRAY_D = 3.2;
export const TRAY_T = 0.09;
export const TRAY_HW = 0.46;
/** The floor slab under the tray. */
export const TRAY_FLOOR = 0.1;
/** The liquid's width and depth, inside the walls. */
export const LIQUID_W = TRAY_W - 2 * TRAY_T;
export const LIQUID_D = TRAY_D - 2 * TRAY_T;
/** The print lying on the bottom, and its height above the floor. */
export const PAPER_W = 3.4;
export const PAPER_H = (PAPER_W * PRINT_H) / PRINT_W;
export const PAPER_Y = 0.055;
/** The four ribs along the bottom: their z, height and depth. */
export const RIB_Z = [-1.1, -0.37, 0.36, 1.09];
export const RIB_H = 0.035;
export const RIB_D = 0.06;

/** Vertical field of view, degrees. */
export const FOV = 30;
/** The slot's fixed shape (`aspect-[640/460]`), and the poster's viewBox. */
export const VIEW_W = 640;
export const VIEW_H = 460;

/** How far the camera stands for a slot of this aspect. */
export const cameraDistance = (aspect: number) =>
  Math.max(7.4, 5.6 / (0.536 * aspect));

/** Where the camera stands (it looks at `CAMERA_TARGET`), for this aspect. */
export const cameraPosition = (aspect: number): Vec3 => {
  const d = cameraDistance(aspect);
  return [0, d * 0.94, d * 0.34];
};

export const CAMERA_TARGET: Vec3 = [0, 0, 0.05];

export type Vec3 = readonly [number, number, number];
export type Vec2 = readonly [number, number];

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const norm = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/**
 * Projects a point of the tray (turned by `yaw` about its up axis, as the
 * scene's rig is) to the poster's 640 by 460 drawing, through the scene's
 * camera for the slot's aspect.
 */
export function trayProjector(yaw: number, width = VIEW_W, height = VIEW_H) {
  const aspect = width / height;
  const eye = cameraPosition(aspect);
  const f = norm(sub(CAMERA_TARGET, eye));
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const t = Math.tan((FOV * Math.PI) / 360);
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return (p: Vec3): Vec2 => {
    // three.js turns about y as x' = x cos + z sin, z' = -x sin + z cos.
    const world: Vec3 = [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
    const v = sub(world, eye);
    const depth = dot(v, f);
    const x = dot(v, r) / (depth * t * aspect);
    const y = dot(v, u) / (depth * t);
    return [((x + 1) / 2) * width, ((1 - y) / 2) * height];
  };
}

/** An SVG path through the points, closed. */
export const polygon = (points: readonly Vec2[]) =>
  points
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join("") + "Z";

/** The convex hull of the points (monotone chain), for the tray's outline. */
export function hull(points: readonly Vec2[]): Vec2[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (sorted.length < 3) return sorted;
  const turn = (o: Vec2, a: Vec2, b: Vec2) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Vec2[] = [];
  for (const p of sorted) {
    while (lower.length >= 2) {
      const a = lower[lower.length - 2];
      const b = lower[lower.length - 1];
      if (!a || !b || turn(a, b, p) > 0) break;
      lower.pop();
    }
    lower.push(p);
  }
  const upper: Vec2[] = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    if (!p) continue;
    while (upper.length >= 2) {
      const a = upper[upper.length - 2];
      const b = upper[upper.length - 1];
      if (!a || !b || turn(a, b, p) > 0) break;
      upper.pop();
    }
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

const rect = (w: number, d: number, y: number): Vec3[] => [
  [-w / 2, y, -d / 2],
  [w / 2, y, -d / 2],
  [w / 2, y, d / 2],
  [-w / 2, y, d / 2],
];

export type TrayDrawing = {
  /** The whole tray's silhouette. */
  outline: string;
  /** The opening at the top of the walls: the inner wall faces show in it. */
  opening: string;
  /** The tray's floor inside the walls. */
  floor: string;
  /** The ribs along the bottom. */
  ribs: string[];
  /** The print's corners: far left, far right, near right, near left. */
  paper: string;
  /**
   * An SVG `matrix()` that lays the print's own PRINT_W by PRINT_H drawing
   * on the tray's floor (affine through three corners: at this distance the
   * fourth is within a pixel or two of the true perspective).
   */
  printMatrix: string;
};

/** The tray of a page whose rig is turned by `yaw`, as the scene draws it at rest. */
export function trayDrawing(yaw: number): TrayDrawing {
  const at = trayProjector(yaw);
  const outer = [
    ...rect(TRAY_W, TRAY_D, TRAY_HW),
    ...rect(TRAY_W, TRAY_D, -TRAY_FLOOR),
  ].map(at);
  const opening = rect(TRAY_W - 2 * TRAY_T, TRAY_D - 2 * TRAY_T, TRAY_HW).map(
    at
  );
  const floor = rect(LIQUID_W, LIQUID_D, 0).map(at);
  const ribs = RIB_Z.map((z) => {
    const corners: Vec3[] = [
      [-LIQUID_W / 2, RIB_H, z - RIB_D / 2],
      [LIQUID_W / 2, RIB_H, z - RIB_D / 2],
      [LIQUID_W / 2, RIB_H, z + RIB_D / 2],
      [-LIQUID_W / 2, RIB_H, z + RIB_D / 2],
    ];
    return polygon(corners.map(at));
  });
  const paper = rect(PAPER_W, PAPER_H, PAPER_Y).map(at);
  const [p00, p10, , p01] = paper;
  const m =
    p00 && p10 && p01
      ? [
          (p10[0] - p00[0]) / PRINT_W,
          (p10[1] - p00[1]) / PRINT_W,
          (p01[0] - p00[0]) / PRINT_H,
          (p01[1] - p00[1]) / PRINT_H,
          p00[0],
          p00[1],
        ]
      : [1, 0, 0, 1, 0, 0];
  return {
    outline: polygon(hull(outer)),
    opening: polygon(opening),
    floor: polygon(floor),
    ribs,
    paper: polygon(paper),
    printMatrix: `matrix(${m.map((n) => n.toFixed(4)).join(" ")})`,
  };
}
