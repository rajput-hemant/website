import { COLS, ROWS } from "../display";

/**
 * The unit, as data. No three.js here: the 3D world builds its meshes from
 * these parts and the poster projects the same parts to a flat drawing, so
 * both show one object. Units are arbitrary; x runs right, y up, z towards
 * the viewer, and the top face sits at `TOP`.
 */

/** The shell's footprint and height, and the plate's top. */
export const SHELL = { w: 3.2, d: 2.0, h: 0.22, r: 0.2 };
export const PLATE = { w: 3.08, d: 1.88, h: 0.03, r: 0.15 };
export const TOP = SHELL.h + PLATE.h;
/**
 * The contact shadow's plane on the floor: a radial falloff, fully clear
 * at its edge. Every pose keeps the visible part inside the slot, which
 * clips the canvas.
 */
export const SHADOW = { w: 4.6, d: 3.2 };

export type Finish =
  | "shell"
  | "plate"
  | "key"
  | "knob"
  | "cap"
  | "fader"
  | "slot"
  | "glass"
  | "signal"
  | "board"
  | "chip"
  | "cell"
  | "port";

/**
 * Which layer a part belongs to, bottom up. Exploded, each layer rises by
 * its own lift, so the stack reads like an exploded drawing.
 */
export type Layer = "shell" | "cell" | "board" | "plate";

export const LAYERS: readonly Layer[] = ["shell", "cell", "board", "plate"];

/** How far each layer rises when fully exploded. */
export const LIFT: Record<Layer, number> = {
  shell: 0,
  cell: 0.42,
  board: 0.86,
  plate: 1.4,
};

/** The controls a visitor can press or turn. */
export type ControlId =
  "dial" | "prev" | "next" | "enter" | `p${1 | 2 | 3 | 4}`;

export type Part = {
  id: string;
  layer: Layer;
  finish: Finish;
  /** A rounded box (`r` is the corner radius in plan) or an upright cylinder. */
  shape: "box" | "cylinder";
  /** Centre of the footprint, and the bottom of the part. */
  x: number;
  z: number;
  y: number;
  w: number;
  d: number;
  h: number;
  r: number;
  control?: ControlId;
  /** Hidden until the unit is opened up (inside the shell). */
  inside?: boolean;
};

const box = (
  id: string,
  layer: Layer,
  finish: Finish,
  [x, z, y]: readonly [number, number, number],
  [w, d, h]: readonly [number, number, number],
  r: number,
  extra: Partial<Part> = {}
): Part => ({ id, layer, finish, shape: "box", x, z, y, w, d, h, r, ...extra });

const cylinder = (
  id: string,
  layer: Layer,
  finish: Finish,
  [x, z, y]: readonly [number, number, number],
  radius: number,
  h: number,
  extra: Partial<Part> = {}
): Part => ({
  id,
  layer,
  finish,
  shape: "cylinder",
  x,
  z,
  y,
  w: radius * 2,
  d: radius * 2,
  h,
  r: radius,
  ...extra,
});

/* The display window, the dial and the key row, on the plate. */
export const DISPLAY = { x: -0.62, z: -0.5, w: 1.6, d: 0.64 };
export const DIAL = { x: 1.02, z: -0.44, r: 0.33, h: 0.2 };
export const KEY = { size: 0.27, gap: 0.075, z: 0.26, h: 0.07, x0: -1.285 };
export const ENTER = { x: 1.02, z: 0.26, r: 0.17 };
export const FADERS = {
  x0: -0.12,
  x1: 1.32,
  z: [0.56, 0.7, 0.84],
  cap: { w: 0.16, d: 0.085, h: 0.06 },
};
export const GRILLE = {
  x0: -1.38,
  x1: -0.42,
  z0: 0.56,
  z1: 0.84,
  cols: 12,
  rows: 4,
};
export const LED = { x: 0.36, z: -0.76, r: 0.028 };
/** The USB-C port on the front edge of the shell. */
export const PORT = { x: 0.9, y: 0.07 };
/**
 * Underneath: four feet and the rating label. Only the 3D unit draws them
 * (the poster never looks from below), and the unit stands on its feet.
 */
export const FOOT = { r: 0.09, h: 0.02, inset: 0.32 };
export const RATING = { x: 0.2, z: 0.1, w: 1.3, d: 0.7 };

/** The six keys left to right: back, forward, then the four presets. */
export const KEYS: readonly ControlId[] = [
  "prev",
  "next",
  "p1",
  "p2",
  "p3",
  "p4",
];

export const keyX = (i: number) => KEY.x0 + i * (KEY.size + KEY.gap);

/** Dot pitch and size on the display, and the matrix's top-left dot centre. */
export const DOTS = (() => {
  const pitch = Math.min((DISPLAY.w - 0.14) / COLS, (DISPLAY.d - 0.14) / ROWS);
  return {
    pitch,
    size: pitch * 0.7,
    x0: DISPLAY.x - ((COLS - 1) * pitch) / 2,
    z0: DISPLAY.z - ((ROWS - 1) * pitch) / 2,
  };
})();

