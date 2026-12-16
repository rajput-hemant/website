import { z } from "zod";

import type { Project } from "@/lib/data/types";

/**
 * One printed plate of the broadside: what the sheet shows for a project, or
 * for the cover. A pure model, shared by the SVG poster and the 3D sheet so
 * both print the same thing. No three.js here.
 */
export type Plate = {
  /** The project's slug, or `cover`. */
  slug: string;
  /** The sheet number, two digits. */
  n: string;
  title: string;
  /** The line under the title: its year, status or place. */
  kicker: string;
  /** Up to four stack names, printed along the foot. */
  stack: string[];
  year: string;
};

export const COVER = "cover";

const plateSchema = z.object({
  slug: z.string().max(120),
  n: z.string().max(3),
  title: z.string().max(160),
  kicker: z.string().max(160),
  stack: z.array(z.string().max(60)).max(4),
  year: z.string().max(12),
});

export const pad2 = (n: number) => String(n).padStart(2, "0");

const statusWord: Record<Project["status"], string> = {
  active: "In service",
  maintained: "Maintained",
  archived: "Retired",
  wip: "In progress",
};

export function plateOf(project: Project, index: number): Plate {
  return {
    slug: project.slug,
    n: pad2(index + 1),
    title: project.name,
    kicker: statusWord[project.status],
    stack: project.stack.slice(0, 4),
    year: project.year === null ? "" : String(project.year),
  };
}

/** The sheet shown before anything is chosen: the name and the place. */
export function coverPlate(name: string, location: string): Plate {
  return {
    slug: COVER,
    n: "00",
    title: name,
    kicker: location,
    stack: [],
    year: String(new Date().getFullYear()),
  };
}

/** The cover first, then one plate per project in the order given. */
export function platesOf(
  cover: Plate,
  projects: readonly Project[]
): readonly Plate[] {
  return [cover, ...projects.map(plateOf)];
}

/** Carried on the slot as `data-scene-plates`. */
export const encodePlates = (plates: readonly Plate[]) =>
  JSON.stringify(plates);

/** Reads plates back; anything malformed gives none, and the poster shows the cover only. */
export function parsePlates(value: string | null | undefined): Plate[] {
  if (!value) return [];
  try {
    const parsed = z.array(plateSchema).safeParse(JSON.parse(value));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

/** A row's `data-scene-item`, so pointing at the row prints its plate. */
export const plateItem = (slug: string) => `plate:${slug}`;

/** The plate to show: a hovered or focused row's, else the page's own. */
export function litPlate(
  plates: readonly Plate[],
  board: string | null,
  hovered: string | null
): Plate | null {
  const wanted = /^plate:(.{1,120})$/.exec(hovered ?? "")?.[1] ?? board;
  return (
    plates.find((plate) => plate.slug === wanted) ??
    plates.find((plate) => plate.slug === COVER) ??
    plates[0] ??
    null
  );
}

/** Splits a title into lines of at most `max` characters, breaking at spaces. */
export function titleLines(title: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of title.split(/\s+/).filter(Boolean)) {
    if (line && `${line} ${word}`.length > max) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}
