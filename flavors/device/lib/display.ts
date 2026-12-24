/**
 * The unit's display: a 60 by 16 dot matrix. Pure, so the 3D scene, the
 * drawn poster and the tests all light the same dots. Seven rows at the top
 * spell the program's name in 5 by 7 letters; below it the program number
 * in small figures and an index strip with one cell per program, the
 * selected one in signal orange. On a change of program the full name
 * runs across once (`marqueeAt`) and comes to rest on its short form
 * (`shortName`), so the display settles and the scene can sleep. The same
 * facts are always in the DOM beside it; the dots never carry anything
 * alone.
 */
export const COLS = 60;
export const ROWS = 16;

/** Off, dim (an unlit but visible dot), on, and signal. */
export type Dot = 0 | 1 | 2 | 3;

export type DisplayInput = {
  /** The selected program, from 0, or null for no signal. */
  index: number | null;
  count: number;
  /** The program's name, as the project calls it. */
  name: string;
  /** How far the name has run across; past the end (or left out) it rests. */
  step?: number;
};

/* 5 by 7 letters, one row per string; narrow marks take fewer columns. */
const LETTERS: Record<string, readonly string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["111", "010", "010", "010", "010", "010", "111"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "10001", "11001", "10101", "10011", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["000", "000", "000", "000", "000", "000", "000"],
  ".": ["0", "0", "0", "0", "0", "0", "1"],
  ",": ["00", "00", "00", "00", "00", "01", "10"],
  "'": ["1", "1", "0", "0", "0", "0", "0"],
  ":": ["0", "0", "1", "0", "1", "0", "0"],
  "!": ["1", "1", "1", "1", "1", "0", "1"],
  "-": ["000", "000", "000", "111", "000", "000", "000"],
  "+": ["000", "010", "010", "111", "010", "010", "000"],
  "/": ["001", "001", "010", "010", "010", "100", "100"],
  "(": ["001", "010", "100", "100", "100", "010", "001"],
  ")": ["100", "010", "001", "001", "001", "010", "100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "?": ["01110", "10001", "00001", "00010", "00100", "00000", "00100"],
};

/* 3 by 5 figures for the program number. */
const FIGURES: Record<string, readonly string[]> = {
  "0": ["111", "101", "101", "101", "111"],
  "1": ["010", "110", "010", "010", "111"],
  "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "011", "001", "111"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"],
  "7": ["111", "001", "010", "010", "010"],
  "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"],
  "-": ["000", "000", "111", "000", "000"],
};

const DIGITS = "0123456789".split("").map((d) => FIGURES[d] ?? []);
const DASH = FIGURES["-"] ?? [];

/** The letters' rows; the band under them holds the number and the strip. */
const TEXT_Y = 1;
const TEXT_ROWS = 7;
const BAND_Y = 10;
/** The index strip starts here; the program number sits to its left. */
export const STRIP_X = 9;

/**
 * The name as the display can spell it: capitals, accents dropped, any
 * mark it has no letter for left out, spaces single. Nothing is added.
 */
export function displayText(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .split("")
    .filter((char) => Object.hasOwn(LETTERS, char))
    .join("")
    .replace(/ +/g, " ")
    .trim();
}

/** How many columns a text takes, one blank column between letters. */
export function textWidth(text: string): number {
  let width = 0;
  for (const char of text) width += (LETTERS[char]?.[0]?.length ?? 0) + 1;
  return Math.max(0, width - 1);
}

/**
 * The name the display rests on: the whole name when it fits, else as many
 * of its first words as fit, else its opening letters cut with a stop. The
 * program number beside it tells two programs with the same opening apart.
 */
export function shortName(name: string): string {
  const text = displayText(name);
  if (textWidth(text) <= COLS) return text;
  let kept = "";
  for (const word of text.split(" ")) {
    const next = kept ? `${kept} ${word}` : word;
    if (textWidth(next) > COLS) break;
    kept = next;
  }
  if (kept) return kept;
  let cut = text;
  while (cut.length > 1 && textWidth(`${cut}.`) > COLS) cut = cut.slice(0, -1);
  return `${cut}.`;
}

/** The last name worked out, so a running display recomputes nothing. */
const cache = { name: "", full: "", short: "", run: 0 };

