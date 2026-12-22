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
 * The swings a section of the story spans, when the pen's time is shared
 * evenly between `count` sections: section `i` runs from swing `from` to
 * swing `to`, counted from 1.
 */
export function sectionSwings(
  i: number,
  count: number,
  swings: number
): { from: number; to: number } {
  const n = Math.max(1, count);
  const from = Math.floor((i / n) * swings) + 1;
  const to = Math.max(from, Math.round(((i + 1) / n) * swings));
  return { from, to };
}

/**
 * Pen time from the reader's place: the activation line's position
 * against the sections' tops (document px, in order) and the story's
 * end. Inside section i a fraction f of the way, it is (i + f) / count;
 * before the first it is 0, after the end 1.
 */
export function penTime(
  line: number,
  tops: ArrayLike<number>,
  end: number
): number {
  const n = tops.length;
  if (n === 0) return 0;
  const first = tops[0] ?? 0;
  if (line <= first) return 0;
  for (let i = 0; i < n; i++) {
    const top = tops[i] ?? 0;
    const next = i + 1 < n ? (tops[i + 1] ?? end) : end;
    if (line < next) {
      const span = Math.max(1, next - top);
      return (i + Math.min(1, Math.max(0, (line - top) / span))) / n;
    }
  }
  return 1;
}
