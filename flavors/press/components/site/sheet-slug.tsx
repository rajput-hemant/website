"use client";

import { offSetLabel, SHEET_COUNT, sheetFor } from "@/flavors/press/content";

import { usePublicPathname } from "@/lib/public-pathname";

/** "Sheet 2 of 8 / Projects": where this page sits in the set. */
export function SheetSlug() {
  const pathname = usePublicPathname();
  const sheet = sheetFor(pathname);
  return sheet ? (
    <span>
      Sheet {sheet.n} of {SHEET_COUNT} &nbsp;/&nbsp; {sheet.label}
    </span>
  ) : (
    <span>{offSetLabel(pathname)} &nbsp;/&nbsp; not in the set</span>
  );
}
