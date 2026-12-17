import { orderProjectsForCatalog } from "@/lib/data/project-order";
import type { Project } from "@/lib/data/types";

import {
  chamberEvents,
  type ChamberEvent,
  type EventSource,
} from "./chamber/events";

export type KeyEntry = {
  event: ChamberEvent;
  tagline: string;
  href: string;
};

export type Collection = {
  /** Projects in catalogue order: the plate numbers its events so. */
  projects: Project[];
  sources: EventSource[];
  events: ChamberEvent[];
  entries: KeyEntry[];
  /** The earliest and latest plausible years, when any. */
  first: number | null;
  last: number | null;
};

export const projectHref = (slug: string) =>
  `/projects/${encodeURIComponent(slug)}`;

export const sourceOf = (p: Project): EventSource => ({
  slug: p.slug,
  name: p.name,
  status: p.status,
  year: p.year,
  stack: p.stack.length,
  featured: p.featured,
});

/** The projects as events on the plate, with the key that names each one. */
export function collection(projects: readonly Project[]): Collection {
  const ordered = orderProjectsForCatalog(projects);
  const sources = ordered.map(sourceOf);
  const events = chamberEvents(sources);
  const years = events
    .map((e) => e.year)
    .filter((y): y is number => y !== null);
  return {
    projects: ordered,
    sources,
    events,
    entries: events.map((event, i) => ({
      event,
      tagline: ordered[i]?.tagline ?? "",
      href: projectHref(event.slug),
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

/** "one event", "nine events". */
export const plural = (n: number, one: string, many = `${one}s`) =>
  `${spell(n)} ${n === 1 ? one : many}`;

/** The first letter set as a capital, for a count that opens a sentence. */
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Two-digit catalogue numbers: 1 → "01". */
export const pad2 = (n: number) => String(n).padStart(2, "0");
