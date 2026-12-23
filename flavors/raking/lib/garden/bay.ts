import { drawGarden, type Drawing } from "./drawing";
import { makeFrame, type Frame, type Vec3 } from "./frame";
import type { Placed } from "./layout";
import type { Stone, StoneForm } from "./stones";
import type { Pattern } from "./view";

/** A bay of the veranda: one screen's width, a little under twice as tall. */
export const BAY_ASPECT = 3 / 5;

/** Drawing units to a pixel: a bay is shown at some 150 to 260px across. */
const BAY_PX = 5;

const bayFrame = (eye: Vec3, target: Vec3, fov = 30): Frame => ({
  ...makeFrame("tall", BAY_ASPECT, fov, eye, target),
  rowGap: 14,
});

/**
 * The view through one bay: closer than the plate and a little higher, so
 * one stone and its rings fill the opening. Rows are kept at least 14 units
 * apart.
 */
export const BAY_FRAME: Frame = bayFrame([0, 1.3, 2.55], [0, 0, -0.02]);

/**
 * Each form is seen as a gardener would look at it: a standing stone from
 * low down, against the light; an arching one from its open side; a table
 * stone from above, for its flat top; a reclining one along its length.
 */
const FORM_FRAME: Record<StoneForm, Frame> = {
  standing: bayFrame([0.25, 0.62, 2.35], [0, 0.2, 0], 32),
  arching: bayFrame([0.85, 1.05, 2.2], [0, 0.06, 0]),
  flat: bayFrame([0, 2.6, 1.05], [0, 0, -0.05], 28),
  reclining: bayFrame([-0.95, 0.85, 2.25], [0, 0.03, 0]),
};

/**
 * How the bay is raked, from the project's state: a project in active work
 * in waves, one in progress raked across, a kept one in quiet rows, an
 * archived one in a chequer, laid down and left.
 */
const STATUS_PATTERN: Record<string, Pattern> = {
  active: "waves",
  wip: "diagonal",
  maintained: "rows",
  archived: "chequer",
};

export const bayPattern = (status: string): Pattern =>
  STATUS_PATTERN[status] ?? "rows";

/** Rings round the stone: one for each tool the project names, two to six. */
export const bayRings = (stack: number) =>
  Math.max(2, Math.min(6, Math.floor(stack)));

/**
 * One stone alone in its raked ground, as the bay behind its screen shows
 * it: the stone as the garden cuts it (form, size, stretch, turn and lumps
 * all from the project), seen as its form asks, its bed raked as its state
 * asks and ringed once for each tool it names.
 */
export function bayDrawing(stone: Stone, stack: number): Drawing {
  const placed: Placed = { ...stone, index: 0, x: 0, z: 0, group: 0 };
  return drawGarden(
    {
      frame: FORM_FRAME[stone.form],
      stones: [placed],
      pattern: bayPattern(stone.status),
      rings: bayRings(stack),
    },
    -1,
    BAY_PX
  );
}

/** The bay with no stone in it: the rake still goes round where one lay. */
export function emptyBayDrawing(): Drawing {
  const ghost: Placed = {
    index: 0,
    slug: "",
    name: "",
    status: "archived",
    year: null,
    form: "flat",
    rx: 0.26,
    rz: 0.19,
    height: 0.1,
    angle: -0.2,
    seed: 1,
    featured: false,
    x: 0,
    z: 0,
    group: 0,
  };
  return {
    ...drawGarden({ frame: BAY_FRAME, stones: [ghost] }, -1, BAY_PX),
    stones: [],
  };
}
