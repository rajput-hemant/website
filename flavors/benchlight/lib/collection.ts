import { orderProjectsForCatalog } from "@/lib/data/project-order";
import type { Project } from "@/lib/data/types";

import { signsFor, type Sign, type SignSource } from "./neon/sign";

export type Card = {
  sign: Sign;
  tagline: string;
  href: string;
  year: number | null;
};

export type Collection = {
  /** Projects in the shop's order: the signs are numbered so. */
  projects: Project[];
  sources: SignSource[];
  signs: Sign[];
  cards: Card[];
  /** The earliest and latest plausible years, when any. */
  first: number | null;
  last: number | null;
};

export const projectHref = (slug: string) =>
  `/projects/${encodeURIComponent(slug)}`;

export const sourceOf = (p: Project): SignSource => ({
  slug: p.slug,
  name: p.name,
  status: p.status,
  stack: p.stack.length,
  featured: p.featured,
});

const plausible = (y: number | null) =>
  y !== null && Number.isInteger(y) && y > 1990 && y < 2200 ? y : null;

/** The projects as signs, each a job on the bench. */
export function collection(projects: readonly Project[]): Collection {
  const ordered = orderProjectsForCatalog(projects);
  const sources = ordered.map(sourceOf);
  const signs = signsFor(sources);
  const years = ordered
    .map((p) => plausible(p.year))
    .filter((y): y is number => y !== null);
  return {
    projects: ordered,
    sources,
    signs,
    cards: signs.map((sign, i) => ({
      sign,
      tagline: ordered[i]?.tagline ?? "",
      href: projectHref(sign.slug),
      year: plausible(ordered[i]?.year ?? null),
    })),
    first: years.length ? Math.min(...years) : null,
    last: years.length ? Math.max(...years) : null,
  };
}

/** How a status is named on a work order. */
export const STATUS_NAME: Readonly<Record<string, string>> = {
  active: "Active",
  maintained: "Maintained",
  archived: "Archived",
  wip: "In progress",
};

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

/** Small counts in words, as a caption writes them; numerals past twelve. */
export const spell = (n: number) => WORDS[n] ?? String(n);

/** "one sign", "nine signs". */
export const plural = (n: number, one: string, many = `${one}s`) =>
  `${spell(n)} ${n === 1 ? one : many}`;

/** The first letter set as a capital, for a count that opens a sentence. */
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Two-digit numbers: 1 → "01". */
export const pad2 = (n: number) => String(n).padStart(2, "0");
