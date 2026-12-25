import { frameFor, FRAMES, type Frame, type Shape, type Vec3 } from "./frame";
import { placeStones, type Placed } from "./layout";
import { planFrame, planStones } from "./plan";
import { gardenStones, plausibleYear, type StoneSource } from "./stones";
import {
  aboveFrame,
  isView,
  stoneFrame,
  type Pattern,
  type View,
} from "./view";

export type GardenModel = {
  frame: Frame;
  /** Every stone, set, in catalogue order. */
  stones: Placed[];
  /** How the bed beyond the rings is raked; straight rows when unset. */
  pattern?: Pattern;
  /** Rings round each group; RINGS when unset. */
  rings?: number;
  /** Where the drawing's light comes from; the poster's afternoon when unset. */
  light?: Vec3;
};

/** How each view rakes the open gravel: waves seen from the upper window. */
export const VIEW_PATTERN: Record<View, Pattern> = {
  garden: "rows",
  stone: "rows",
  above: "waves",
  plan: "rows",
};

/**
 * Everything the poster, the labels and the scene share, from the data.
 * The stones are always set as the veranda sees them, so a stone lies in
 * the same place in every view; only the eye moves.
 */
export function gardenModel(
  sources: readonly StoneSource[],
  shape: Shape,
  view: View = "garden",
  focus = -1
): GardenModel {
  if (view === "plan")
    return {
      frame: planFrame(0),
      stones: planStones(sources),
      pattern: "rows",
    };
  const base = FRAMES[shape];
  const stones = placeStones(gardenStones(sources), base);
  const focused = stones[focus];
  const frame =
    view === "stone" && focused
      ? stoneFrame(base, focused, stones)
      : view === "above" && stones.length > 0
        ? aboveFrame(base, stones)
        : base;
  return { frame, stones, pattern: VIEW_PATTERN[view] };
}

export const modelForAspect = (
  sources: readonly StoneSource[],
  aspect: number
): GardenModel => gardenModel(sources, frameFor(aspect).shape);

/**
 * What a page tells the scene (`data-scene-board`): every stone's source
 * in catalogue order, and the one this page is about (-1 for none).
 */
export type Board = { sources: StoneSource[]; focus: number; view: View };

type Row = [string, string, number | null, number, number];

export function encodeBoard(
  sources: readonly StoneSource[],
  focus = -1,
  view: View = "garden"
): string {
  const rows: Row[] = sources.map((s) => [
    s.slug,
    s.status,
    plausibleYear(s.year),
    s.stack,
    s.featured ? 1 : 0,
  ]);
  return JSON.stringify({ s: rows, f: focus, v: view });
}

const isRow = (row: unknown): row is Row =>
  Array.isArray(row) &&
  row.length === 5 &&
  typeof row[0] === "string" &&
  typeof row[1] === "string" &&
  (row[2] === null || typeof row[2] === "number") &&
  typeof row[3] === "number" &&
  typeof row[4] === "number";

const EMPTY: Board = { sources: [], focus: -1, view: "garden" };

/** Reads a board back; anything malformed reads as an empty garden. */
export function decodeBoard(board: string | null): Board {
  if (!board) return EMPTY;
  let parsed: unknown;
  try {
    parsed = JSON.parse(board);
  } catch {
    return EMPTY;
  }
  if (typeof parsed !== "object" || parsed === null) return EMPTY;
  const rows: unknown = Reflect.get(parsed, "s");
  const focus: unknown = Reflect.get(parsed, "f");
  const view: unknown = Reflect.get(parsed, "v");
  const sources = Array.isArray(rows)
    ? rows.filter(isRow).map(([slug, status, year, stack, featured]) => ({
        slug,
        name: "",
        status,
        year,
        stack,
        featured: featured === 1,
      }))
    : [];
  return {
    sources,
    focus:
      typeof focus === "number" &&
      Number.isInteger(focus) &&
      focus >= 0 &&
      focus < sources.length
        ? focus
        : -1,
    view: isView(view) ? view : "garden",
  };
}

/** The scene item a stone answers to: `stone:<index>`. */
export const stoneItem = (index: number) => `stone:${index}`;

export function itemStone(item: string | null): number {
  if (!item?.startsWith("stone:")) return -1;
  const n = Number(item.slice(6));
  return Number.isInteger(n) && n >= 0 ? n : -1;
}

/** Two-digit figures, as the plate's key numbers its stones. */
export const figureOf = (index: number) => String(index + 1).padStart(2, "0");
