import type { Figure } from "./figure";

/**
 * The swing against time, for the project page's envelope: the pen's
 * across pendulum drawn as an oscillogram from the first swing to the
 * lift, with the decay envelope it dies inside. Pen time runs across
 * `width`, the swing up and down about the middle of `height`.
 */
const TAU = Math.PI * 2;

const r1 = (n: number) => (Math.round(n * 10) / 10).toString();

/** The across swing, as a path: `perSwing` points a swing. */
export function oscillogram(
  f: Pick<Figure, "x" | "swings" | "reach">,
  width: number,
  height: number,
  perSwing = 14
): string {
  const n = Math.max(2, Math.ceil(f.swings * perSwing));
  const mid = height / 2;
  const k = (height / 2) * 0.92;
  let d = "";
  for (let i = 0; i <= n; i++) {
    const t = (f.swings * i) / n;
    const a = (f.x.amp / f.reach) * Math.exp(-f.x.damp * t);
    const y = mid - a * Math.sin(TAU * f.x.freq * t + f.x.phase) * k;
    const x = (width * i) / n;
    d += `${i === 0 ? "M" : "L"}${r1(x)} ${r1(y)}`;
  }
  return d;
}

/** The envelope above and below the swing: two curves, one path. */
export function envelope(
  f: Pick<Figure, "x" | "swings" | "reach">,
  width: number,
  height: number,
  steps = 48
): string {
  const mid = height / 2;
  const k = (height / 2) * 0.92;
  let top = "";
  let bottom = "";
  for (let i = 0; i <= steps; i++) {
    const t = (f.swings * i) / steps;
    const a = (f.x.amp / f.reach) * Math.exp(-f.x.damp * t) * k;
    const x = r1((width * i) / steps);
    top += `${i === 0 ? "M" : "L"}${x} ${r1(mid - a)}`;
    bottom += `${i === 0 ? "M" : "L"}${x} ${r1(mid + a)}`;
  }
  return `${top}${bottom}`;
}

/**
 * Each section's share of the pen's time, from its weight (its height on
 * the page, or before the page is measured an estimate from its length):
 * the shares sum to 1, and a section with no weight still gets a sliver.
 */
export function shares(weights: readonly number[]): number[] {
  const n = weights.length;
  if (n === 0) return [];
  const w = weights.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const total = w.reduce((a, b) => a + b, 0);
  if (total <= 0) return w.map(() => 1 / n);
  const floor = 0.02 / n;
  const lifted = w.map((v) => Math.max(floor, v / total));
  const sum = lifted.reduce((a, b) => a + b, 0);
  return lifted.map((v) => v / sum);
}

/** Where each section starts in pen time, from its share (0 for the first). */
export function starts(parts: readonly number[]): number[] {
  const out: number[] = [];
  let at = 0;
  for (const p of parts) {
    out.push(at);
    at += p;
  }
  return out;
}

/**
 * The swings a section of the story spans, given every section's share of
 * the pen's time: section `i` runs from swing `from` to swing `to`,
 * counted from 1.
 */
export function sectionSwings(
  i: number,
  parts: readonly number[],
  swings: number
): { from: number; to: number } {
  const at = starts(parts);
  const begin = at[i] ?? 0;
  const end = begin + (parts[i] ?? 0);
  const from = Math.floor(begin * swings) + 1;
  const to = Math.max(from, Math.round(end * swings));
  return { from, to };
}

/**
 * Pen time from the reader's place, by distance: 0 where the reading line
 * sits with the page at its top (`start`), 1 where it meets the end of the
 * story (`end`), straight between, so every pixel read moves the pen the
 * same. Sections share the time by their heights for the same reason.
 */
export function penTime(line: number, start: number, end: number): number {
  if (!(end > start)) return line >= end ? 1 : 0;
  return Math.min(1, Math.max(0, (line - start) / (end - start)));
}

/** The section a pen time falls in, from the sections' starts. */
export function sectionAt(t: number, at: readonly number[]): number {
  let index = 0;
  for (let i = 1; i < at.length; i++) {
    if (t >= (at[i] ?? 1)) index = i;
  }
  return index;
}
