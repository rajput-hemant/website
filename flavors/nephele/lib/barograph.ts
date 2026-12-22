/**
 * The observer's barograph (Experience): the record as a chart on a
 * drum. The drum turns once over the whole record, a month a step, and
 * the pen draws how many roles were held at once (the trace rises when
 * two overlapped). Pure: the server draws the drum and the page's binder
 * turns it with the same numbers.
 */

/** Facets the drum's paper is laid on: 15 degrees each. */
export const FACETS = 24;

/** The chart's own units: each facet is 100 wide and 200 tall. */
export const CHART_W = FACETS * 100;
export const CHART_H = 200;

/** A month as a single count: years times twelve plus the month, from an ISO date. */
export function monthOf(iso: string): number {
  const [y, m] = iso.split("-").map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(m)) return 0;
  return (y ?? 0) * 12 + ((m ?? 1) - 1);
}

export const monthOfDate = (date: Date) =>
  date.getUTCFullYear() * 12 + date.getUTCMonth();

const NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "March 2024" for a month count. */
export const monthName = (month: number) =>
  `${NAMES[((month % 12) + 12) % 12] ?? ""} ${Math.floor(month / 12)}`;

export type Span = { id: string; from: number; to: number };

export type Trace = {
  /** The first month on the drum, and how many after it (to today). */
  start: number;
  months: number;
  /** Roles held at once, for each month from `start` to `start + months`. */
  held: number[];
  spans: Span[];
};

/** The record of a list of roles, to `today`. An empty list is one blank month. */
export function recordOf(
  roles: readonly {
    id: string;
    startDate: string;
    endDate?: string | undefined;
  }[],
  today: Date
): Trace {
  const now = monthOfDate(today);
  const spans = roles.map((r) => ({
    id: r.id,
    from: monthOf(r.startDate),
    to: Math.min(now, r.endDate ? monthOf(r.endDate) : now),
  }));
  const start = spans.length ? Math.min(...spans.map((s) => s.from)) : now;
  const months = Math.max(1, now - start);
  const held = Array.from({ length: months + 1 }, (_, i) => {
    const m = start + i;
    return spans.filter((s) => s.from <= m && m <= s.to).length;
  });
  return {
    start,
    months,
    held,
    spans: spans.map((s) => ({ ...s, from: s.from - start, to: s.to - start })),
  };
}

/** Where a month (from the start) sits across the chart. */
export const xOf = (month: number, months: number) =>
  (month / Math.max(1, months)) * CHART_W * 0.94 + CHART_W * 0.03;

/** The pen's height for a count of roles held at once. */
export const yOf = (held: number) => CHART_H * 0.84 - Math.min(held, 3) * 40;

/** The trace as an SVG path: a step for each month. */
export function tracePath(record: Pick<Trace, "held" | "months">): string {
  const { held, months } = record;
  let d = "";
  for (let i = 0; i < held.length; i++) {
    const x0 = xOf(i, months).toFixed(1);
    const x1 = xOf(Math.min(i + 1, months), months).toFixed(1);
    const y = yOf(held[i] ?? 0).toFixed(1);
    d += i === 0 ? `M${x0} ${y}H${x1}` : `V${y}H${x1}`;
  }
  return d;
}

/** The drum's turn, degrees, that brings a month to the pen. */
export const turnFor = (month: number, months: number) =>
  -(xOf(month, months) / CHART_W) * 360;

/** The roles held in a month (from the start). */
export const heldAt = (spans: readonly Span[], month: number) =>
  spans.filter((s) => s.from <= month && month <= s.to);
