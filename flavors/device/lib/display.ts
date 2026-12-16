/**
 * The unit's display: a 48 by 14 dot matrix. Pure, so the 3D scene, the
 * drawn poster and the tests all light the same dots. It shows the program
 * number in large dots, the program's signature (a bar graph seeded by its
 * slug, so every program draws its own) and an index strip with one cell
 * per program, the selected one in signal orange. The same facts are
 * always in the DOM beside it; the dots never carry anything alone.
 */
export const COLS = 48;
export const ROWS = 14;

/** Off, dim (an unlit but visible dot), on, and signal. */
export type Dot = 0 | 1 | 2 | 3;

export type DisplayInput = {
  /** The selected program, from 0, or null for no signal. */
  index: number | null;
  count: number;
  /** Seeds the signature: the program's slug. */
  seed: string;
};

/* 5 by 7 glyphs, one row per string, for the digits and a dash. */
const GLYPHS: Record<string, readonly string[]> = {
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
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
};

/** FNV-1a, so a slug always draws the same signature. */
export function hash(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** A tiny seeded generator (mulberry32) for the signature bars. */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Signature columns start here; the number sits to their left. */
export const SIGNATURE_X = 24;
const SIGNATURE_ROWS = 8;
const STRIP_Y = 10;

function glyph(out: Uint8Array, char: string, x0: number, value: Dot) {
  const rows = GLYPHS[char] ?? GLYPHS["-"] ?? [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== "1") continue;
      // Each glyph dot is drawn 2 by 2, so the number fills the height.
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          out[(y * 2 + dy) * COLS + x0 + x * 2 + dx] = value;
        }
      }
    }
  });
}

/** The heights (1..8) of the program's signature bars, one per column. */
export function signature(seed: string): number[] {
  const next = random(hash(seed));
  const bars: number[] = [];
  let level = 2 + next() * 4;
  for (let x = 0; x < COLS - SIGNATURE_X; x++) {
    level += (next() - 0.5) * 3.2;
    level = Math.min(SIGNATURE_ROWS, Math.max(1, level));
    bars.push(Math.round(level));
  }
  return bars;
}

/** The index strip's cells: where each program's cell starts and how wide it is. */
export function stripCells(count: number): { x: number; w: number }[] {
  const width = COLS - SIGNATURE_X;
  if (count <= 0) return [];
  const w = Math.max(1, Math.floor((width + 1) / count) - 1);
  const used = count * (w + 1) - 1;
  const start = SIGNATURE_X + Math.max(0, Math.floor((width - used) / 2));
  return Array.from({ length: count }, (_, i) => ({
    x: start + i * (w + 1),
    w,
  }));
}

/** Every dot of the display, row by row, ROWS * COLS long. */
export function renderDisplay({
  index,
  count,
  seed,
}: DisplayInput): Uint8Array {
  const out = new Uint8Array(ROWS * COLS);
  // The faint matrix under everything, like an unlit LCD.
  out.fill(1);
  const live = index !== null && index >= 0 && index < count;
  const digits = live
    ? String(index + 1)
        .padStart(2, "0")
        .slice(-2)
    : "--";
  glyph(out, digits.charAt(0), 0, 2);
  glyph(out, digits.charAt(1), 12, 2);

  if (live) {
    signature(seed).forEach((height, i) => {
      for (let y = SIGNATURE_ROWS - height; y < SIGNATURE_ROWS; y++) {
        out[y * COLS + SIGNATURE_X + i] = 2;
      }
    });
  } else {
    // No signal: a flat line across the signature.
    for (let x = SIGNATURE_X; x < COLS; x++) {
      out[(SIGNATURE_ROWS - 1) * COLS + x] = 2;
    }
  }

  stripCells(count).forEach((cell, i) => {
    const selected = live && i === index;
    const top = selected ? STRIP_Y : STRIP_Y + 2;
    for (let y = top; y < ROWS; y++) {
      for (let x = cell.x; x < cell.x + cell.w; x++) {
        out[y * COLS + x] = selected ? 3 : 2;
      }
    }
  });
  return out;
}