/** Every part of the unit, bottom up, back to front. */
export const PARTS: readonly Part[] = [
  box(
    "shell",
    "shell",
    "shell",
    [0, 0, 0],
    [SHELL.w, SHELL.d, SHELL.h],
    SHELL.r
  ),
  box(
    "port",
    "shell",
    "port",
    [PORT.x, SHELL.d / 2 + 0.002, PORT.y],
    [0.3, 0.01, 0.08],
    0.04
  ),
  // The cell: a flat pack resting on the floor of the shell.
  box("cell", "cell", "cell", [-0.5, 0.05, 0.03], [1.5, 1.0, 0.12], 0.06, {
    inside: true,
  }),
  // The board and its parts.
  box("board", "board", "board", [0, 0, 0.12], [2.9, 1.7, 0.035], 0.1, {
    inside: true,
  }),
  box(
    "chip-a",
    "board",
    "chip",
    [-0.55, -0.35, 0.155],
    [0.5, 0.5, 0.05],
    0.03,
    {
      inside: true,
    }
  ),
  box(
    "chip-b",
    "board",
    "chip",
    [0.25, -0.3, 0.155],
    [0.32, 0.32, 0.04],
    0.02,
    {
      inside: true,
    }
  ),
  box("chip-c", "board", "chip", [0.85, 0.35, 0.155], [0.4, 0.22, 0.04], 0.02, {
    inside: true,
  }),
  box("chip-d", "board", "chip", [-0.9, 0.5, 0.155], [0.6, 0.16, 0.05], 0.02, {
    inside: true,
  }),
  // The plate and everything mounted on it.
  box(
    "plate",
    "plate",
    "plate",
    [0, 0, SHELL.h],
    [PLATE.w, PLATE.d, PLATE.h],
    PLATE.r
  ),
  box(
    "glass",
    "plate",
    "glass",
    [DISPLAY.x, DISPLAY.z, TOP - 0.006],
    [DISPLAY.w, DISPLAY.d, 0.008],
    0.04
  ),
  cylinder(
    "collar",
    "plate",
    "slot",
    [DIAL.x, DIAL.z, TOP - 0.004],
    DIAL.r + 0.05,
    0.012
  ),
  cylinder("dial", "plate", "knob", [DIAL.x, DIAL.z, TOP], DIAL.r, DIAL.h, {
    control: "dial",
  }),
  ...KEYS.map((control, i) =>
    box(
      `key-${control}`,
      "plate",
      "key",
      [keyX(i), KEY.z, TOP],
      [KEY.size, KEY.size, KEY.h],
      0.045,
      {
        control,
      }
    )
  ),
  cylinder(
    "enter",
    "plate",
    "signal",
    [ENTER.x, ENTER.z, TOP],
    ENTER.r,
    KEY.h,
    {
      control: "enter",
    }
  ),
  ...FADERS.z.map((z, i) =>
    box(
      `slot-${i}`,
      "plate",
      "slot",
      [(FADERS.x0 + FADERS.x1) / 2, z, TOP - 0.004],
      [FADERS.x1 - FADERS.x0, 0.022, 0.006],
      0.011
    )
  ),
  cylinder("led", "plate", "signal", [LED.x, LED.z, TOP], LED.r, 0.012),
];

/** A fader cap's centre x for a level 0..1. */
export const faderX = (level: number) =>
  FADERS.x0 + FADERS.cap.w / 2 + level * (FADERS.x1 - FADERS.x0 - FADERS.cap.w);

/** The speaker grille's hole centres. */
export const GRILLE_HOLES: readonly { x: number; z: number }[] = Array.from(
  { length: GRILLE.cols * GRILLE.rows },
  (_, i) => {
    const col = i % GRILLE.cols;
    const row = Math.floor(i / GRILLE.cols);
    return {
      x: GRILLE.x0 + (col / (GRILLE.cols - 1)) * (GRILLE.x1 - GRILLE.x0),
      z: GRILLE.z0 + (row / (GRILLE.rows - 1)) * (GRILLE.z1 - GRILLE.z0),
    };
  }
);
export const GRILLE_R = 0.022;

/**
 * The points callouts lead to, by name, on the top of the plate. The
 * exploded drawing adds one per layer.
 */
export const ANCHORS = {
  display: { x: DISPLAY.x - 0.3, y: TOP, z: DISPLAY.z - 0.2, layer: "plate" },
  dial: { x: DIAL.x + 0.12, y: TOP + DIAL.h, z: DIAL.z - 0.12, layer: "plate" },
  keys: { x: keyX(3), y: TOP + KEY.h, z: KEY.z, layer: "plate" },
  enter: { x: ENTER.x, y: TOP + KEY.h, z: ENTER.z, layer: "plate" },
  faders: {
    x: (FADERS.x0 + FADERS.x1) / 2 + 0.3,
    y: TOP,
    z: FADERS.z[2] ?? 0.84,
    layer: "plate",
  },
  grille: { x: GRILLE.x0 + 0.2, y: TOP, z: GRILLE.z1, layer: "plate" },
  plate: { x: -1.3, y: TOP, z: -0.85, layer: "plate" },
  board: { x: -1.2, y: 0.155, z: -0.7, layer: "board" },
  cell: { x: -1.1, y: 0.15, z: 0.4, layer: "cell" },
  shell: { x: -1.45, y: SHELL.h, z: 0.8, layer: "shell" },
  port: { x: PORT.x, y: PORT.y + 0.04, z: SHELL.d / 2 + 0.01, layer: "shell" },
  underside: { x: 0.35, y: -FOOT.h, z: 0.25, layer: "shell" },
} satisfies Record<string, { x: number; y: number; z: number; layer: Layer }>;

export type AnchorId = keyof typeof ANCHORS;

export const isAnchorId = (value: string): value is AnchorId =>
  Object.prototype.hasOwnProperty.call(ANCHORS, value);
