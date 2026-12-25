/**
 * The glass rack on the resume: one stick of stock per skill, racked by
 * skill group. A stick has been bent into a sign when that sign's project
 * lists the skill in its stack; lit, it shows each of those signs in its
 * own gas's colour, so every colour on it is a fact from the catalogue.
 */
import type { Project, SkillGroup } from "@/lib/data/types";

import { fillFor, lightName, signNo, type Fill } from "./neon/sign";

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
  /** Its gas and glass, its hot core and its glass unlit. */
  gas: Fill["key"];
  core: string;
  cold: string;
};

export type Stick = {
  id: string;
  name: string;
  group: string;
  /** The signs this stock went into, in the shop's order. */
  signs: RackSign[];
};

export type RackRow = { id: string; title: string; sticks: Stick[] };

/**
 * Skills on the ticket that no sign's stack lists, by group: stock the shop
 * holds but has not bent into any of these signs. Named in the uncut-stock
 * bin, never shown as a stick of no length.
 */
export type Offcuts = { id: string; title: string; names: string[] };

/**
 * One gas the shop's signs are lit with, as a circuit on the rack: thrown,
 * it lights every stick that went into a sign of that gas, in that light.
 */
export type Circuit = {
  gas: Fill["key"];
  light: string;
  colour: string;
  /** Signs lit with this gas, and sticks of stock in them. */
  signs: number;
  sticks: number;
};

export type Rack = {
  /** Stock bent into at least one sign. */
  rows: RackRow[];
  uncut: Offcuts[];
  circuits: Circuit[];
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
  const uncut: Offcuts[] = [];
  const rows = skills
    .map((group) => {
      const sticks: Stick[] = [];
      const offcuts: string[] = [];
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
              gas: fill.key,
              core: fill.core,
              cold: fill.cold,
            },
          ];
        });
        if (signs.length === 0) {
          offcuts.push(name);
          continue;
        }
        most = Math.max(most, signs.length);
        if (signs.length > best) {
          best = signs.length;
          first = id;
        }
        sticks.push({ id, name, group: group.title, signs });
      }
      if (offcuts.length > 0) {
        uncut.push({ id: group.id, title: group.title, names: offcuts });
      }
      return { id: group.id, title: group.title, sticks };
    })
    .filter((row) => row.sticks.length > 0);
  return { rows, uncut, circuits: circuitsOf(projects, rows), most, first };
}

/** The gases the signs are lit with, in the fills' order, each with its reach. */
function circuitsOf(
  projects: readonly Project[],
  rows: readonly RackRow[]
): Circuit[] {
  const order: Fill["key"][] = [
    "neon-clear",
    "mercury-clear",
    "mercury-warm",
    "mercury-canary",
  ];
  const sticks = rows.flatMap((row) => row.sticks);
  return order.flatMap((gas): Circuit[] => {
    const lit = projects.filter((p) => fillFor(p.status).key === gas);
    const first = lit[0];
    if (!first) return [];
    const fill = fillFor(first.status);
    return [
      {
        gas,
        light: lightName(fill),
        colour: fill.lit,
        signs: lit.length,
        sticks: sticks.filter((s) => s.signs.some((sign) => sign.gas === gas))
          .length,
      },
    ];
  });
}

/** What a thrown circuit says: "Blue circuit: 6 sticks, in 3 signs". */
export function circuitLine(circuit: Circuit): string {
  const sticks = `${circuit.sticks} ${circuit.sticks === 1 ? "stick" : "sticks"}`;
  const signs = `${circuit.signs} ${circuit.signs === 1 ? "sign" : "signs"}`;
  const light = circuit.light[0]?.toUpperCase() + circuit.light.slice(1);
  return circuit.sticks > 0
    ? `${light} circuit: ${sticks} lit, in ${signs}`
    : `${light} circuit: ${signs}, none of their stock on this ticket`;
}

/** A stick's length on the rack, 0.18 to 1: a short stick still reads as glass. */
export const stickLength = (signs: number, most: number) =>
  most > 0 ? 0.18 + 0.82 * Math.min(1, signs / most) : 0.18;

/** "Bent into 4 of 9 signs". */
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
