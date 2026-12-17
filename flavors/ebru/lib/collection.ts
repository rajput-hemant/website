import { orderProjectsForCatalog } from "@/lib/data/project-order";
import type { Project } from "@/lib/data/types";

import { encodePull } from "./marbling/board";
import {
  latestYear,
  sheetsFor,
  type Sheet,
  type SheetSource,
} from "./marbling/sheet";

export type Plate = {
  sheet: Sheet;
  tagline: string;
  href: string;
  /** The sheet as text for its canvas: the painter pulls it from this. */
  pull: string;
};

export type Collection = {
  /** Projects in the book's order: the samples are numbered so. */
  projects: Project[];
  sources: SheetSource[];
  sheets: Sheet[];
  plates: Plate[];
  latest: number | null;
  /** The earliest and latest plausible years, when any. */
  first: number | null;
  last: number | null;
};

export const projectHref = (slug: string) =>
  `/projects/${encodeURIComponent(slug)}`;

export const sourceOf = (p: Project): SheetSource => ({
  slug: p.slug,
  name: p.name,
  status: p.status,
  year: p.year,
  stack: p.stack.length,
  featured: p.featured,
});

/** The projects as sheets, each a sample in the book. */
export function collection(projects: readonly Project[]): Collection {
  const ordered = orderProjectsForCatalog(projects);
  const sources = ordered.map(sourceOf);
  const sheets = sheetsFor(sources);
  const latest = latestYear(sources);
  const years = sheets
    .map((s) => s.year)
    .filter((y): y is number => y !== null);
  return {
    projects: ordered,
    sources,
    sheets,
    latest,
    plates: sheets.map((sheet, i) => ({
      sheet,
      tagline: ordered[i]?.tagline ?? "",
      href: projectHref(sheet.slug),
      pull: encodePull({
        source: sources[i] ?? sheet,
        index: i,
        latest,
      }),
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

/** "one sheet", "nine sheets". */
export const plural = (n: number, one: string, many = `${one}s`) =>
  `${spell(n)} ${n === 1 ? one : many}`;

/** The first letter set as a capital, for a count that opens a sentence. */
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Two-digit numbers: 1 → "01". */
export const pad2 = (n: number) => String(n).padStart(2, "0");
