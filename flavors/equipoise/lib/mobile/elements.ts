import { silhouette, type Family } from "./silhouette";
import { plausibleYear } from "./year";

export { plausibleYear };

/** The five colours a sheet is painted in: three primaries, black and white. */
export type Paint = "red" | "blue" | "yellow" | "black" | "white";

export type KnownStatus = "active" | "maintained" | "wip" | "archived";

/** What a project lends the mobile; loose on purpose, as Sanity data can be. */
export type ElementSource = {
  slug: string;
  name: string;
  status: string;
  year: unknown;
  /**
   * Years the sheet's area stands for, when it is not the years since it
   * was made: the hung register weighs a role by its length.
   */
  span?: number | undefined;
};

export type MobileElement = {
  /** Catalogue position, from 0. */
  index: number;
  slug: string;
  name: string;
  status: KnownStatus | "unknown";
  paint: Paint;
  family: Family;
  /** Whole years the project has hung in the collection (0 when unknown). */
  span: number;
  /** Sheet area in units; a sheet's weight is its area (one gauge of steel). */
  area: number;
  /** The year it was made, when the data has a plausible one. */
  year: number | null;
  /** Outline at this element's area: hole at (0, 0), y up. */
  outline: readonly number[];
  /** Widest reach either side of the wire. */
  reach: number;
  /** Depth below the hole. */
  depth: number;
};

export const PAINT_OF: Record<KnownStatus | "unknown", Paint> = {
  active: "red",
  maintained: "blue",
  wip: "yellow",
  archived: "black",
  unknown: "white",
};

/** A plain name for each paint, as the wall label reads it. */
export const PAINT_NAME: Record<Paint, string> = {
  red: "red",
  blue: "blue",
  yellow: "yellow",
  black: "black",
  white: "white",
};

export const STATUS_NAME: Record<KnownStatus | "unknown", string> = {
  active: "Active",
  maintained: "Maintained",
  wip: "In progress",
  archived: "Archived",
  unknown: "Unrecorded",
};

const KNOWN: readonly KnownStatus[] = [
  "active",
  "maintained",
  "wip",
  "archived",
];

export function knownStatus(status: string): KnownStatus | "unknown" {
  return KNOWN.find((s) => s === status) ?? "unknown";
}

/** Area per year in the collection, and the cap, so one old project can't swamp the rest. */
const AREA_PER_YEAR = 0.45;
const MAX_SPAN = 10;

/**
 * One painted sheet per project, in catalogue order. Area grows with the
 * years since the project was made, counted to the newest year in the set
 * (not today, so the server and the browser agree); colour follows status;
 * the silhouette is cut from the slug.
 */
export function mobileElements(
  projects: readonly ElementSource[],
  /** Count spans to this year instead of the newest in the set (one sheet hung alone). */
  newestYear?: number | null
): MobileElement[] {
  const years = projects.map((p) => plausibleYear(p.year));
  const newest =
    newestYear !== undefined
      ? newestYear
      : years.reduce<number | null>(
          (max, y) => (y !== null && (max === null || y > max) ? y : max),
          null
        );
  return projects.map((project, index) => {
    const year = years[index] ?? null;
    const given = project.span;
    const span =
      given !== undefined && Number.isFinite(given)
        ? Math.min(MAX_SPAN, Math.max(0, given))
        : year !== null && newest !== null
          ? Math.min(MAX_SPAN, Math.max(0, newest - year))
          : 0;
    const area = 1 + span * AREA_PER_YEAR;
    const scale = Math.sqrt(area);
    const cut = silhouette(project.slug);
    const status = knownStatus(project.status);
    return {
      index,
      slug: project.slug,
      name: project.name,
      status,
      paint: PAINT_OF[status],
      family: cut.family,
      span,
      area,
      year,
      outline: cut.outline.map((v) => v * scale),
      reach: cut.reach * scale,
      depth: cut.depth * scale,
    };
  });
}
