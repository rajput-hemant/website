/**
 * The flash reader's fourteen-segment display: the glyphs, a line of text
 * laid out into cells, and what one change log entry reads as.
 *
 * Segments: `a` top, `b` upper right, `c` lower right, `d` bottom, `e` lower
 * left, `f` upper left, `g` middle left, `w` middle right, `h` upper left
 * diagonal, `i` upper centre, `j` upper right diagonal, `k` lower left
 * diagonal, `l` lower centre, `m` lower right diagonal.
 */
import type { Update, UpdateCategory } from "@/lib/data/types";

export type Segment =
  | "a"
  | "b"
  | "c"
  | "d"
  | "e"
  | "f"
  | "g"
  | "w"
  | "h"
  | "i"
  | "j"
  | "k"
  | "l"
  | "m";

export const SEGMENTS: readonly Segment[] = [
  "a",
  "b",
  "c",
  "d",
  "e",
  "f",
  "g",
  "w",
  "h",
  "i",
  "j",
  "k",
  "l",
  "m",
];

const GLYPHS: Record<string, string> = {
  "0": "abcdef",
  "1": "bcj",
  "2": "abdegw",
  "3": "abcdw",
  "4": "bcfgw",
  "5": "acdfgw",
  "6": "acdefgw",
  "7": "abc",
  "8": "abcdefgw",
  "9": "abcdfgw",
  A: "abcefgw",
  B: "abcdilw",
  C: "adef",
  D: "abcdil",
  E: "adefg",
  F: "aefg",
  G: "acdefw",
  H: "bcefgw",
  I: "adil",
  J: "bcde",
  K: "efgjm",
  L: "def",
  M: "bcefhj",
  N: "bcefhm",
  O: "abcdef",
  P: "abefgw",
  Q: "abcdefm",
  R: "abefgwm",
  S: "acdfgw",
  T: "ail",
  U: "bcdef",
  V: "efjk",
  W: "bcefkm",
  X: "hjkm",
  Y: "hjl",
  Z: "adjk",
  "-": "gw",
  "/": "jk",
  " ": "",
};

const isSegment = (s: string): s is Segment =>
  SEGMENTS.some((segment) => segment === s);

/** The lit segments for one character; a mark the display has no glyph for is dark. */
export function glyph(char: string): Segment[] {
  const code = GLYPHS[char.toUpperCase()] ?? "";
  return [...code].filter(isSegment);
}

export type Cell = { segments: Segment[]; dot: boolean };

/**
 * A line of text in `width` cells: a full stop lights the decimal point of
 * the cell before it (as a calculator's display does), the rest is padded
 * dark on the right and cut at the width.
 */
export function cellsOf(text: string, width: number): Cell[] {
  const cells: Cell[] = [];
  for (const char of text) {
    const last = cells.at(-1);
    if (char === "." && last && !last.dot) {
      last.dot = true;
      continue;
    }
    cells.push({
      segments: char === "." ? [] : glyph(char),
      dot: char === ".",
    });
  }
  const line = cells.slice(0, Math.max(0, width));
  while (line.length < width) line.push({ segments: [], dot: false });
  return line;
}

/** The category's four-letter code on the display. */
export const categoryCodes: Record<UpdateCategory, string> = {
  project: "PROJ",
  work: "WORK",
  site: "SITE",
  learning: "LRNG",
  life: "LIFE",
};

/** Cells on the reader: a dotted date, a gap and the four-letter code. */
export const READER_WIDTH = 13;

/**
 * "2026.11.03 WORK": what one entry reads as on the display. Day 1 means
 * month precision, as `formatShortDate` reads it, so the day's cells stay
 * dark and the code stays in the last four.
 */
export function flashLine(entry: Pick<Update, "date" | "category">): string {
  const [y = "", m = "", d = ""] = entry.date.slice(0, 10).split("-");
  const day = d === "01" ? "   " : `.${d} `;
  return `${y}.${m}${day}${categoryCodes[entry.category]}`;
}

/** The entry's flash address, as the change log prints it: `0x1a`. */
export const flashAddress = (bank: number, index: number) =>
  `0x${(bank * 16 + index).toString(16).padStart(2, "0")}`;

/**
 * The year labels that fit under a reader track `span` pixels wide: the first
 * and last always, and any other only with `room` pixels to the labels kept
 * on either side. `i` is the year's first entry, `last` the final index.
 */
export function yearTicks<T extends { i: number }>(
  years: readonly T[],
  last: number,
  span: number,
  room: number
): T[] {
  const x = (year: T) => (last > 0 ? (year.i / last) * span : 0);
  const [first, ...rest] = years;
  const end = rest.pop();
  if (!first) return [];
  if (!end) return [first];
  const kept = [end];
  let right = x(end);
  for (const year of rest.reverse()) {
    if (right - x(year) < room || x(year) - x(first) < room) continue;
    kept.push(year);
    right = x(year);
  }
  return [first, ...kept.reverse()];
}
