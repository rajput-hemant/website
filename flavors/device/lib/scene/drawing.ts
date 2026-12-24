import { COLS, ROWS } from "../display";
import type { Levels } from "../product";
import {
  ANCHORS,
  DIAL,
  DOTS,
  FADERS,
  faderX,
  FOOT,
  GRILLE_HOLES,
  GRILLE_R,
  LIFT,
  PARTS,
  RATING,
  SHELL,
  TOP,
  type AnchorId,
  type Finish,
  type Part,
} from "./model";
import { projector, type Pose } from "./poses";

/**
 * The poster: the unit drawn flat from the same parts and the same camera
 * as the 3D scene. Each part is a footprint extruded upwards; in a
 * perspective view its visible sides are the convex hull of its bottom and
 * top outlines, so a part draws as that hull (shaded) with its top face
 * over it. Pure, so it renders on the server and is tested without a DOM.
 */

type Pt = { x: number; y: number };

export type Shape = {
  id: string;
  finish: Finish;
  /** The sides, shaded, then the top face. */
  hull: Pt[];
  top: Pt[];
};

export type Drawing = {
  width: number;
  height: number;
  shapes: Shape[];
  /** The display's dot grid as an SVG matrix from grid units to the drawing. */
  display: readonly [number, number, number, number, number, number];
  holes: { x: number; y: number; rx: number; ry: number }[];
  /** Dashed assembly lines between layers, when exploded. */
  guides: [Pt, Pt][];
  /** Where the unit meets the floor, for the contact shadow. */
  floor: { cx: number; cy: number; rx: number; ry: number };
};

export const DRAWING_WIDTH = 1200;

/** Footprint outline in plan: a rounded rectangle or a circle. */
export function footprint(
  part: Pick<Part, "shape" | "x" | "z" | "w" | "d" | "r">
) {
  const out: { x: number; z: number }[] = [];
  if (part.shape === "cylinder") {
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      out.push({
        x: part.x + Math.cos(a) * part.r,
        z: part.z + Math.sin(a) * part.r,
      });
    }
    return out;
  }
  const r = Math.min(part.r, part.w / 2, part.d / 2);
  const hx = part.w / 2 - r;
  const hz = part.d / 2 - r;
  const corners = [
    { cx: hx, cz: hz, a0: 0 },
    { cx: -hx, cz: hz, a0: Math.PI / 2 },
    { cx: -hx, cz: -hz, a0: Math.PI },
    { cx: hx, cz: -hz, a0: (Math.PI * 3) / 2 },
  ];
  for (const corner of corners) {
    for (let i = 0; i <= 4; i++) {
      const a = corner.a0 + (i / 4) * (Math.PI / 2);
      out.push({
        x: part.x + corner.cx + Math.cos(a) * r,
        z: part.z + corner.cz + Math.sin(a) * r,
      });
    }
  }
  return out;
}

