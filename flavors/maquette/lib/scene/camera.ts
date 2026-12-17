/**
 * The one camera the live scene and the poster share: a perspective eye at
 * the scene's field of view, turned to the route's pose and fitted to what
 * stands on the plinth, so the drawn poster and the first live frame land on
 * the same pixels. No DOM, no three.js.
 */

/** Vertical field of view, degrees. */
export const FOV = 26;
const TAN = Math.tan(((FOV / 2) * Math.PI) / 180);

export type V3 = { x: number; y: number; z: number };

/**
 * How much of the stage stays clear round the fitted model, as fractions of
 * its height (top, bottom) and width (side). The bottom keeps a strip for
 * the drag hint, so it never sits on the site.
 */
export type Margin = { top: number; bottom: number; side: number };

export const MARGIN: Margin = { top: 0.06, bottom: 0.1, side: 0.04 };

/**
 * A fitted view. The eye looks along `-back` at the target, which sits
 * `right` and `up` of the origin in the camera's own plane.
 */
export type View = {
  yaw: number;
  pitch: number;
  aspect: number;
  /** Eye to target, model units. */
  distance: number;
  /** The target's offset along the camera's right axis. */
  right: number;
  /** The target's offset along the camera's up axis. */
  up: number;
};

/** Mutable scratch for {@link fitView}, so the frame loop allocates nothing. */
export type FitScratch = { cam: number[] };

export const fitScratch = (): FitScratch => ({ cam: [] });

/**
 * Where `v` (on the plinth, before the turn) sits in the camera's frame:
 * across, up and toward the eye, before the target's offset.
 */
function toCamera(v: V3, yaw: number, pitch: number, out: number[], i: number) {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  // The plinth's turn about its vertical axis, as three.js turns a group.
  const x = v.x * cy + v.z * sy;
  const z = -v.x * sy + v.z * cy;
  out[i * 3] = x;
  out[i * 3 + 1] = v.y * cp - z * sp;
  out[i * 3 + 2] = v.y * sp + z * cp;
}

/**
 * Fits a perspective eye at `pitch` above level to `points` turned by
 * `yaw`, so every point lands inside the stage less `margin`, as close as
 * that allows, and centred in the space left. A few rounds of solve and
 * recentre; exact enough to the pixel for a dozen points.
 */
