import type { Now, Update } from "@/lib/data/types";
import { formatMonthYear, monthIndex } from "@/lib/format";

import { wavelengthColor } from "./spectrum";

/**
 * The spectroscope on /now: the log read as an emission spectrum. The band
 * runs from violet to red across the log's own time, from its first entry
 * to the day the page was updated, so a line's place is its date and
 * nothing else. Every entry is a thin line; what is in focus now is a
 * bright triplet at the red end, one line for each thing.
 */

const VIOLET = 400;
const RED = 680;
/** The band's margins, as a share of its width, so no line sits on an edge. */
const EDGE = 0.04;

export type ScopeLine = {
  id: string;
  /** Month index (`year * 12 + month - 1`). */
  month: number;
  /** Across the band, EDGE to 1 - EDGE. */
  at: number;
  nm: number;
  color: string;
} & (
  | { kind: "entry"; entry: Update }
  | { kind: "now"; items: Now["items"]; updatedAt: string }
);

export type Scope = { from: number; to: number; lines: ScopeLine[] };

/** Where a month falls across the band. */
export function bandAt(from: number, to: number, month: number): number {
  const share = to <= from ? 1 : (month - from) / (to - from);
  return EDGE + Math.min(1, Math.max(0, share)) * (1 - 2 * EDGE);
}

const tone = (at: number) => {
  const nm = Math.round(VIOLET + at * (RED - VIOLET));
  return { nm, color: wavelengthColor(nm) };
};

const dayOf = (line: ScopeLine) =>
  line.kind === "entry" ? line.entry.date : line.updatedAt;

/** The log's spectrum, oldest line first; the present last when there is anything in focus. */
export function spectroscope(entries: readonly Update[], now: Now): Scope {
  const months = entries.map((entry) => monthIndex(entry.date));
  const until = monthIndex(now.updatedAt);
  const from = Math.min(until, ...months);
  const to = Math.max(until, ...months);
  const lines: ScopeLine[] = [];
  entries.forEach((entry, i) => {
    const month = months[i] ?? until;
    const at = bandAt(from, to, month);
    lines.push({ id: entry.id, month, at, ...tone(at), kind: "entry", entry });
  });
  // Oldest first; entries of one month by their day.
  lines.sort((a, b) => a.month - b.month || dayOf(a).localeCompare(dayOf(b)));
  if (now.items.length > 0) {
    const at = bandAt(from, to, until);
    lines.push({
      id: "now",
      month: until,
      at,
      ...tone(at),
      kind: "now",
      items: now.items,
      updatedAt: now.updatedAt,
    });
  }
  return { from, to, lines };
}

/** The line nearest `month`; on a tie the later one, so the present wins its month. */
export function nearestLine(scope: Scope, month: number): number {
  let best = -1;
  let gap = Infinity;
  scope.lines.forEach((line, i) => {
    const d = Math.abs(line.month - month);
    if (d <= gap) {
      best = i;
      gap = d;
    }
  });
  return best;
}

/** The month of the next (or previous) line from `month`, or `month` at the end of the band. */
export function stepLine(scope: Scope, month: number, dir: 1 | -1): number {
  const months = scope.lines.map((line) => line.month);
  const next =
    dir > 0
      ? months.find((m) => m > month)
      : months.filter((m) => m < month).at(-1);
  return next ?? month;
}

/** "Mar 2024" for a month index. */
export function monthLabel(month: number): string {
  const year = Math.floor(month / 12);
  const m = String((month % 12) + 1).padStart(2, "0");
  return formatMonthYear(`${year}-${m}-01`);
}