/** Andrew's monotone chain. */
export function hull(points: readonly Pt[]): Pt[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  if (sorted.length < 3) return sorted;
  const turn = (o: Pt, a: Pt, b: Pt) =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: Pt[] = [];
  for (const p of sorted) {
    while (lower.length >= 2) {
      const a = lower[lower.length - 2];
      const b = lower[lower.length - 1];
      if (!a || !b || turn(a, b, p) > 0) break;
      lower.pop();
    }
    lower.push(p);
  }
  const upper: Pt[] = [];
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

/** How far a part rises at this much explode. */
export const liftOf = (part: Pick<Part, "layer">, explode: number) =>
  LIFT[part.layer] * explode;

/** Program-driven parts: the fader caps, placed for the given levels. */
export function faderParts(levels: Levels): Part[] {
  return FADERS.z.map((z, i) => ({
    id: `fader-${i}`,
    layer: "plate",
    finish: "fader",
    shape: "box",
    x: faderX(levels[i] ?? 0),
    z,
    y: TOP,
    w: FADERS.cap.w,
    d: FADERS.cap.d,
    h: FADERS.cap.h,
    r: 0.018,
  }));
}

/**
 * The dial's turn for a selected program, clockwise from twelve o'clock seen
 * from above: one detent per program, so a full turn walks the whole range.
 */
export const detent = (count: number) => (Math.PI * 2) / Math.max(1, count);
export const dialAngle = (selected: number, count: number) =>
  selected * detent(count);

type ToPt = (x: number, y: number, z: number) => Pt;

function pointMapper(pose: Pose): ToPt {
  const width = DRAWING_WIDTH;
  const height = Math.round(width / pose.aspect);
  const project = projector(pose);
  return (x, y, z) => {
    const p = project([x, y, z]);
    return { x: +(p.x * width).toFixed(1), y: +(p.y * height).toFixed(1) };
  };
}

function shapeOf(part: Part, explode: number, toPt: ToPt): Shape {
  const lift = liftOf(part, explode);
  const plan = footprint(part);
  const bottom = plan.map((p) => toPt(p.x, part.y + lift, p.z));
  const top = plan.map((p) => toPt(p.x, part.y + part.h + lift, p.z));
  return {
    id: part.id,
    finish: part.finish,
    hull: hull([...bottom, ...top]),
    top,
  };
}

/** The fader caps for a program's levels, front to back, drawn over the rest. */
export function drawFaders(pose: Pose, levels: Levels): Shape[] {
  const toPt = pointMapper(pose);
  return faderParts(levels)
    .reverse()
    .map((part) => shapeOf(part, pose.explode, toPt));
}

/**
 * How far each drawn cap travels to the top stop and to the bottom stop from
 * the program's levels, in drawing units, front to back as `drawFaders`
 * lists them: the drawn unit's motor test slides each cap by these.
 */
export function faderTravel(
  pose: Pose,
  levels: Levels
): { top: Pt; bottom: Pt }[] {
  const centre = (shape: Shape) => {
    const n = Math.max(1, shape.top.length);
    let x = 0;
    let y = 0;
    for (const p of shape.top) {
      x += p.x;
      y += p.y;
    }
    return { x: x / n, y: y / n };
  };
  const home = drawFaders(pose, levels).map(centre);
  const up = drawFaders(pose, [1, 1, 1]).map(centre);
  const down = drawFaders(pose, [0, 0, 0]).map(centre);
  return home.map((h, i) => {
    const a = up[i] ?? h;
    const b = down[i] ?? h;
    return {
      top: { x: +(a.x - h.x).toFixed(1), y: +(a.y - h.y).toFixed(1) },
      bottom: { x: +(b.x - h.x).toFixed(1), y: +(b.y - h.y).toFixed(1) },
    };
  });
}

/** The dial's index line for a selected program, centre to rim on its top. */
export function dialIndex(
  pose: Pose,
  selected: number,
  count: number
): [Pt, Pt] {
  const toPt = pointMapper(pose);
  const angle = dialAngle(selected, count);
  const y = TOP + DIAL.h + LIFT.plate * pose.explode + 0.002;
  const at = (k: number) =>
    toPt(
      DIAL.x + Math.sin(angle) * DIAL.r * k,
      y,
      DIAL.z - Math.cos(angle) * DIAL.r * k
    );
  return [at(0.35), at(0.88)];
}

export function drawUnit(pose: Pose): Drawing {
  const width = DRAWING_WIDTH;
  const height = Math.round(width / pose.aspect);
  const project = projector(pose);
  const toPt = pointMapper(pose);
  const explode = pose.explode;
  const parts = PARTS.filter((part) => !part.inside || explode > 0.01);

  const order = (part: Part) => {
    const layer = ["shell", "cell", "board", "plate"].indexOf(part.layer);
    // Flat parts lie on the plate under the raised ones.
    const raised = part.id === "plate" ? -1 : part.h > 0.02 ? 1 : 0;
    const depth = project([part.x, part.y, part.z]).depth;
    return { layer, raised, depth };
  };
  const sorted = parts
    .map((part) => ({ part, key: order(part) }))
    .sort(
      (a, b) =>
        a.key.layer - b.key.layer ||
        a.key.raised - b.key.raised ||
        b.key.depth - a.key.depth
    )
    .map(({ part }) => part);

  const shapes = sorted.map((part) => shapeOf(part, explode, toPt));

  const plateLift = LIFT.plate * explode;
  const gridAt = (u: number, v: number) =>
    toPt(
      DOTS.x0 + u * DOTS.pitch,
      TOP + plateLift + 0.003,
      DOTS.z0 + v * DOTS.pitch
    );
  const o = gridAt(0, 0);
  const ux = gridAt(1, 0);
  const vy = gridAt(0, 1);
  const display: Drawing["display"] = [
    +(ux.x - o.x).toFixed(4),
    +(ux.y - o.y).toFixed(4),
    +(vy.x - o.x).toFixed(4),
    +(vy.y - o.y).toFixed(4),
    o.x,
    o.y,
  ];

  const holes = GRILLE_HOLES.map((hole) => {
    const c = toPt(hole.x, TOP + plateLift + 0.001, hole.z);
    const ex = toPt(hole.x + GRILLE_R, TOP + plateLift + 0.001, hole.z);
    const ez = toPt(hole.x, TOP + plateLift + 0.001, hole.z + GRILLE_R);
    return {
      x: c.x,
      y: c.y,
      rx: +Math.hypot(ex.x - c.x, ex.y - c.y).toFixed(2),
      ry: +Math.hypot(ez.x - c.x, ez.y - c.y).toFixed(2),
    };
  });

  const guides: [Pt, Pt][] = [];
  if (explode > 0.01) {
    const inset = 0.25;
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] satisfies [number, number][]) {
      const x = sx * (SHELL.w / 2 - inset);
      const z = sz * (SHELL.d / 2 - inset);
      guides.push([toPt(x, SHELL.h, z), toPt(x, SHELL.h + plateLift, z)]);
    }
  }

  const c = toPt(0, 0, 0);
  const ex = toPt(SHELL.w / 2 + 0.25, 0, 0);
  const ez = toPt(0, 0, SHELL.d / 2 + 0.25);
  const floor = {
    cx: c.x,
    cy: c.y,
    rx: +Math.hypot(ex.x - c.x, ex.y - c.y).toFixed(1),
    ry: +Math.hypot(ez.x - c.x, ez.y - c.y).toFixed(1),
  };

  return { width, height, shapes, display, holes, guides, floor };
}