export function fitView(
  points: readonly V3[],
  yaw: number,
  pitch: number,
  aspect: number,
  margin: Margin = MARGIN,
  out: View = { yaw, pitch, aspect, distance: 1, right: 0, up: 0 },
  scratch: FitScratch = fitScratch()
): View {
  const n = points.length;
  const cam = scratch.cam;
  for (let i = 0; i < n; i++) {
    const p = points[i];
    if (p) toCamera(p, yaw, pitch, cam, i);
  }
  const tanV = TAN;
  const tanH = TAN * Math.max(0.2, aspect);
  const xHalf = 1 - 2 * margin.side;
  const yHi = 1 - 2 * margin.top;
  const yLo = -1 + 2 * margin.bottom;
  const yMid = (yHi + yLo) / 2;
  let right = 0;
  let up = 0;
  let distance = 1;
  for (let round = 0; round < 8; round++) {
    distance = 0;
    let zSum = 0;
    for (let i = 0; i < n; i++) {
      const x = (cam[i * 3] ?? 0) - right;
      const y = (cam[i * 3 + 1] ?? 0) - up;
      const z = cam[i * 3 + 2] ?? 0;
      zSum += z;
      const dx = z + Math.abs(x) / (xHalf * tanH);
      const dy = z + (y >= 0 ? y / (yHi * tanV) : y / (yLo * tanV));
      distance = Math.max(distance, dx, dy);
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < n; i++) {
      const depth = distance - (cam[i * 3 + 2] ?? 0);
      const x = ((cam[i * 3] ?? 0) - right) / (depth * tanH);
      const y = ((cam[i * 3 + 1] ?? 0) - up) / (depth * tanV);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    const depth = distance - zSum / Math.max(1, n);
    right += ((minX + maxX) / 2) * depth * tanH;
    up += ((minY + maxY) / 2 - yMid) * depth * tanV;
  }
  // The last recentre moved the target: solve the distance once more for it.
  distance = 0;
  for (let i = 0; i < n; i++) {
    const x = (cam[i * 3] ?? 0) - right;
    const y = (cam[i * 3 + 1] ?? 0) - up;
    const z = cam[i * 3 + 2] ?? 0;
    distance = Math.max(
      distance,
      z + Math.abs(x) / (xHalf * tanH),
      z + (y >= 0 ? y / (yHi * tanV) : y / (yLo * tanV))
    );
  }
  out.yaw = yaw;
  out.pitch = pitch;
  out.aspect = aspect;
  out.distance = distance;
  out.right = right;
  out.up = up;
  return out;
}

export type Eye = { eye: V3; target: V3 };

/** The eye and the point it looks at, in the model's world (before the turn); fills `out` when given. */
export function eyeOf(
  view: View,
  out: Eye = { eye: { x: 0, y: 0, z: 0 }, target: { x: 0, y: 0, z: 0 } }
): Eye {
  const cp = Math.cos(view.pitch);
  const sp = Math.sin(view.pitch);
  out.target.x = view.right;
  out.target.y = view.up * cp;
  out.target.z = -view.up * sp;
  out.eye.x = out.target.x;
  out.eye.y = out.target.y + view.distance * sp;
  out.eye.z = out.target.z + view.distance * cp;
  return out;
}

/**
 * The point on the site's card (y = `level`) under a stage pixel, through
 * `view`: the inverse of {@link projector}, for setting a block down where
 * the reader clicked on the poster. Null when the ray misses the level.
 */
export function unproject(
  view: View,
  width: number,
  height: number,
  sx: number,
  sy: number,
  level: number
): { x: number; z: number } | null {
  const tanV = TAN;
  const tanH = TAN * view.aspect;
  const nx = (sx / width) * 2 - 1;
  const ny = 1 - (sy / height) * 2;
  const cp = Math.cos(view.pitch);
  const sp = Math.sin(view.pitch);
  // The ray in the camera's frame: across, up, toward the eye.
  const dx = nx * tanH;
  const dy = ny * tanV;
  // Camera axes in the turned world: right (1,0,0), up (0,cp,-sp), back (0,sp,cp).
  const { eye } = eyeOf(view);
  const dir = { x: dx, y: dy * cp - sp, z: -dy * sp - cp };
  if (Math.abs(dir.y) < 1e-6) return null;
  const t = (level - eye.y) / dir.y;
  if (t <= 0) return null;
  const wx = eye.x + dir.x * t;
  const wz = eye.z + dir.z * t;
  // Undo the plinth's turn.
  const cy = Math.cos(view.yaw);
  const sw = Math.sin(view.yaw);
  return { x: wx * cy - wz * sw, z: wx * sw + wz * cy };
}

/**
 * Projects a plinth point through `view` into a `width` by `height` stage,
 * in CSS pixels from its top left, with its distance from the eye (larger
 * is farther) for painter's order.
 */
export function projector(view: View, width: number, height: number) {
  const tanV = TAN;
  const tanH = TAN * view.aspect;
  const scratch: number[] = [0, 0, 0];
  return (v: V3) => {
    toCamera(v, view.yaw, view.pitch, scratch, 0);
    const depth = view.distance - (scratch[2] ?? 0);
    const x = ((scratch[0] ?? 0) - view.right) / (depth * tanH);
    const y = ((scratch[1] ?? 0) - view.up) / (depth * tanV);
    return {
      x: ((x + 1) / 2) * width,
      y: ((1 - y) / 2) * height,
      depth,
    };
  };
}
