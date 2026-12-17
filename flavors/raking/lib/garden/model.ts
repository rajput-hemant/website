import { frameFor, FRAMES, type Frame, type Shape } from "./frame";
import { placeStones, type Placed } from "./layout";
import { gardenStones, plausibleYear, type StoneSource } from "./stones";

export type GardenModel = {
  frame: Frame;
  /** Every stone, set, in catalogue order. */
  stones: Placed[];
};

/** Everything the poster, the labels and the scene share, from the data. */
export function gardenModel(
  sources: readonly StoneSource[],
  shape: Shape
): GardenModel {
  const frame = FRAMES[shape];
  return { frame, stones: placeStones(gardenStones(sources), frame) };
}

export const modelForAspect = (
  sources: readonly StoneSource[],
  aspect: number
): GardenModel => gardenModel(sources, frameFor(aspect).shape);

/**
 * What a page tells the scene (`data-scene-board`): every stone's source
 * in catalogue order, and the one this page is about (-1 for none).
 */
export type Board = { sources: StoneSource[]; focus: number };

type Row = [string, string, number | null, number, number];

export function encodeBoard(
  sources: readonly StoneSource[],
  focus = -1
): string {
  const rows: Row[] = sources.map((s) => [
    s.slug,
    s.status,
    plausibleYear(s.year),
    s.stack,
    s.featured ? 1 : 0,
  ]);
  return JSON.stringify({ s: rows, f: focus });
}

const isRow = (row: unknown): row is Row =>
  Array.isArray(row) &&
  row.length === 5 &&
  typeof row[0] === "string" &&
  typeof row[1] === "string" &&
  (row[2] === null || typeof row[2] === "number") &&
  typeof row[3] === "number" &&
  typeof row[4] === "number";

const EMPTY: Board = { sources: [], focus: -1 };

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
