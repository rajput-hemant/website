import { orderProjectsForCatalog } from "@/lib/data/project-order";
import type { Project } from "@/lib/data/types";

import {
  figuresFor,
  type Figure,
  type FigureSource,
} from "./harmonograph/figure";

export type Plate = {
  figure: Figure;
  tagline: string;
  href: string;
  /** How many tools the project names. */
  stack: number;
};

export type Collection = {
  /** Projects in catalogue order: the plates are numbered so. */
  projects: Project[];
  sources: FigureSource[];
  figures: Figure[];
  plates: Plate[];
  /** The earliest and latest plausible years, when any. */
  first: number | null;
  last: number | null;
};

export const projectHref = (slug: string) =>
  `/projects/${encodeURIComponent(slug)}`;

export const sourceOf = (p: Project): FigureSource => ({
  slug: p.slug,
  name: p.name,
  status: p.status,
  year: p.year,
  stack: p.stack.length,
  featured: p.featured,
});

/** The projects as figures, each on its own plate. */
export function collection(projects: readonly Project[]): Collection {
  const ordered = orderProjectsForCatalog(projects);
  const sources = ordered.map(sourceOf);
  const figures = figuresFor(sources);
  const years = figures
    .map((f) => f.year)
    .filter((y): y is number => y !== null);
  return {
    projects: ordered,
    sources,
    figures,
    plates: figures.map((figure, i) => ({
      figure,
      tagline: ordered[i]?.tagline ?? "",
      href: projectHref(figure.slug),
      stack: sources[i]?.stack ?? 0,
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

/** "one figure", "nine figures". */
export const plural = (n: number, one: string, many = `${one}s`) =>
  `${spell(n)} ${n === 1 ? one : many}`;

/** The first letter set as a capital, for a count that opens a sentence. */
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Two-digit catalogue numbers: 1 → "01". */
export const pad2 = (n: number) => String(n).padStart(2, "0");
