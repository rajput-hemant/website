/**
 * Projects a 3D point to CSS pixels inside a view, for DOM labels and leader
 * lines over a scene. Works with any three.js camera (perspective or
 * orthographic) the shared session or a plain three.js world renders with:
 * it reads only the camera's `matrixWorldInverse` and `projectionMatrix`,
 * which three refreshes on every render (call `camera.updateMatrixWorld()`
 * first if the camera moved since). No three import, no allocation: pass an
 * `out` object you keep and reuse it every frame.
 */

/** The parts of a three.js `Camera` this reads. */
export type ProjectingCamera = {
  readonly matrixWorldInverse: { readonly elements: ArrayLike<number> };
  readonly projectionMatrix: { readonly elements: ArrayLike<number> };
};

export type Point3 = {
  readonly x: number;
  readonly y: number;
  readonly z: number;
};

export type CssPoint = {
  /** CSS px from the view's left edge. */
  x: number;
  /** CSS px from the view's top edge. */
  y: number;
  /** Normalized depth, -1 (near plane) to 1 (far plane). */
  depth: number;
  /** In front of the camera and inside the view frustum. */
  visible: boolean;
};

export const createCssPoint = (): CssPoint => ({
  x: 0,
  y: 0,
  depth: 0,
  visible: false,
});

const at = (m: ArrayLike<number>, i: number) => m[i] ?? 0;

/**
 * `point` (world space) to CSS px in a `width` x `height` view drawn by
 * `camera`. In viewport mode, width and height are the view element's
 * `getBoundingClientRect()` size (read once per resize, not per frame), and
 * the result is relative to that element.
 */
export function projectToCss(
  point: Point3,
  camera: ProjectingCamera,
  width: number,
  height: number,
  out: CssPoint = createCssPoint()
): CssPoint {
  const v = camera.matrixWorldInverse.elements;
  const p = camera.projectionMatrix.elements;
  const { x, y, z } = point;

  // View space (column-major, as three stores it).
  const vx = at(v, 0) * x + at(v, 4) * y + at(v, 8) * z + at(v, 12);
  const vy = at(v, 1) * x + at(v, 5) * y + at(v, 9) * z + at(v, 13);
  const vz = at(v, 2) * x + at(v, 6) * y + at(v, 10) * z + at(v, 14);
  const vw = at(v, 3) * x + at(v, 7) * y + at(v, 11) * z + at(v, 15);

  // Clip space.
  const cx = at(p, 0) * vx + at(p, 4) * vy + at(p, 8) * vz + at(p, 12) * vw;
  const cy = at(p, 1) * vx + at(p, 5) * vy + at(p, 9) * vz + at(p, 13) * vw;
  const cz = at(p, 2) * vx + at(p, 6) * vy + at(p, 10) * vz + at(p, 14) * vw;
  const cw = at(p, 3) * vx + at(p, 7) * vy + at(p, 11) * vz + at(p, 15) * vw;

  if (cw <= 0) {
    out.x = Number.NaN;
    out.y = Number.NaN;
    out.depth = Number.NaN;
    out.visible = false;
    return out;
  }

  const nx = cx / cw;
  const ny = cy / cw;
  const nz = cz / cw;
  out.x = ((nx + 1) / 2) * width;
  out.y = ((1 - ny) / 2) * height;
  out.depth = nz;
  out.visible =
    nx >= -1 && nx <= 1 && ny >= -1 && ny <= 1 && nz >= -1 && nz <= 1;
  return out;
}

export type LeaderLine = { length: number; angle: number };

/**
 * A straight leader line from (`ax`, `ay`) to (`bx`, `by`) in CSS px, as a
 * length and an angle in degrees, for an element placed at the start with
 * `width: <length>px; transform: rotate(<angle>deg); transform-origin: 0 50%`.
 */
export function leaderLine(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  out: LeaderLine = { length: 0, angle: 0 }
): LeaderLine {
  out.length = Math.hypot(bx - ax, by - ay);
  out.angle = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  return out;
}

/**
 * Moves a label to a projected point with one transform write, hiding it
 * (`visibility`) when the point is off-view or behind the camera.
 */
export function placeAt(el: HTMLElement, point: CssPoint) {
  if (!point.visible) {
    el.style.visibility = "hidden";
    return;
  }
  el.style.visibility = "";
  el.style.transform = `translate3d(${point.x}px, ${point.y}px, 0)`;
}
