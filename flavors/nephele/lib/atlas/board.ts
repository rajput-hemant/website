import { plausibleYear, type CloudSource } from "./cloud";

type Row = [string, string, number | null, number, number];

/** What the stage hands the sky: the clouds and the one on the plate. */
export type Board = { sources: CloudSource[]; focus: number };

/** The clouds and the page's own cloud, as text for `data-scene-board`. */
export function encodeBoard(
  sources: readonly CloudSource[],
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

/** Reads a board back; anything malformed reads as an empty sky. */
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

/** The scene item a cloud answers to: `cloud:<index>`. */
export const cloudItem = (index: number) => `cloud:${index}`;

export function itemCloud(item: string | null | undefined): number {
  if (!item?.startsWith("cloud:")) return -1;
  const n = Number(item.slice(6));
  return Number.isInteger(n) && n >= 0 ? n : -1;
}
