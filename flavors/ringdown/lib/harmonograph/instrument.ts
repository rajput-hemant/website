/**
 * The instrument: a three-pendulum harmonograph on a turned table, as a
 * list of plain solids (boxes and turned cylinders) in table units, y up
 * and z towards the viewer. The live scene builds its meshes from it, and
 * the engraving (the poster, the print) projects the same solids through
 * the same camera, so the two agree to the pixel where it matters: the
 * card, the pen and the lettered parts.
 */
export type Vec3 = readonly [number, number, number];

export type Material = "wood" | "endgrain" | "brass" | "steel" | "paper";

/**
 * What a solid moves with: the table stands still; each pendulum tilts
 * about its gimbal; the card rides on the table pendulum.
 */
export type Rig = "table" | "a" | "b" | "c" | "card";

export type Solid =
  | {
      kind: "box";
      rig: Rig;
      material: Material;
      center: Vec3;
      size: Vec3;
    }
  | {
      kind: "turned";
      rig: Rig;
      material: Material;
      /** The centre of its foot. */
      base: Vec3;
      height: number;
      rBottom: number;
      rTop: number;
    };

/** Gimbals on the table top: the pen's two pendulums behind, the table's in front. */
export const PIVOTS: Record<"a" | "b" | "c", Vec3> = {
  a: [-0.84, 0, -0.4],
  b: [0.84, 0, -0.4],
  c: [0, 0, 0.26],
};

/** The card's centre at rest, its surface height and the figure's half width on it. */
export const CARD: { center: Vec3; half: number; figure: number } = {
  center: [0, 0.112, 0.26],
  half: 0.42,
  figure: 0.355,
};

/** Where each pendulum's top (the arm's root) sits at rest. */
export const ARM_ROOT_Y = 0.47;
/** The pen block's height above the card. */
export const PEN_BLOCK_Y = 0.26;

/** How far a pendulum's top moves per unit of the figure: drawn small. */
export const TOP_TRAVEL = 0.16;

/** The table pendulum's weight: the heaviest. */
const C_WEIGHT_R = 0.17;

/** The radius of a pen pendulum's gimbal plate on the table top. */
const GIMBAL_R = 0.1;

/** The table's top surface is y = 0; its slab and apron below. */
const TOP_T = 0.09;
const APRON_H = 0.16;
const LEG_X = 1.14;
const LEG_Z = 0.62;

const box = (
  rig: Rig,
  material: Material,
  center: Vec3,
  size: Vec3
): Solid => ({ kind: "box", rig, material, center, size });

const turned = (
  rig: Rig,
  material: Material,
  base: Vec3,
  height: number,
  rBottom: number,
  rTop = rBottom
): Solid => ({ kind: "turned", rig, material, base, height, rBottom, rTop });

/** A turned table leg: a collar, a long taper, a bead and a foot taper. */
function leg(x: number, z: number): Solid[] {
  const y0 = -TOP_T - APRON_H;
  return [
    turned("table", "wood", [x, y0 - 0.16, z], 0.16, 0.07, 0.07),
    turned("table", "wood", [x, y0 - 0.22, z], 0.06, 0.05, 0.075),
    turned("table", "wood", [x, y0 - 1.12, z], 0.9, 0.04, 0.056),
    turned("table", "wood", [x, y0 - 1.2, z], 0.08, 0.066, 0.066),
    turned("table", "wood", [x, y0 - 2.5, z], 1.3, 0.028, 0.046),
  ];
}

/** One pendulum: the rod above and below the table, its weight and its collar. */
function pendulum(rig: "a" | "b" | "c", weight: number): Solid[] {
  const [x, , z] = PIVOTS[rig];
  const under = -TOP_T - APRON_H - 0.02;
  const solids: Solid[] = [
    turned(rig, "steel", [x, -2.05, z], under + 2.05, 0.012),
    turned(rig, "brass", [x, -1.86, z], 0.05, weight * 0.66, weight),
    turned(rig, "brass", [x, -1.81, z], 0.34, weight),
    turned(rig, "brass", [x, -1.47, z], 0.05, weight, weight * 0.66),
    turned(rig, "brass", [x, -1.42, z], 0.06, 0.03, 0.03),
  ];
  if (rig !== "c") {
    solids.push(
      turned(rig, "steel", [x, 0.03, z], ARM_ROOT_Y - 0.06, 0.012),
      turned(rig, "brass", [x, ARM_ROOT_Y - 0.06, z], 0.06, 0.036, 0.03)
    );
  } else {
    solids.push(turned(rig, "steel", [x, 0.03, z], 0.05, 0.02));
  }
  return solids;
}

