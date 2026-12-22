import { plausibleYear, type SheetSource } from "./sheet";

type Row = [string, string, number | null, number, number];

/** What the stage hands the bath: the sheets and the one on view. */
export type Board = { sources: SheetSource[]; focus: number };

const rowOf = (s: SheetSource): Row => [
  s.slug,
  s.status,
  plausibleYear(s.year),
  s.stack,
  s.featured ? 1 : 0,
];

const isRow = (row: unknown): row is Row =>
  Array.isArray(row) &&
  row.length === 5 &&
  typeof row[0] === "string" &&
  typeof row[1] === "string" &&
  (row[2] === null || typeof row[2] === "number") &&
  typeof row[3] === "number" &&
  typeof row[4] === "number";

const sourceOf = ([slug, status, year, stack, featured]: Row): SheetSource => ({
  slug,
  name: "",
  status,
  year,
  stack,
  featured: featured === 1,
});

/** The sheets and the page's own, as text for `data-scene-board`. */
export function encodeBoard(
  sources: readonly SheetSource[],
  focus = -1
): string {
  return JSON.stringify({ s: sources.map(rowOf), f: focus });
}

const EMPTY: Board = { sources: [], focus: -1 };

function parse(text: string | null | undefined): unknown {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Reads a board back; anything malformed reads as an empty bath. */
export function decodeBoard(board: string | null | undefined): Board {
  const parsed = parse(board);
  if (typeof parsed !== "object" || parsed === null) return EMPTY;
  const rows: unknown = Reflect.get(parsed, "s");
  const focus: unknown = Reflect.get(parsed, "f");
  const sources = Array.isArray(rows) ? rows.filter(isRow).map(sourceOf) : [];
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

/**
 * One sheet, as text for a plate's canvas: its source, place and the
 * newest year, and (for a recipe's test tile) how many of its operations
 * are made.
 */
export type Pull = {
  source: SheetSource;
  index: number;
  latest: number | null;
  upTo?: number | undefined;
};

export function encodePull(p: Pull): string {
  const row = [...rowOf(p.source), p.index, p.latest];
  return JSON.stringify(p.upTo === undefined ? row : [...row, p.upTo]);
}

export function decodePull(text: string | null | undefined): Pull | null {
  const parsed = parse(text);
  if (!Array.isArray(parsed) || (parsed.length !== 7 && parsed.length !== 8))
    return null;
  const row = parsed.slice(0, 5);
  const index: unknown = parsed[5];
  const latest: unknown = parsed[6];
  const upTo: unknown = parsed[7];
  if (!isRow(row) || typeof index !== "number" || !Number.isInteger(index))
    return null;
  if (latest !== null && typeof latest !== "number") return null;
  const pull: Pull = { source: sourceOf(row), index, latest };
  if (typeof upTo === "number" && Number.isInteger(upTo) && upTo >= 0)
    pull.upTo = upTo;
  return pull;
}

/** The scene item a sheet answers to: `sheet:<index>`. */
export const sheetItem = (index: number) => `sheet:${index}`;

export function itemSheet(item: string | null | undefined): number {
  if (!item?.startsWith("sheet:")) return -1;
  const n = Number(item.slice(6));
  return Number.isInteger(n) && n >= 0 ? n : -1;
}
