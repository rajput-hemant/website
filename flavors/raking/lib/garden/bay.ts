import { drawGarden, type Drawing } from "./drawing";
import { makeFrame, type Frame } from "./frame";
import type { Placed } from "./layout";
import type { Stone } from "./stones";

/** A bay of the veranda: one screen's width, a little under twice as tall. */
export const BAY_ASPECT = 3 / 5;

/**
 * The view through one bay: closer than the plate and a little higher, so
 * one stone and its rings fill the opening. Rows are kept at least 14 units
 * apart, since a bay is shown at some 150 to 260px across.
 */
export const BAY_FRAME: Frame = {
  ...makeFrame("tall", BAY_ASPECT, 30, [0, 1.3, 2.55], [0, 0, -0.02]),
  rowGap: 14,
};

/**
 * One stone alone in its raked ground, as the bay behind its screen shows
 * it: the stone as the garden cuts it (form, size, stretch, turn and lumps
 * all from the project), set at the bay's centre, with its own rings.
 */
export function bayDrawing(stone: Stone): Drawing {
  const placed: Placed = { ...stone, index: 0, x: 0, z: 0, group: 0 };
  return drawGarden({ frame: BAY_FRAME, stones: [placed] });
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
  return { ...drawGarden({ frame: BAY_FRAME, stones: [ghost] }), stones: [] };
}
