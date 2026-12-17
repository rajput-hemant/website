/**
 * The indicator's build, in sign units, read by both the live scene
 * (`world.tsx`) and its poster (`scene-poster.tsx`), so the drawing and the
 * model share every edge: a bezel round the face, a recessed tray behind
 * each row of modules, the platform plate, the stripe and the rim light.
 */
import {
  HOUSING,
  MINI_H,
  MODULE_GAP,
  MODULE_ROWS,
  type ModuleRowSpec,
} from "./poses";

const { W, H, D } = HOUSING;

/** The frame round the face: its width and how far it stands proud. */
export const BEZEL = { inset: 0.11, depth: 0.035 };

/** Depths in front of the housing's face (z = D / 2). */
export const Z = {
  face: D / 2 + 0.002,
  tray: D / 2 + 0.004,
  module: D / 2 + 0.007,
  print: D / 2 + 0.006,
  rim: D / 2 + BEZEL.depth + 0.001,
};

/** Lettering on the face: cell size of one character, and the inset. */
export const PLATE = { w: 0.092, h: 0.14, inset: 0.24, y: H / 2 - 0.28 };

/** The tray's margin round a row of modules. */
const TRAY = { x: 0.05, y: 0.04 };

export type Quad = { x0: number; y0: number; x1: number; y1: number };

/** The housing's bottom edge: a mini board shortens from the top down. */
export const bottomOf = (mini: boolean) => H / 2 - (mini ? MINI_H : H);

/** The rows a face shows: the top row only on a mini board. */
export const rowsOf = (mini: boolean): readonly ModuleRowSpec[] =>
  mini ? MODULE_ROWS.slice(0, 1) : MODULE_ROWS;

export const rowSpan = (row: ModuleRowSpec) =>
  row.n * row.w + (row.n - 1) * MODULE_GAP;

/** The face inside the bezel. */
export function faceQuad(mini: boolean): Quad {
  const { inset } = BEZEL;
  return {
    x0: -W / 2 + inset,
    x1: W / 2 - inset,
    y0: bottomOf(mini) + inset,
    y1: H / 2 - inset,
  };
}

/** One recessed tray per row of modules. */
export function trayQuads(mini: boolean): Quad[] {
  return rowsOf(mini).map((row) => {
    const half = rowSpan(row) / 2;
    return {
      x0: -half - TRAY.x,
      x1: half + TRAY.x,
      y0: row.y - row.h / 2 - TRAY.y,
      y1: row.y + row.h / 2 + TRAY.y,
    };
  });
}

/** The coloured stripe along the bottom of the face. */
export function stripeQuad(mini: boolean): Quad {
  const y = bottomOf(mini) + (mini ? 0.17 : 0.2);
  return { x0: -W / 2 + 0.26, x1: W / 2 - 0.26, y0: y - 0.025, y1: y + 0.025 };
}

/** The rim light along the top of the bezel (lit at night). */
export const RIM: Quad = {
  x0: -W / 2 + 0.03,
  x1: W / 2 - 0.03,
  y0: H / 2 - 0.024,
  y1: H / 2 - 0.008,
};

/** The bezel as four bars: top, bottom, left, right. */
export function bezelQuads(mini: boolean): Quad[] {
  const b = BEZEL.inset;
  const y0 = bottomOf(mini);
  const y1 = H / 2;
  return [
    { x0: -W / 2, x1: W / 2, y0: y1 - b, y1 },
    { x0: -W / 2, x1: W / 2, y0, y1: y0 + b },
    { x0: -W / 2, x1: -W / 2 + b, y0: y0 + b, y1: y1 - b },
    { x0: W / 2 - b, x1: W / 2, y0: y0 + b, y1: y1 - b },
  ];
}

/** Where a run of `n` plate characters sits: its centre x, left or right. */
export function plateRunX(n: number, edge: -1 | 1) {
  const gap = PLATE.w * 0.14;
  const span = n * PLATE.w + Math.max(0, n - 1) * gap;
  return { x: edge * (W / 2 - PLATE.inset - span / 2), gap, span };
}

/** Housing depth, re-exported for the poster's side faces. */
export const DEPTH = D;
