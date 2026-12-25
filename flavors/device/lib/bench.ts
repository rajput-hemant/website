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

/** Where each board's slot sits along the logic board, in drawing units. */
export function slotsFor(count: number): { x: number; w: number }[] {
  const from = 420;
  const to = 580;
  const gap = 12;
  const w = Math.min(140, (to - from - gap * (count - 1)) / Math.max(1, count));
  return Array.from({ length: count }, (_, i) => ({
    x: Math.round((from + i * (w + gap)) * 10) / 10,
    w: Math.round(w * 10) / 10,
  }));
}
