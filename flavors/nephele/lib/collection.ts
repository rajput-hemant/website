import { orderProjectsForCatalog } from "@/lib/data/project-order";
import type { Project } from "@/lib/data/types";

import { cloudsFor, type Cloud, type CloudSource } from "./atlas/cloud";

export type Plate = {
  cloud: Cloud;
  tagline: string;
  href: string;
  /** How many tools the project names. */
  stack: number;
};

export type Collection = {
  /** Projects in register order: the plates are numbered so. */
  projects: Project[];
  sources: CloudSource[];
  clouds: Cloud[];
  plates: Plate[];
  /** The earliest and latest plausible years, when any. */
  first: number | null;
  last: number | null;
};

export const projectHref = (slug: string) =>
  `/projects/${encodeURIComponent(slug)}`;

export const sourceOf = (p: Project): CloudSource => ({
  slug: p.slug,
  name: p.name,
  status: p.status,
  year: p.year,
  stack: p.stack.length,
  featured: p.featured,
});

/** The projects as clouds, each on its own plate. */
export function collection(projects: readonly Project[]): Collection {
  const ordered = orderProjectsForCatalog(projects);
  const sources = ordered.map(sourceOf);
  const clouds = cloudsFor(sources);
  const years = clouds
    .map((c) => c.year)
    .filter((y): y is number => y !== null);
  return {
    projects: ordered,
    sources,
    clouds,
    plates: clouds.map((cloud, i) => ({
      cloud,
      tagline: ordered[i]?.tagline ?? "",
      href: projectHref(cloud.slug),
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

/** Small counts in words, as a caption writes them; numerals past twelve. */
export const spell = (n: number) => WORDS[n] ?? String(n);

/** "one cloud", "nine clouds". */
export const plural = (n: number, one: string, many = `${one}s`) =>
  `${spell(n)} ${n === 1 ? one : many}`;

/** The first letter set as a capital, for a count that opens a sentence. */
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Two-digit register numbers: 1 → "01". */
export const pad2 = (n: number) => String(n).padStart(2, "0");