function names(name: string) {
  if (cache.name !== name || !cache.full) {
    cache.name = name;
    cache.full = displayText(name);
    cache.short = shortName(name);
    cache.run = cache.full === cache.short ? 0 : COLS + textWidth(cache.full);
  }
  return cache;
}

/**
 * How many one-column steps the name's run takes: the whole name across
 * and off when it does not fit, then the short name in from the right to
 * rest at the left edge.
 */
export function marqueeSteps(name: string): number {
  return names(name).run + COLS;
}

/** Where the run stands: the text shown and its left column. Reused, never reallocated. */
const at = { text: "", x: 0 };

function place(name: string, step: number) {
  const { full, short, run } = names(name);
  let s = Math.max(0, Math.floor(step));
  if (s < run) {
    at.text = full;
    at.x = COLS - s;
    return at;
  }
  s -= run;
  at.text = short;
  at.x = Math.max(0, COLS - s);
  return at;
}

/** The text on the display and its left column at a step of the run. */
export function marqueeAt(
  name: string,
  step = Infinity
): { text: string; x: number } {
  const { text, x } = place(name, step);
  return { text, x };
}

function blit(
  out: Uint8Array,
  rows: readonly string[],
  x0: number,
  y0: number,
  value: Dot
) {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y] ?? "";
    for (let x = 0; x < row.length; x++) {
      const col = x0 + x;
      if (row.charAt(x) !== "1" || col < 0 || col >= COLS) continue;
      out[(y0 + y) * COLS + col] = value;
    }
  }
}

/** The strip's cell width and where the first cell starts. Reused. */
const cellOf = { w: 1, start: STRIP_X };

function stripCell(count: number) {
  const width = COLS - STRIP_X;
  const w = Math.max(1, Math.floor((width + 1) / Math.max(1, count)) - 1);
  const used = count * (w + 1) - 1;
  cellOf.w = w;
  cellOf.start = STRIP_X + Math.max(0, Math.floor((width - used) / 2));
  return cellOf;
}

/** The index strip's cells: where each program's cell starts and how wide it is. */
export function stripCells(count: number): { x: number; w: number }[] {
  if (count <= 0) return [];
  const { w, start } = stripCell(count);
  return Array.from({ length: count }, (_, i) => ({
    x: start + i * (w + 1),
    w,
  }));
}

/**
 * Every dot of the display, row by row, ROWS * COLS long. A running scene
 * passes its own `out` so a frame of the name's run allocates nothing.
 */
export function renderDisplay(
  { index, count, name, step = Infinity }: DisplayInput,
  out: Uint8Array = new Uint8Array(ROWS * COLS)
): Uint8Array {
  // The faint matrix under everything, like an unlit LCD.
  out.fill(1);
  const live = index !== null && index >= 0 && index < count;

  if (live) {
    const { text, x } = place(name, step);
    let col = x;
    for (let i = 0; i < text.length; i++) {
      const char = text.charAt(i);
      if (col >= COLS) break;
      const rows = LETTERS[char];
      if (!rows) continue;
      blit(out, rows, col, TEXT_Y, 2);
      col += (rows[0]?.length ?? 0) + 1;
    }
  } else {
    // No signal: a flat line where the name would be.
    const y = TEXT_Y + Math.floor(TEXT_ROWS / 2);
    for (let x = 0; x < COLS; x++) out[y * COLS + x] = 2;
  }

  const n = live ? (index + 1) % 100 : -1;
  blit(out, (live ? DIGITS[Math.floor(n / 10)] : DASH) ?? DASH, 0, BAND_Y, 2);
  blit(out, (live ? DIGITS[n % 10] : DASH) ?? DASH, 4, BAND_Y, 2);

  const cell = stripCell(count);
  for (let i = 0; i < count; i++) {
    const selected = live && i === index;
    const top = selected ? BAND_Y : BAND_Y + 2;
    const left = cell.start + i * (cell.w + 1);
    for (let y = top; y < BAND_Y + 5; y++) {
      for (let x = left; x < left + cell.w && x < COLS; x++) {
        out[y * COLS + x] = selected ? 3 : 2;
      }
    }
  }
  return out;
}
