import type { SkillGroup } from "@/lib/data/types";

/**
 * The trial frame beside the data sheet: an optometrist's case of trial
 * lenses, one per skill group, its power the number of skills in it. Put a
 * lens in the frame and its group comes into focus on the test chart,
 * set as a chart is: one name on the top line, then two, three and so on
 * (five at most to a line), each line smaller than the one above.
 */

export type TrialLens = {
  id: string;
  title: string;
  /** Lines of the chart, top first. */
  rows: string[][];
  power: number;
};

/** A chart's lines: 1, 2, 3, 4, then 5 to a line until the names run out. */
export function chartRows(items: readonly string[]): string[][] {
  const rows: string[][] = [];
  let i = 0;
  for (let n = 1; i < items.length; n = Math.min(5, n + 1)) {
    rows.push(items.slice(i, i + n));
    i += n;
  }
  return rows;
}

export function trialLenses(skills: readonly SkillGroup[]): TrialLens[] {
  return skills
    .filter((group) => group.items.length > 0)
    .map((group) => ({
      id: group.id,
      title: group.title,
      rows: chartRows(group.items),
      power: group.items.length,
    }));
}

/** A chart line's type size in rem, falling by a fifth a line, never under 0.9375. */
export function rowSize(row: number): number {
  return Math.max(0.9375, Math.round(3 * 0.8 ** row * 1000) / 1000);
}
