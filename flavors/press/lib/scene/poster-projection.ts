import type { Pose } from "./poses";

/**
 * The press as the live camera sees it, for the poster (site/scene-poster.tsx):
 * the same parts, sizes, pose and camera as `scene/world.tsx`, projected by
 * hand into the poster's 560 by 460 drawing, so the poster and the first
 * live frame are one picture. No three.js: the server draws this.
 *
 * Keep the numbers here in step with world.tsx; the unit test checks the
 * projection against a reference camera.
 */

export type Pt = readonly [number, number];
type V3 = readonly [number, number, number];

/** The poster's drawing, which is also the slot's aspect. */
export const POSTER_W = 560;
export const POSTER_H = 460;

/** world.tsx: sheet width and depth, drum radius, frame and board sizes. */
export const PRESS = {
  W: 2.6,
  D: 2.3,
  R: 0.34,
  FOV: 30,
  AIM: [0.42, 0.05, 0.75],
  VIEW: [0.14, 0.62, 0.77],
  DISTANCE: 8.2,
  DRUM_HALF: 1.7,
  FRAME_X: 1.86,
  BOARD_TILT: -0.95,
  BOARD_DEPTH: 1.7,
} satisfies Record<string, number | V3>;

/** The print canvas (scene/print.ts), mapped onto the sheet. */
export const CANVAS = { width: 1024, height: 906 };

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** A camera looking at AIM from along VIEW, three.js conventions (y up, fov vertical). */
export function pressCamera(aspect = POSTER_W / POSTER_H) {
  const view = norm(PRESS.VIEW);
  const distance = PRESS.DISTANCE * Math.max(1, POSTER_W / POSTER_H / aspect);
  const eye: V3 = [
    PRESS.AIM[0] + view[0] * distance,
    PRESS.AIM[1] + view[1] * distance,
    PRESS.AIM[2] + view[2] * distance,
  ];
  const forward = norm(sub(PRESS.AIM, eye));
  const right = norm(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const t = Math.tan((PRESS.FOV * Math.PI) / 360);
  /** A world point to poster coordinates (y down), with its depth. */
  return (p: V3): { x: number; y: number; depth: number } => {
    const v = sub(p, eye);
    const depth = dot(v, forward);
    const nx = dot(v, right) / (depth * t * aspect);
    const ny = dot(v, up) / (depth * t);
    return {
      x: ((nx + 1) / 2) * POSTER_W,
      y: ((1 - ny) / 2) * POSTER_H,
      depth,
    };
  };
}

/** Andrew's monotone chain: the outline of a set of points. */
export function hull(points: readonly Pt[]): Pt[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const turn = (o: Pt, a: Pt, b: Pt) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Pt[] = [];
  for (const q of p) {
    while (lower.length >= 2) {
      const a = lower[lower.length - 2];
      const b = lower[lower.length - 1];
      if (!a || !b || turn(a, b, q) > 0) break;
      lower.pop();
    }
    lower.push(q);
  }
  const upper: Pt[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    if (!q) continue;
    while (upper.length >= 2) {
      const a = upper[upper.length - 2];
      const b = upper[upper.length - 1];
      if (!a || !b || turn(a, b, q) > 0) break;
      upper.pop();
    }
    upper.push(q);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

/** An SVG `matrix(a b c d e f)`. */
export type Affine = readonly [number, number, number, number, number, number];

export type PosterPress = {
  ground: { cx: number; cy: number; rx: number; ry: number };
  board: Pt[];
  frames: Pt[][];
  /** P2 under the sheet, then P1 over it. */
  drums: { p1: Pt[]; p2: Pt[]; p1Shine: Pt[]; p2Shine: Pt[] };
  /** The sheet's printed face, and the back of the peeled corner over it. */
  sheet: Pt[];
  curl: Pt[];
  /** Print canvas pixels to poster coordinates, per part of the print: SVG matrices. */
  print: { glyph: Affine; body: Affine; slug: Affine };
  /** Where the live callouts point (world.tsx `placeCallouts`). */
  anchors: { p1: Pt; p2: Pt; sheet: Pt };
};

/**
 * The press at rest in `pose`, projected: what the live scene draws on its
 * first settled frame in a 560 by 460 slot (no lean, no feed, the pose's
 * own yaw and peel).
 */
export function projectPress(pose: Pick<Pose, "yaw" | "peel">): PosterPress {
  const { W, D, R } = PRESS;
  const cam = pressCamera();
  const cos = Math.cos(pose.yaw);
  const sin = Math.sin(pose.yaw);
  // The rig turns about y (rig.rotation.set(0, yaw, 0)).
  const rig = (p: V3): V3 => [
    p[0] * cos + p[2] * sin,
    p[1],
    -p[0] * sin + p[2] * cos,
  ];
  const at = (p: V3): Pt => {
    const q = cam(rig(p));
    return [round(q.x), round(q.y)];
  };

  const drum = (y: number) => {
    const pts: Pt[] = [];
    for (const x of [-PRESS.DRUM_HALF, PRESS.DRUM_HALF]) {
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        pts.push(at([x, y + R * Math.cos(a), R * Math.sin(a)]));
      }
    }
    return hull(pts);
  };
  // The key light's band along a drum: a line just over its crown, toward the camera.
  const shine = (y: number): Pt[] => [
    at([-1.6, y + R * Math.cos(0.5), R * Math.sin(0.5)]),
    at([1.6, y + R * Math.cos(0.5), R * Math.sin(0.5)]),
  ];

  const frame = (x: number) => {
    const h = (4 * R + 0.42) / 2;
    const pts: Pt[] = [];
    for (const dx of [-0.045, 0.045])
      for (const dy of [-h, h])
        for (const dz of [-0.31, 0.31]) pts.push(at([x + dx, dy, dz]));
    return hull(pts);
  };

  const tilt = PRESS.BOARD_TILT;
  const boardAt = (x: number, y: number): Pt =>
    at([x, y * Math.cos(tilt), y * Math.sin(tilt)]);
  const board = [
    boardAt(-W / 2, 0),
    boardAt(W / 2, 0),
    boardAt(W / 2, PRESS.BOARD_DEPTH),
    boardAt(-W / 2, PRESS.BOARD_DEPTH),
  ];

  // The sheet's bend (world.tsx `bend`): the far corner curled back along the diagonal.
  const p = Math.min(1, Math.max(0, pose.peel));
  const reach = 0.06 + p * 1.15;
  const r = 0.16 + p * 0.14;
  const cx = W / 2;
  const cz = D;
  const nl = Math.hypot(W, D);
  const nx = -W / nl;
  const nz = -D / nl;
  const bent = (x: number, z: number): V3 => {
    const q = reach - ((x - cx) * nx + (z - cz) * nz);
    let k = 0;
    let h = 0;
    if (q > 0) {
      const th = q / r;
      const along = th < Math.PI ? r * Math.sin(th) : -(q - Math.PI * r);
      h = th < Math.PI ? r * (1 - Math.cos(th)) : 2 * r;
      k = q - along;
    }
    return [x + nx * k, 0.004 + h, z + nz * k];
  };
  const edge = (from: V3, to: V3, n = 24): Pt[] =>
    Array.from({ length: n }, (_, i) => {
      const t = i / n;
      return at(
        bent(from[0] + (to[0] - from[0]) * t, from[2] + (to[2] - from[2]) * t)
      );
    });
  const sheet = [
    ...edge([-W / 2, 0, 0], [W / 2, 0, 0]),
    ...edge([W / 2, 0, 0], [W / 2, 0, D]),
    ...edge([W / 2, 0, D], [-W / 2, 0, D]),
    ...edge([-W / 2, 0, D], [-W / 2, 0, 0]),
  ];
  // The part turned past upright shows its back: past a quarter turn of the curl.
  const turned = reach - (r * Math.PI) / 2;
  let curl: Pt[] = [];
  if (turned > 0) {
    // Where `(x - cx) nx + (z - cz) nz = turned` meets the two edges at the corner.
    const ze = Math.max(0, Math.min(D, cz - turned / -nz));
    const xe = Math.max(-W / 2, Math.min(W / 2, cx - turned / -nx));
    curl = [
      ...edge([cx, 0, ze], [cx, 0, cz], 12),
      ...edge([cx, 0, cz], [xe, 0, cz], 12),
      ...edge([xe, 0, cz], [cx, 0, ze], 12),
    ];
  }

  // Canvas pixels to the flat sheet: x across W from the left, y down from the nip.
  const canvasAt = (px: number, py: number) =>
    cam(
      rig([-W / 2 + (px / CANVAS.width) * W, 0.004, (py / CANVAS.height) * D])
    );
  // Perspective is not affine: each part of the print gets the sheet's
  // local mapping at its own centre, which is exact there and close nearby.
  const local = (px: number, py: number): Affine => {
    const o = canvasAt(px, py);
    const ex = canvasAt(px + 50, py);
    const ey = canvasAt(px, py + 50);
    const a = (ex.x - o.x) / 50;
    const b = (ex.y - o.y) / 50;
    const c = (ey.x - o.x) / 50;
    const d = (ey.y - o.y) / 50;
    return [
      round(a, 4),
      round(b, 4),
      round(c, 4),
      round(d, 4),
      round(o.x - a * px - c * py),
      round(o.y - b * px - d * py),
    ];
  };
  const print = {
    glyph: local(280, 260),
    body: local(560, 560),
    slug: local(300, 852),
  };

  const g0 = cam(rig([0, -2 * R - 0.24, 0.9]));
  const gx = cam(rig([2.6, -2 * R - 0.24, 0.9]));
  const gz = cam(rig([0, -2 * R - 0.24, 0.9 + 2.2]));

  return {
    ground: {
      cx: round(g0.x),
      cy: round(g0.y),
      rx: round(Math.abs(gx.x - g0.x)),
      ry: round(Math.abs(gz.y - g0.y)),
    },
    board,
    frames: [frame(-PRESS.FRAME_X), frame(PRESS.FRAME_X)],
    drums: {
      p1: drum(R + 0.005),
      p2: drum(-R - 0.005),
      p1Shine: shine(R + 0.005),
      p2Shine: shine(-R - 0.005),
    },
    sheet,
    curl,
    print,
    anchors: {
      p1: at([1.2, R + 0.12, R * 0.92]),
      p2: at([1.35, -R + 0.12, R * 0.92]),
      sheet: at([W * 0.22, 0.004, D * 0.62]),
    },
  };
}

function round(n: number, digits = 1) {
  const k = 10 ** digits;
  return Math.round(n * k) / k;
}

/** Points as an SVG `points` attribute. */
export const svgPoints = (pts: readonly Pt[]) =>
  pts.map(([x, y]) => `${x},${y}`).join(" ");
