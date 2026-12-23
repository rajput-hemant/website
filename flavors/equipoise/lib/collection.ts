import { orderProjectsForCatalog } from "@/lib/data/project-order";
import type { Project } from "@/lib/data/types";

import {
  mobileElements,
  type ElementSource,
  type MobileElement,
} from "./mobile/elements";

export type KeyEntry = {
  element: MobileElement;
  tagline: string;
  href: string;
};

export type Collection = {
  /** Projects in catalogue order: the mobile hangs them in this order. */
  projects: Project[];
  sources: ElementSource[];
  elements: MobileElement[];
  entries: KeyEntry[];
  /** The earliest and latest plausible years, when any. */
  first: number | null;
  last: number | null;
};

export const projectHref = (slug: string) =>
  `/projects/${encodeURIComponent(slug)}`;

/** The projects as the mobile hangs them, with the key that names each sheet. */
export function collection(projects: readonly Project[]): Collection {
  const ordered = orderProjectsForCatalog(projects);
  const sources = ordered.map((p) => ({
    slug: p.slug,
    name: p.name,
    status: p.status,
    year: p.year,
  }));
  const elements = mobileElements(sources);
  const years = elements
    .map((el) => el.year)
    .filter((y): y is number => y !== null);
  return {
    projects: ordered,
    sources,
    elements,
    entries: elements.map((element, i) => ({
      element,
      tagline: ordered[i]?.tagline ?? "",
      href: projectHref(element.slug),
    })),
    first: years.length ? Math.min(...years) : null,
    last: years.length ? Math.max(...years) : null,
  };
}

/**
 * The element home turns to face you: the newest of those still moving
 * (active or maintained), or the newest of all when none is; on a tie in
 * year, the later in the catalogue. -1 for an empty collection.
 */
export function newestMoving(c: Pick<Collection, "elements">): number {
  const moving = c.elements.filter(
    (el) => el.status === "active" || el.status === "maintained"
  );
  const pool = moving.length > 0 ? moving : c.elements;
  let best = -1;
  let bestYear = Number.NEGATIVE_INFINITY;
  for (const el of pool) {
    const year = el.year ?? Number.NEGATIVE_INFINITY;
    if (best < 0 || year >= bestYear) {
      best = el.index;
      bestYear = year;
    }
  }
  return best;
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

/** Small counts in words, as a wall label writes them; figures past twelve. */
export const spell = (n: number) => WORDS[n] ?? String(n);

/** "1 element", "9 elements". */
export const plural = (n: number, one: string, many = `${one}s`) =>
  `${spell(n)} ${n === 1 ? one : many}`;

/** Two-digit catalogue numbers: 1 → "01". */
export const pad2 = (n: number) => String(n).padStart(2, "0");

/** The first letter set as a capital, for a count that opens a sentence. */
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