/** The underside drawn from below: what faces the reader is the bottom. */
export type UndersideDrawing = {
  width: number;
  height: number;
  /** Back to front: the shell, the rating label and its mark, the feet. */
  shapes: { id: string; finish: Finish; hull: Pt[]; face: Pt[] }[];
};

/**
 * The unit turned over, for the poster's underside view: the shell's sides
 * and its bottom, the rating label with its signal mark, and the four
 * feet, from the same model and camera maths as the 3D unit's underside
 * view. Seen from below, a part shows its bottom face over its sides.
 */
export function drawUnderside(pose: Pose): UndersideDrawing {
  const width = DRAWING_WIDTH;
  const height = Math.round(width / pose.aspect);
  const toPt = pointMapper(pose);
  const shapes: UndersideDrawing["shapes"] = [];
  const solid = (
    id: string,
    finish: Finish,
    plan: { x: number; z: number }[],
    y0: number,
    y1: number
  ) => {
    const face = plan.map((p) => toPt(p.x, y0, p.z));
    const far = plan.map((p) => toPt(p.x, y1, p.z));
    shapes.push({ id, finish, hull: hull([...face, ...far]), face });
  };
  const shell = PARTS.find((part) => part.id === "shell");
  if (shell) solid("shell", "shell", footprint(shell), 0, shell.y + shell.h);
  const flat = (
    id: string,
    finish: Finish,
    x: number,
    z: number,
    w: number,
    d: number
  ) => {
    const face = [
      toPt(x - w / 2, -0.001, z - d / 2),
      toPt(x + w / 2, -0.001, z - d / 2),
      toPt(x + w / 2, -0.001, z + d / 2),
      toPt(x - w / 2, -0.001, z + d / 2),
    ];
    shapes.push({ id, finish, hull: face, face });
  };
  flat("rating", "plate", RATING.x, RATING.z, RATING.w, RATING.d);
  flat(
    "rating-mark",
    "signal",
    RATING.x - RATING.w / 2 + 0.17,
    RATING.z,
    0.18,
    0.05
  );
  const fx = SHELL.w / 2 - FOOT.inset;
  const fz = SHELL.d / 2 - FOOT.inset;
  const project = projector(pose);
  const feet = (
    [
      [-fx, -fz],
      [fx, -fz],
      [-fx, fz],
      [fx, fz],
    ] satisfies [number, number][]
  )
    // The nearest foot drawn last.
    .sort(
      (a, b) => project([b[0], 0, b[1]]).depth - project([a[0], 0, a[1]]).depth
    );
  feet.forEach(([x, z], i) => {
    const plan = footprint({ shape: "cylinder", x, z, w: 0, d: 0, r: FOOT.r });
    solid(`foot-${i}`, "cap", plan, -FOOT.h, 0);
  });
  return { width, height, shapes };
}

/** Where each callout's point sits in the slot, as percentages. */
export function anchorsFor(
  pose: Pose
): Record<AnchorId, { x: number; y: number }> {
  const project = projector(pose);
  const at = (id: AnchorId) => {
    const a = ANCHORS[id];
    const p = project([a.x, a.y + LIFT[a.layer] * pose.explode, a.z]);
    return { x: +(p.x * 100).toFixed(2), y: +(p.y * 100).toFixed(2) };
  };
  return {
    display: at("display"),
    dial: at("dial"),
    keys: at("keys"),
    enter: at("enter"),
    faders: at("faders"),
    grille: at("grille"),
    plate: at("plate"),
    board: at("board"),
    cell: at("cell"),
    shell: at("shell"),
    port: at("port"),
    underside: at("underside"),
  };
}

/** The grid size the display matrix maps from. */
export const DISPLAY_GRID = { cols: COLS, rows: ROWS };
