import {
  CHEST,
  DH,
  drawerY,
  NARROW,
  poses,
  TABLE,
  type Pose,
  type SceneRoute,
  type Vec3,
} from "@/flavors/drawing-set/lib/scene/poses";

/**
 * The scene posters, drawn from the same data as the live scene: the chest
 * and the drafting table as boxes, seen from the route's pose (orbit angle,
 * target, field of view), in perspective. The live camera's distance depends
 * on the slot's aspect (`fitDistance`), which the server cannot know, so the
 * projection is computed at a nominal distance in "target plane" units (world
 * units at the orbit target's depth) and the poster CSS scales it with
 * container units exactly as `fitDistance` does: see `posterScale`.
 */

export type Tone = "ink" | "accent" | "faint";

/** An axis-aligned box, optionally on the drafting board (tilted about x). */
export type PosterBox = {
  at: Vec3;
  size: Vec3;
  tone?: Tone;
  onBoard?: boolean;
};

export type PosterFace = { points: [number, number][]; tone: Tone };

export type PosterDrawing = {
  faces: PosterFace[];
  /** Bounds in target-plane units, y up. */
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

const { W, H, D, N } = CHEST;
const FLOOR = -H / 2 - 0.45;
/** The nominal aspect used for the perspective shape (a wide hero slot). */
const NOMINAL_ASPECT = 2;
/** The live scene's wide-slot threshold (world.tsx WIDE_ASPECT). */
export const WIDE_ASPECT = 1.2;
/** fitDistance's margin. */
const MARGIN = 1.08;

const tanHalf = (fov: number) => Math.tan((fov * Math.PI) / 360);

/** The orbit distance fitDistance gives at `aspect`, for the wide framing. */
export function nominalDistance(pose: Pose, aspect = NOMINAL_ASPECT) {
  const t = tanHalf(pose.fov);
  const shift = Math.max(0, pose.shift ?? 0);
  const [fw, fh] = pose.frame;
  return Math.max(fh / 2 / t, fw / 2 / (t * aspect * (1 - shift))) * MARGIN;
}

export type Camera = { pos: Vec3; right: Vec3; up: Vec3; fwd: Vec3; d: number };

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

/** The live camera's placement for `pose` (world.tsx frame(), no inspect turn). */
export function poseCamera(pose: Pose, d = nominalDistance(pose)): Camera {
  const [tx, ty, tz] = pose.target;
  const pos: Vec3 = [
    tx + d * Math.cos(pose.el) * Math.sin(pose.az),
    ty + d * Math.sin(pose.el),
    tz + d * Math.cos(pose.el) * Math.cos(pose.az),
  ];
  const fwd = norm(sub(pose.target, pos));
  const right = norm(cross(fwd, [0, 1, 0]));
  const up = cross(right, fwd);
  return { pos, right, up, fwd, d };
}

/** A world point in target-plane units (x right, y up, origin at the target). */
export function project(camera: Camera, point: Vec3): [number, number] {
  const v = sub(point, camera.pos);
  const z = dot(v, camera.fwd);
  return [
    (dot(v, camera.right) * camera.d) / z,
    (dot(v, camera.up) * camera.d) / z,
  ];
}

const boardPoint = ([x, y, z]: Vec3): Vec3 => {
  const c = Math.cos(TABLE.tilt);
  const s = Math.sin(TABLE.tilt);
  return [TABLE.x + x, TABLE.y + y * c - z * s, TABLE.z + y * s + z * c];
};

const CORNERS: { normal: Vec3; corners: Vec3[] }[] = [
  {
    normal: [1, 0, 0],
    corners: [
      [1, -1, -1],
      [1, 1, -1],
      [1, 1, 1],
      [1, -1, 1],
    ],
  },
  {
    normal: [-1, 0, 0],
    corners: [
      [-1, -1, -1],
      [-1, -1, 1],
      [-1, 1, 1],
      [-1, 1, -1],
    ],
  },
  {
    normal: [0, 1, 0],
    corners: [
      [-1, 1, -1],
      [-1, 1, 1],
      [1, 1, 1],
      [1, 1, -1],
    ],
  },
  {
    normal: [0, -1, 0],
    corners: [
      [-1, -1, -1],
      [1, -1, -1],
      [1, -1, 1],
      [-1, -1, 1],
    ],
  },
  {
    normal: [0, 0, 1],
    corners: [
      [-1, -1, 1],
      [1, -1, 1],
      [1, 1, 1],
      [-1, 1, 1],
    ],
  },
  {
    normal: [0, 0, -1],
    corners: [
      [-1, -1, -1],
      [-1, 1, -1],
      [1, 1, -1],
      [1, -1, -1],
    ],
  },
];

function boxFaces(camera: Camera, box: PosterBox): PosterFace[] {
  const place = (p: Vec3) => (box.onBoard ? boardPoint(p) : p);
  const faces: PosterFace[] = [];
  for (const face of CORNERS) {
    const world = face.corners.map((c) =>
      place([
        box.at[0] + (c[0] * box.size[0]) / 2,
        box.at[1] + (c[1] * box.size[1]) / 2,
        box.at[2] + (c[2] * box.size[2]) / 2,
      ])
    );
    const centre = world.reduce<Vec3>(
      (acc, p) => [acc[0] + p[0] / 4, acc[1] + p[1] / 4, acc[2] + p[2] / 4],
      [0, 0, 0]
    );
    const tip = place([
      box.at[0] + (face.normal[0] * box.size[0]) / 2 + face.normal[0],
      box.at[1] + (face.normal[1] * box.size[1]) / 2 + face.normal[1],
      box.at[2] + (face.normal[2] * box.size[2]) / 2 + face.normal[2],
    ]);
    const normal = sub(tip, centre);
    // Back faces point away from the eye.
    if (dot(normal, sub(camera.pos, centre)) <= 1e-6) continue;
    faces.push({
      points: world.map((p) => project(camera, p)),
      tone: box.tone ?? "ink",
    });
  }
  return faces;
}

/** The drafting table: rails and legs first, then the board and its rule (draw order). */
function tableBoxes(): PosterBox[] {
  const legs = [
    [-1.4, -0.85],
    [1.4, -0.85],
    [-1.4, 0.85],
    [1.4, 0.85],
  ].map(([x = 0, z = 0]): PosterBox => {
    const top = TABLE.y - z * Math.sin(TABLE.tilt) - 0.03;
    return {
      at: [TABLE.x + x, (top + FLOOR) / 2, z],
      size: [0.08, top - FLOOR, 0.08],
    };
  });
  return [
    { at: [TABLE.x, -1.25, -0.85], size: [2.8, 0.06, 0.06] },
    ...legs,
    { at: [TABLE.x, -1.25, 0.85], size: [2.8, 0.06, 0.06] },
    { at: [0, 0, 0], size: [3.2, 0.06, 2.2], onBoard: true },
    {
      at: [0, 0.045, 0.35],
      size: [3.3, 0.03, 0.08],
      onBoard: true,
      tone: "faint",
    },
  ];
}

/** The plan chest with `pose.drawer` pulled out by `pose.open` (draw order, back to front). */
function chestBoxes(pose: Pose): PosterBox[] {
  const legs = [
    [-W / 2 + 0.12, -D / 2 + 0.12],
    [W / 2 - 0.12, -D / 2 + 0.12],
    [-W / 2 + 0.12, D / 2 - 0.12],
    [W / 2 - 0.12, D / 2 - 0.12],
  ].map(([x = 0, z = 0]): PosterBox => ({
    at: [x, -H / 2 - 0.22, z],
    size: [0.08, 0.45, 0.08],
  }));
  const boxes: PosterBox[] = [
    ...legs,
    { at: [0, 0, 0], size: [W, H, D] },
    { at: [0, H / 2 + 0.04, 0], size: [W + 0.08, 0.08, D + 0.08] },
  ];
  const front = (k: number, open: number, tone: Tone): PosterBox[] => {
    const y = drawerY(k);
    return [
      {
        at: [0, y, D / 2 - 0.03 + open],
        size: [W - 0.1, DH - 0.05, 0.06],
        tone,
      },
      { at: [0, y + 0.05, D / 2 + 0.01 + open], size: [0.4, 0.09, 0.02], tone },
      {
        at: [0, y - 0.08, D / 2 + 0.03 + open],
        size: [0.7, 0.035, 0.05],
        tone,
      },
    ];
  };
  for (let k = 0; k < N; k++) {
    if (k !== pose.drawer || pose.open <= 0) boxes.push(...front(k, 0, "ink"));
  }
  // The pulled drawer is nearest the eye, so it goes last: the part of its
  // tray that is out of the carcass, then its front.
  if (pose.drawer !== null && pose.open > 0) {
    const y = drawerY(pose.drawer);
    boxes.push(
      {
        at: [0, y - DH * 0.15, D / 2 + (pose.open - 0.06) / 2],
        size: [W - 0.16, DH * 0.55, pose.open - 0.06],
        tone: "faint",
      },
      ...front(pose.drawer, pose.open, "accent")
    );
  }
  return boxes;
}

/** The route's ensemble, projected: the table first (it is farther at every pose), then the chest. */
export function poseDrawing(route: SceneRoute): PosterDrawing {
  const pose = poses[route];
  const camera = poseCamera(pose);
  const faces = [...tableBoxes(), ...chestBoxes(pose)].flatMap((box) =>
    boxFaces(camera, box)
  );
  const xs = faces.flatMap((f) => f.points.map(([x]) => x));
  const ys = faces.flatMap((f) => f.points.map(([, y]) => y));
  return {
    faces,
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  };
}

/**
 * CSS pixels per target-plane unit at the live camera's distance, as a CSS
 * length, for wide and narrow slots. fitDistance gives
 * d = 1.08 * max(fh / 2t, fw / (2t * aspect * (1 - shift))), and a target-plane
 * unit spans height / (2 d t) px, so the scale is
 * min(height / (1.08 fh), width * (1 - shift) / (1.08 fw)).
 */
export function posterScale(route: SceneRoute) {
  const pose = poses[route];
  const [fw, fh] = pose.frame;
  const wideShift = pose.shift ?? 0;
  const narrowShift = pose.narrowShift ?? NARROW.shift;
  const k = (frameW: number, shift: number) =>
    `min(${(100 / (MARGIN * fh)).toFixed(4)}cqh, ${((100 * (1 - Math.max(0, shift))) / (MARGIN * frameW)).toFixed(4)}cqw)`;
  return {
    wide: k(fw, wideShift),
    narrow: k(fw * (pose.narrowFit ?? NARROW.fit), narrowShift),
    wideShift,
    narrowShift,
  };
}