/** Every solid, far parts first within each group. */
export const SOLIDS: readonly Solid[] = [
  ...leg(-LEG_X, -LEG_Z),
  ...leg(LEG_X, -LEG_Z),
  ...pendulum("a", 0.13),
  ...pendulum("b", 0.13),
  ...pendulum("c", C_WEIGHT_R),
  ...leg(-LEG_X, LEG_Z),
  ...leg(LEG_X, LEG_Z),
  box("table", "endgrain", [0, -TOP_T - APRON_H / 2, 0], [2.4, APRON_H, 1.38]),
  box("table", "wood", [0, -TOP_T / 2, 0], [2.66, TOP_T, 1.66]),
  turned("table", "brass", [PIVOTS.a[0], 0, PIVOTS.a[2]], 0.03, GIMBAL_R, 0.09),
  turned("table", "brass", [PIVOTS.b[0], 0, PIVOTS.b[2]], 0.03, GIMBAL_R, 0.09),
  turned("table", "brass", [PIVOTS.c[0], 0, PIVOTS.c[2]], 0.03, 0.12, 0.11),
  box(
    "card",
    "wood",
    [CARD.center[0], 0.07, CARD.center[2]],
    [CARD.half * 2 + 0.08, 0.03, CARD.half * 2 + 0.08]
  ),
  box(
    "card",
    "paper",
    [CARD.center[0], CARD.center[1] - 0.013, CARD.center[2]],
    [CARD.half * 2, 0.012, CARD.half * 2]
  ),
];

/** The pen: a steel point under a brass block, where the two arms meet. */
export const PEN = {
  tip: CARD.center[1],
  block: PEN_BLOCK_Y,
  radius: 0.032,
};

/** A table point to a pen point on the card, from figure units. */
export function cardPoint(fx: number, fy: number): [number, number, number] {
  return [
    CARD.center[0] + fx * CARD.figure,
    CARD.center[1],
    CARD.center[2] - fy * CARD.figure,
  ];
}

/* ----------------------------------------------------------------------- */

export type Shape = "wide" | "tall";

/**
 * One camera and the drawing it makes: wide (2:1, from 768px) and tall
 * (4:5). `width` and `height` are the drawing's own units, and the
 * labels' circle is `label` of them across.
 */
export type Frame = {
  shape: Shape;
  width: number;
  height: number;
  eye: Vec3;
  target: Vec3;
  /** Vertical field of view, degrees. */
  fov: number;
  /** The lettered parts' circle diameter, in drawing units. */
  label: number;
};

export const FRAMES: Record<Shape, Frame> = {
  wide: {
    shape: "wide",
    width: 1000,
    height: 500,
    eye: [0.22, 2.45, 3.05],
    target: [-0.04, -0.47, 0.04],
    fov: 30.5,
    label: 26,
  },
  tall: {
    shape: "tall",
    width: 800,
    height: 1000,
    eye: [0.25, 2.9, 4.6],
    target: [0.0, -1.0, 0.0],
    fov: 39,
    label: 46,
  },
};

/** The frame for a canvas of this aspect (width / height). */
export const frameFor = (aspect: number): Frame =>
  aspect >= 1.2 ? FRAMES.wide : FRAMES.tall;

type Basis = {
  eye: Vec3;
  r: [number, number, number];
  u: [number, number, number];
  f: [number, number, number];
  /** tan(fov / 2) */
  t: number;
  aspect: number;
};

const bases = new Map<Frame, Basis>();

function basisOf(frame: Frame): Basis {
  const cached = bases.get(frame);
  if (cached) return cached;
  const [ex, ey, ez] = frame.eye;
  let fx = frame.target[0] - ex;
  let fy = frame.target[1] - ey;
  let fz = frame.target[2] - ez;
  const fl = Math.hypot(fx, fy, fz);
  fx /= fl;
  fy /= fl;
  fz /= fl;
  // right = f x up(0,1,0)
  let rx = -fz;
  const ry = 0;
  let rz = fx;
  const rl = Math.hypot(rx, rz);
  rx /= rl;
  rz /= rl;
  // up = r x f
  const ux = ry * fz - rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy - ry * fx;
  const b: Basis = {
    eye: frame.eye,
    r: [rx, ry, rz],
    u: [ux, uy, uz],
    f: [fx, fy, fz],
    t: Math.tan((frame.fov * Math.PI) / 360),
    aspect: frame.width / frame.height,
  };
  bases.set(frame, b);
  return b;
}

/**
 * A table point to drawing units through the frame's camera, written into
 * `out` as [x, y, depth]. The same pinhole as three's PerspectiveCamera
 * looking from `eye` at `target` with y up.
 */
