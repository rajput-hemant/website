/**
 * The two counters on the inner pages, as plain numbers: the scintillator
 * on Now (one paddle per note, its pulse as tall as the note is long) and
 * the calorimeter on the resume (one layer per skill group, a cell lit for
 * each skill). Nothing here touches the page, so it is tested alone.
 */

/** The words in a note, counted the way a reader would. */
export function wordsIn(text: string): number {
  return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/**
 * Pulse heights, 0 to 1: the longest note reaches the top of the scope,
 * the rest in proportion, never below a fifth so a short note still reads.
 */
export function pulseHeights(counts: readonly number[]): number[] {
  const top = Math.max(1, ...counts);
  return counts.map((c) => Math.max(0.2, c / top));
}

export type Scope = {
  /** The width and height of the scope's drawing, in its own units. */
  width: number;
  height: number;
  /** Where the trace rests, from the top. */
  base: number;
  /** The tallest pulse, in units. */
  reach: number;
};

/** Where the pulse of note `i` of `n` peaks along the trace. */
export function pulseAt(i: number, n: number, scope: Scope): number {
  const margin = scope.width * 0.12;
  if (n <= 1) return scope.width / 2;
  return margin + (i * (scope.width - margin * 2)) / (n - 1);
}

const round = (v: number) => Math.round(v * 10) / 10;

/**
 * One pulse as a phototube gives it: a sharp rise, then a slower
 * exponential fall back to the base line. Returned as an SVG path that
 * starts and ends on the base line, so the pulses and the line between
 * them join into one trace.
 */
export function pulsePath(
  x: number,
  height: number,
  scope: Scope,
  rise = 6,
  fall = 46
): string {
  const top = scope.base - height * scope.reach;
  const start = x - rise;
  const points = [
    `M${round(start - 4)} ${scope.base}`,
    `L${round(start)} ${scope.base}`,
  ];
  points.push(`L${round(x)} ${round(top)}`);
  for (let k = 1; k <= 8; k++) {
    const t = (k / 8) * fall;
    const y = scope.base - height * scope.reach * Math.exp((-3 * t) / fall);
    points.push(`L${round(x + t)} ${round(y)}`);
  }
  points.push(`L${round(x + fall + 4)} ${scope.base}`);
  return points.join(" ");
}

/** The base line under the pulses, from edge to edge. */
export function baseLine(scope: Scope): string {
  return `M0 ${scope.base} H${scope.width}`;
}

/**
 * The calorimeter's grid: five cells across and two to six rows for the
 * largest group; past thirty skills the grid widens instead, so every skill
 * keeps a cell.
 */
export function caloGrid(counts: readonly number[]): {
  cols: number;
  rows: number;
} {
  const top = Math.max(1, ...counts);
  const cols = Math.max(5, Math.ceil(top / 6));
  return { cols, rows: Math.min(6, Math.max(2, Math.ceil(top / cols))) };
}

/**
 * The order cells take energy in: a shower deposits most at its core, so
 * the cell nearest the middle lights first and the rest follow outward
 * (ties broken left to right, top to bottom, so the order is fixed).
 */
export function showerOrder(cols: number, rows: number): number[] {
  const cx = (cols - 1) / 2;
  const cy = (rows - 1) / 2;
  return Array.from({ length: cols * rows }, (_, i) => i).sort((a, b) => {
    const da = (Math.floor(a / cols) - cy) ** 2 + ((a % cols) - cx) ** 2;
    const db = (Math.floor(b / cols) - cy) ** 2 + ((b % cols) - cx) ** 2;
    return da - db || a - b;
  });
}

/**
 * For each cell of a layer, the rank at which it lit (0 first), or -1 when
 * the layer's energy did not reach it.
 */
export function litRanks(count: number, cols: number, rows: number): number[] {
  const ranks = new Array<number>(cols * rows).fill(-1);
  showerOrder(cols, rows).forEach((cell, rank) => {
    if (rank < count) ranks[cell] = rank;
  });
  return ranks;
}
