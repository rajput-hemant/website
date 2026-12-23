import type { ElementSource } from "./elements";
import { plausibleYear } from "./year";

/**
 * What a page tells the scene (`data-scene-board`): every element's source
 * in catalogue order, and the one to face the viewer (-1 for none). A
 * page may offer several frame shapes (`aspects`, width over height); the
 * scene hangs the layout for the shape closest to its view. A sheet hung
 * alone (`alone`) carries its tools as weights, some of them taken `off`,
 * and the newest year in the collection, which sets its size.
 */
export type Board = {
  sources: ElementSource[];
  facing: number;
  aspects: number[];
  alone: { tools: string[]; off: number[]; newest: number | null } | null;
};

type Row =
  [string, string, number | null] | [string, string, number | null, number];

type Encoded = {
  e: Row[];
  f: number;
  a?: number[];
  w?: { t: string[]; o: number[]; n: number | null };
};

export type BoardOptions = {
  aspects?: readonly number[];
  alone?: {
    tools: readonly string[];
    off?: readonly number[];
    newest: number | null;
  };
};

export function encodeBoard(
  sources: readonly ElementSource[],
  facing = -1,
  options: BoardOptions = {}
): string {
  const value: Encoded = {
    e: sources.map((s): Row => {
      const year = plausibleYear(s.year);
      return s.span !== undefined && Number.isFinite(s.span)
        ? [s.slug, s.status, year, Math.round(s.span * 1000) / 1000]
        : [s.slug, s.status, year];
    }),
    f: facing,
  };
  if (options.aspects && options.aspects.length > 0) {
    value.a = options.aspects.map((x) => Math.round(x * 1000) / 1000);
  }
  if (options.alone) {
    value.w = {
      t: [...options.alone.tools],
      o: [...(options.alone.off ?? [])],
      n: options.alone.newest,
    };
  }
  return JSON.stringify(value);
}

const EMPTY: Board = { sources: [], facing: -1, aspects: [], alone: null };

const isRow = (row: unknown): row is Row =>
  Array.isArray(row) &&
  typeof row[0] === "string" &&
  typeof row[1] === "string" &&
  (row[2] === null || typeof row[2] === "number") &&
  (row.length < 4 || (typeof row[3] === "number" && Number.isFinite(row[3])));

const isAspect = (x: unknown): x is number =>
  typeof x === "number" && Number.isFinite(x) && x > 0.1 && x < 10;

function readAlone(raw: unknown, tools: number): Board["alone"] {
  if (typeof raw !== "object" || raw === null) return null;
  const t: unknown = Reflect.get(raw, "t");
  const o: unknown = Reflect.get(raw, "o");
  const n: unknown = Reflect.get(raw, "n");
  const names = Array.isArray(t)
    ? t.filter((x): x is string => typeof x === "string")
    : [];
  const off = Array.isArray(o)
    ? o.filter(
        (x): x is number =>
          typeof x === "number" &&
          Number.isInteger(x) &&
          x >= 0 &&
          x < Math.min(names.length, tools)
      )
    : [];
  return {
    tools: names.slice(0, tools),
    off,
    newest: typeof n === "number" && Number.isFinite(n) ? n : null,
  };
}

/** Reads a board back; anything malformed reads as an empty mobile. */
export function decodeBoard(board: string | null): Board {
  if (!board) return EMPTY;
  let parsed: unknown;
  try {
    parsed = JSON.parse(board);
  } catch {
    return EMPTY;
  }
  if (typeof parsed !== "object" || parsed === null) return EMPTY;
  const rows: unknown = Reflect.get(parsed, "e");
  const facing: unknown = Reflect.get(parsed, "f");
  const aspects: unknown = Reflect.get(parsed, "a");
  const sources = Array.isArray(rows)
    ? rows.filter(isRow).map(([slug, status, year, span]) => ({
        slug,
        name: "",
        status,
        year,
        ...(span !== undefined && { span }),
      }))
    : [];
  return {
    sources,
    facing:
      typeof facing === "number" &&
      Number.isInteger(facing) &&
      facing < sources.length
        ? facing
        : -1,
    aspects: Array.isArray(aspects) ? aspects.filter(isAspect) : [],
    alone: readAlone(Reflect.get(parsed, "w"), 64),
  };
}

/** Of the frame shapes a page offers, the one closest to the view's. */
export function nearestAspect(
  aspects: readonly number[],
  view: number,
  fallback: number
): number {
  let best = fallback;
  let cost = Number.POSITIVE_INFINITY;
  for (const a of aspects) {
    const c = Math.abs(Math.log(a / Math.max(1e-3, view)));
    if (c < cost) {
      cost = c;
      best = a;
    }
  }
  return best;
}

/** The element a scene item names: `el:<index>`. */
export const elementItem = (index: number) => `el:${index}`;

export function itemElement(item: string | null): number {
  if (!item?.startsWith("el:")) return -1;
  const n = Number(item.slice(3));
  return Number.isInteger(n) && n >= 0 ? n : -1;
}
