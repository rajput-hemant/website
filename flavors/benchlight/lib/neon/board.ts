import type { SignSource } from "./sign";

type Row = [string, string, string, number, number];

/** What the stage hands the bench: the page's signs and its own. */
export type Board = { sources: SignSource[]; focus: number };

const rowOf = (s: SignSource): Row => [
  s.slug,
  s.name,
  s.status,
  s.stack,
  s.featured ? 1 : 0,
];

const isRow = (row: unknown): row is Row =>
  Array.isArray(row) &&
  row.length === 5 &&
  typeof row[0] === "string" &&
  typeof row[1] === "string" &&
  typeof row[2] === "string" &&
  typeof row[3] === "number" &&
  typeof row[4] === "number";

const sourceOf = ([slug, name, status, stack, featured]: Row): SignSource => ({
  slug,
  name,
  status,
  stack,
  featured: featured === 1,
});

/** The signs and the page's own, as text for `data-scene-board`. */
export function encodeBoard(
  sources: readonly SignSource[],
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

/** Reads a board back; anything malformed reads as an empty bench. */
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

/** The scene item a sign answers to: `sign:<index>`. */
export const signItem = (index: number) => `sign:${index}`;

export function itemSign(item: string | null | undefined): number {
  if (!item?.startsWith("sign:")) return -1;
  const n = Number(item.slice(5));
  return Number.isInteger(n) && n >= 0 ? n : -1;
}
