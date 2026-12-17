import { sheets } from "@/flavors/drawing-set/content";

/** A page's number in the set, e.g. "01" for /projects. */
export function sheetOf(href: string): string {
  return sheets.find((entry) => entry.href === href)?.sheet ?? "";
}

/** The last sheet number, for "00 / 07". */
export { sheetTotal as lastSheet } from "@/flavors/drawing-set/content";
