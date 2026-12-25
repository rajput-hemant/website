/**
 * Now's galley proof, as numbers: the log counted year by year, the way a
 * compositor tallies a galley before it is made up. Each year the lines
 * set, by kind (most first, then by name), and the date of its first line;
 * the strip ends on the first line the log ever set. Pure.
 */
import type { Update, UpdateCategory } from "@/lib/data/types";

export type Tally = {
  year: string;
  count: number;
  kinds: { category: UpdateCategory; n: number }[];
  /** The year's earliest entry. */
  first: Update;
};

/** Newest-first entries tallied by year, newest year first. */
export function tallyYears(entries: readonly Update[]): Tally[] {
  const years = new Map<string, Update[]>();
  for (const entry of entries) {
    const year = entry.date.slice(0, 4);
    years.set(year, [...(years.get(year) ?? []), entry]);
  }
  const out: Tally[] = [];
  for (const [year, list] of years) {
    const counts = new Map<UpdateCategory, number>();
    for (const e of list)
      counts.set(e.category, (counts.get(e.category) ?? 0) + 1);
    const kinds = [...counts]
      .map(([category, n]) => ({ category, n }))
      .sort((a, b) => b.n - a.n || a.category.localeCompare(b.category));
    const first = list.reduce((a, b) => (b.date < a.date ? b : a));
    out.push({ year, count: list.length, kinds, first });
  }
  return out.sort((a, b) => b.year.localeCompare(a.year));
}

/** The first line the log ever set: its earliest entry. */
export function firstLine(entries: readonly Update[]): Update | undefined {
  let first: Update | undefined;
  for (const e of entries) if (!first || e.date < first.date) first = e;
  return first;
}
