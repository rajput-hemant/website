import type { Update } from "@/lib/data/types";
import { formatMonthYear, monthIndex } from "@/lib/format";

/**
 * The spy hole on /now: the studio diary read as one long firing, a
 * pyrometric cone set in the pack for every year the diary has entries.
 * The heat is a month on the diary's own span. A year's cone leans as its
 * entries are written and goes down only once the heat is past the end of
 * that year, so the year still in the kiln stands bent but not down.
 */

export type DiaryCone = {
  year: number;
  /** Month index (`year * 12 + month - 1`) of each entry that year, ascending. */
  months: number[];
};

export type DiaryEntry = {
  id: string;
  month: number;
  text: string;
  link?: string | undefined;
};

export type SpyHole = {
  /** The first month of the span: the oldest entry's. */
  from: number;
  /** The last: the newest entry's, or the date the page was updated if later. */
  to: number;
  cones: DiaryCone[];
  /** Every entry, oldest first. */
  entries: DiaryEntry[];
};

/** How far a year still in the kiln may lean before its year is out. */
export const OPEN_LEAN = 0.85;

/** The firing the diary describes, or null when the diary is empty. */
export function spyHole(
  entries: readonly Update[],
  updatedAt?: string
): SpyHole | null {
  if (entries.length === 0) return null;
  const sorted = entries
    .map((entry) => ({
      id: entry.id,
      month: monthIndex(entry.date),
      text: entry.text,
      link: entry.link,
    }))
    .sort((a, b) => a.month - b.month);
  const first = sorted[0];
  const last = sorted.at(-1);
  if (!first || !last) return null;
  const until = updatedAt ? monthIndex(updatedAt) : last.month;
  const cones: DiaryCone[] = [];
  for (const entry of sorted) {
    const year = Math.floor(entry.month / 12);
    const cone = cones.at(-1);
    if (cone?.year === year) cone.months.push(entry.month);
    else cones.push({ year, months: [entry.month] });
  }
  return {
    from: first.month,
    to: Math.max(last.month, until),
    cones,
    entries: sorted,
  };
}

/** 0 standing to 1 down: how far a year's cone has bent at `heat`. */
export function coneBend(cone: DiaryCone, heat: number): number {
  if (heat >= cone.year * 12 + 11) return 1;
  if (cone.months.length === 0) return 0;
  const written = cone.months.filter((m) => m <= heat).length;
  return (OPEN_LEAN * written) / cone.months.length;
}

/** The entries written by `heat`, oldest first. */
export function writtenBy(spy: SpyHole, heat: number): DiaryEntry[] {
  return spy.entries.filter((entry) => entry.month <= heat);
}

/** 0 to 1: how far through the span `heat` is, which sets the glow. */
export function heatShare(spy: SpyHole, heat: number): number {
  if (spy.to <= spy.from) return 1;
  return Math.min(1, Math.max(0, (heat - spy.from) / (spy.to - spy.from)));
}

/** The last month of the next (or the previous) year from `heat`, kept inside the span. */
export function yearStep(spy: SpyHole, heat: number, dir: 1 | -1): number {
  const year = Math.floor(heat / 12);
  const target =
    dir > 0
      ? (heat % 12 === 11 ? year + 1 : year) * 12 + 11
      : (year - 1) * 12 + 11;
  return Math.min(spy.to, Math.max(spy.from, target));
}

/** "Mar 2024" for a month index. */
export function monthLabel(month: number): string {
  const year = Math.floor(month / 12);
  const m = String((month % 12) + 1).padStart(2, "0");
  return formatMonthYear(`${year}-${m}-01`);
}
