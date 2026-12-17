import { sheets } from "@/flavors/drawing-set/content";

/** A page's number in the set, e.g. "01" for /projects. */
export function sheetOf(href: string): string {
  return sheets.find((entry) => entry.href === href)?.sheet ?? "";
}

/** The last sheet number, for "00 / 07". */
export { sheetTotal as lastSheet } from "@/flavors/drawing-set/content";

/**
 * A project's drawing number: its position in the register, which lists
 * projects in `getProjects()` order. Every page that prints "DWG 00n" reads it
 * from here, so the register and the sheet agree. 0 when the slug is unknown.
 */
export function drawingNumber(
  projects: readonly { slug: string }[],
  slug: string
): number {
  return projects.findIndex((project) => project.slug === slug) + 1;
}

/** "DWG 007" for 7. */
export const dwgLabel = (n: number) => `DWG ${String(n).padStart(3, "0")}`;
