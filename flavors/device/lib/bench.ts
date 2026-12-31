import { COLS, renderDisplay } from "./display";

/** The bench's display: the lit dots and the signal dots, as paths in grid units. */
export type BenchFrame = { on: string; signal: string };

/** The lit dots at one level, as one path in grid units. */
function dotPath(dots: Uint8Array, level: number) {
  let d = "";
  for (let i = 0; i < dots.length; i++) {
    if (dots[i] !== level) continue;
    d += `M${(i % COLS) + 0.15} ${Math.floor(i / COLS) + 0.15}h.7v.7h-.7z`;
  }
  return d;
}

/**
 * What the logic board's display shows for each board seated in it (its
 * title, in the unit's own capitals, its number and its place on the
 * strip), and last, with no board seated, the flat line of no signal.
 * Worked out on the server; the bench only picks a frame.
 */
export function benchFrames(titles: readonly string[]): BenchFrame[] {
  const count = titles.length;
  const frame = (index: number | null, name: string): BenchFrame => {
    const dots = renderDisplay({ index, count, name });
    return { on: dotPath(dots, 2), signal: dotPath(dots, 3) };
  };
  return [...titles.map((title, i) => frame(i, title)), frame(null, "")];
}

/**
 * The bench in the unit's own three-quarter view, as the poster draws the
 * unit: the board's plan (x along its length, y toward the front, in
 * drawing units) and a height z, to the drawing's x and y. The long edge
 * climbs to the right and the board recedes up and to the left, so its
 * top, its front edge and its left end show, as the unit's do.
 */
export const BENCH_AXES = {
  x: [0.96, -0.22],
  y: [0.3, 0.6],
} satisfies Record<"x" | "y", [number, number]>;

/** A point on the bench, plan x and y and height z, as drawing x and y. */
export function benchPoint(x: number, y: number, z = 0): [number, number] {
  return [
    Math.round((x * BENCH_AXES.x[0] + y * BENCH_AXES.y[0]) * 10) / 10,
    Math.round((x * BENCH_AXES.x[1] + y * BENCH_AXES.y[1] - z) * 10) / 10,
  ];
}

/** The SVG transform that lays flat plan drawing onto the board's top. */
export const BENCH_TOP = `matrix(${BENCH_AXES.x[0]} ${BENCH_AXES.x[1]} ${BENCH_AXES.y[0]} ${BENCH_AXES.y[1]} 0 0)`;

/** The fewest slots the board is drawn with: a bench, even with one board. */
export const SLOTS_MIN = 3;

/**
 * Where each slot sits along the logic board's back edge, in plan units:
 * one per board, and never fewer than `SLOTS_MIN`, the spare ones empty.
 */
export function slotsFor(count: number): { x: number; w: number }[] {
  const n = Math.max(SLOTS_MIN, count);
  const from = 196;
  const to = 572;
  const gap = 14;
  const w = (to - from - gap * (n - 1)) / n;
  return Array.from({ length: n }, (_, i) => ({
    x: Math.round((from + i * (w + gap)) * 10) / 10,
    w: Math.round(w * 10) / 10,
  }));
}