export function project(
  frame: Frame,
  p: Vec3 | number[],
  out: number[] = [0, 0, 0]
): number[] {
  const b = basisOf(frame);
  const dx = (p[0] ?? 0) - b.eye[0];
  const dy = (p[1] ?? 0) - b.eye[1];
  const dz = (p[2] ?? 0) - b.eye[2];
  const cx = dx * b.r[0] + dy * b.r[1] + dz * b.r[2];
  const cy = dx * b.u[0] + dy * b.u[1] + dz * b.u[2];
  const cz = dx * b.f[0] + dy * b.f[1] + dz * b.f[2];
  const nx = cx / (cz * b.t * b.aspect);
  const ny = cy / (cz * b.t);
  out[0] = ((nx + 1) / 2) * frame.width;
  out[1] = ((1 - ny) / 2) * frame.height;
  out[2] = cz;
  return out;
}

/** The corners of a box, or two rings round a turned solid. */
export function outlinePoints(s: Solid, segments = 28): Vec3[] {
  if (s.kind === "box") {
    const [cx, cy, cz] = s.center;
    const [w, h, d] = s.size;
    const pts: Vec3[] = [];
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const sz of [-1, 1])
          pts.push([cx + (sx * w) / 2, cy + (sy * h) / 2, cz + (sz * d) / 2]);
    return pts;
  }
  const [bx, by, bz] = s.base;
  const pts: Vec3[] = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const c = Math.cos(a);
    const n = Math.sin(a);
    pts.push([bx + c * s.rBottom, by, bz + n * s.rBottom]);
    pts.push([bx + c * s.rTop, by + s.height, bz + n * s.rTop]);
  }
  return pts;
}

export const centerOf = (s: Solid): Vec3 =>
  s.kind === "box"
    ? s.center
    : [s.base[0], s.base[1] + s.height / 2, s.base[2]];

type P2 = [number, number];

/** Andrew's monotone chain: the convex hull, anticlockwise on screen. */
export function hull(points: readonly P2[]): P2[] {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return pts;
  const cross = (o: P2, a: P2, b: P2) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: P2[] = [];
  for (const p of pts) {
    while (lower.length >= 2) {
      const a = lower[lower.length - 2];
      const b = lower[lower.length - 1];
      if (a && b && cross(a, b, p) <= 0) lower.pop();
      else break;
    }
    lower.push(p);
  }
  const upper: P2[] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    if (!p) continue;
    while (upper.length >= 2) {
      const a = upper[upper.length - 2];
      const b = upper[upper.length - 1];
      if (a && b && cross(a, b, p) <= 0) upper.pop();
      else break;
    }
    upper.push(p);
  }
  upper.pop();
  lower.pop();
  return [...lower, ...upper];
}

/* ----------------------------------------------------------------------- */

/** The lettered parts, as the catalogue's figure names them. */
export type PartLetter = "A" | "B" | "C" | "D" | "E";

export const PARTS: readonly {
  letter: PartLetter;
  name: string;
  anchor: Vec3;
  /** The way its letter would rather sit, radians on the page (y down). */
  prefer: number;
}[] = [
  {
    letter: "A",
    name: "Pendulum for the pen, across",
    // The gimbal's brass plate on the table: it never moves, so the letter
    // stays on its part while the rod above it swings.
    anchor: [PIVOTS.a[0] - GIMBAL_R, 0.015, PIVOTS.a[2]],
    prefer: Math.PI,
  },
  {
    letter: "B",
    name: "Pendulum for the pen, along",
    anchor: [PIVOTS.b[0] + GIMBAL_R, 0.015, PIVOTS.b[2]],
    prefer: 0,
  },
  {
    letter: "C",
    name: "Pendulum for the table, hung for featured work",
    // The weight's flank, so the letter sits beside it, not over it.
    anchor: [PIVOTS.c[0] + C_WEIGHT_R, -1.64, PIVOTS.c[2]],
    prefer: 0,
  },
  {
    letter: "D",
    name: "Pen and its arms",
    anchor: [
      (PIVOTS.a[0] + CARD.center[0]) / 2,
      (ARM_ROOT_Y + PEN_BLOCK_Y) / 2,
      (PIVOTS.a[2] + CARD.center[2]) / 2,
    ],
    prefer: -Math.PI / 2,
  },
  {
    letter: "E",
    name: "Card",
    anchor: [
      CARD.center[0] - CARD.half,
      CARD.center[1],
      CARD.center[2] + CARD.half,
    ],
    prefer: (Math.PI * 3) / 4,
  },
];
