/**
 * The glass rack on the resume: one stick of stock per skill, racked by
 * skill group. A stick has been bent into a sign when that sign's project
 * lists the skill in its stack; lit, it shows each of those signs in its
 * own gas's colour, so every colour on it is a fact from the catalogue.
 */
import type { Project, SkillGroup } from "@/lib/data/types";

import { fillFor, lightName, signNo } from "./neon/sign";

/** "Next.js", "next js" and "NextJS" are one stock; "CSS" is not "Tailwind CSS". */
export const stockKey = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9+#]/g, "");

export type RackSign = {
  no: string;
  slug: string;
  name: string;
  /** The lit tube's colour and its plain name. */
  colour: string;
  light: string;
};

export type Stick = {
  id: string;
  name: string;
  group: string;
  /** The signs this stock went into, in the shop's order. */
  signs: RackSign[];
};

export type RackRow = { id: string; title: string; sticks: Stick[] };

export type Rack = {
  rows: RackRow[];
  /** The most signs any one stick went into, for the sticks' lengths. */
  most: number;
  /** The stick pulled on arrival: the most used, earliest on a tie. */
  first: string;
};

/** `projects` in the shop's order, so the numbers match the wall's. */
export function rackOf(
  skills: readonly SkillGroup[],
  projects: readonly Project[]
): Rack {
  const stacks = projects.map((p) => new Set(p.stack.map(stockKey)));
  const seen = new Set<string>();
  let most = 0;
  let first = "";
  let best = -1;
  const rows = skills
    .map((group) => {
      const sticks: Stick[] = [];
      for (const name of group.items) {
        const key = stockKey(name);
        const id = `${group.id}-${key}`;
        if (!key || seen.has(id)) continue;
        seen.add(id);
        const signs = projects.flatMap((p, i): RackSign[] => {
          if (!stacks[i]?.has(key)) return [];
          const fill = fillFor(p.status);
          return [
            {
              no: signNo(i),
              slug: p.slug,
              name: p.name,
              colour: fill.lit,
              light: lightName(fill),
            },
          ];
        });
        most = Math.max(most, signs.length);
        if (signs.length > best) {
          best = signs.length;
          first = id;
        }
        sticks.push({ id, name, group: group.title, signs });
      }
      return { id: group.id, title: group.title, sticks };
    })
    .filter((row) => row.sticks.length > 0);
  return { rows, most, first };
}

/** A stick's length on the rack, 0.18 to 1: an unbent stick is a short offcut, never nothing. */
export const stickLength = (signs: number, most: number) =>
  most > 0 ? 0.18 + 0.82 * Math.min(1, signs / most) : 0.18;

/** "Bent into 4 of 9 signs", or the plain truth for stock still on the rack. */
export function stockLine(stick: Stick, total: number): string {
  const n = stick.signs.length;
  if (n === 0) return "On the rack: no sign lists it yet";
  return `Bent into ${n} of ${total} ${total === 1 ? "sign" : "signs"}`;
}

/**
 * The rack's rows in two runs of even height, in order: the first rows
 * fill the left arm and the rest the right, so a phone's single column
 * reads in the same order.
 */
export function rackHalves(rows: readonly RackRow[]): [RackRow[], RackRow[]] {
  const size = (row: RackRow) => row.sticks.length + 1.5;
  const total = rows.reduce((sum, row) => sum + size(row), 0);
  let best = rows.length;
  let gap = Infinity;
  let left = 0;
  for (let k = 0; k <= rows.length; k++) {
    const diff = Math.abs(total - 2 * left);
    if (diff < gap) {
      gap = diff;
      best = k;
    }
    const row = rows[k];
    if (row) left += size(row);
  }
  return [rows.slice(0, best), rows.slice(best)];
}
