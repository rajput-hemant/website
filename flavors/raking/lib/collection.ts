import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { blockText, projectSections } from "@/lib/data/sections";
import type { Project } from "@/lib/data/types";

import { gardenStones, type Stone, type StoneSource } from "./garden/stones";

export type KeyEntry = {
  stone: Stone;
  tagline: string;
  href: string;
};

export type Collection = {
  /** Projects in catalogue order: the garden sets them in this order. */
  projects: Project[];
  sources: StoneSource[];
  stones: Stone[];
  entries: KeyEntry[];
  /** The earliest and latest plausible years, when any. */
  first: number | null;
  last: number | null;
};

export const projectHref = (slug: string) =>
  `/projects/${encodeURIComponent(slug)}`;

export const sourceOf = (p: Project): StoneSource => ({
  slug: p.slug,
  name: p.name,
  status: p.status,
  year: p.year,
  stack: p.stack.length,
  featured: p.featured,
});

/** The projects as the garden sets them, with the key that names each stone. */
export function collection(projects: readonly Project[]): Collection {
  const ordered = orderProjectsForCatalog(projects);
  const sources = ordered.map(sourceOf);
  const stones = gardenStones(sources);
  const years = stones
    .map((s) => s.year)
    .filter((y): y is number => y !== null);
  return {
    projects: ordered,
    sources,
    stones,
    entries: stones.map((stone, i) => ({
      stone,
      tagline: ordered[i]?.tagline ?? "",
      href: projectHref(stone.slug),
    })),
    first: years.length ? Math.min(...years) : null,
    last: years.length ? Math.max(...years) : null,
  };
}

/** "2022 to 2025", "2024", or "undated". */
export function yearSpan(c: Pick<Collection, "first" | "last">): string {
  if (c.first === null || c.last === null) return "undated";
  return c.first === c.last ? String(c.first) : `${c.first} to ${c.last}`;
}

const WORDS = [
  "no",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
];

/** Small counts in words, as a caption writes them; figures past twelve. */
export const spell = (n: number) => WORDS[n] ?? String(n);

/** "1 stone", "9 stones". */
export const plural = (n: number, one: string, many = `${one}s`) =>
  `${spell(n)} ${n === 1 ? one : many}`;

/** The first letter set as a capital, for a count that opens a sentence. */
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Two-digit catalogue numbers: 1 → "01". */
export const pad2 = (n: number) => String(n).padStart(2, "0");

/** What stands behind a screen: the opening sentence of the project's own first part, and that part's heading, if it has one. */
export type Excerpt = { heading: string | null; text: string };

/**
 * The first sentence of the first part of a project that has any text,
 * word for word (a sentence ends at a full stop, question or exclamation
 * mark followed by a space or the end), else null. Nothing is added.
 */
export function openingLine(project: Project): Excerpt | null {
  for (const section of projectSections(project)) {
    for (const block of section.body) {
      const text = blockText(block);
      if (!text) continue;
      const end = /[.!?](?=\s|$)/.exec(text);
      return {
        heading: section.heading ?? null,
        text: end ? text.slice(0, end.index + 1) : text,
      };
    }
  }
  return null;
}
