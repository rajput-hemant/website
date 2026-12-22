/**
 * The timegrapher's arithmetic: each log entry becomes a beat mark on its
 * category's line, placed along the trace by its date. Pure, for tests.
 */

export type TraceEntry = { id: string; date: string; category: string };

export type TraceMark = {
  id: string;
  /** 0 to 1 along the trace, oldest at the left. */
  x: number;
  /** The category's line, 0 at the top. */
  line: number;
};

export type Trace = {
  lines: readonly string[];
  marks: TraceMark[];
  /** Each new year's start along the trace, after the first. */
  years: { year: string; x: number }[];
};

const day = (date: string) => Date.parse(`${date.slice(0, 10)}T00:00:00Z`);

export function trace(
  entries: readonly TraceEntry[],
  order: readonly string[]
): Trace {
  const lines = order.filter((c) => entries.some((e) => e.category === c));
  const times = entries.map((e) => day(e.date)).filter(Number.isFinite);
  if (times.length === 0) return { lines, marks: [], years: [] };
  const min = Math.min(...times);
  const max = Math.max(...times);
  const range = Math.max(1, max - min);
  const at = (t: number) => (max === min ? 0.5 : (t - min) / range);
  const marks = entries.flatMap((e) => {
    const t = day(e.date);
    const line = lines.indexOf(e.category);
    return Number.isFinite(t) && line >= 0
      ? [{ id: e.id, x: at(t), line }]
      : [];
  });
  const years: { year: string; x: number }[] = [];
  const first = new Date(min).getUTCFullYear();
  const last = new Date(max).getUTCFullYear();
  for (let y = first + 1; y <= last; y++) {
    years.push({ year: String(y), x: at(Date.UTC(y, 0, 1)) });
  }
  return { lines, marks, years };
}
