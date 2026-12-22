import type { SearchIndex } from "./types";

/**
 * An edition's own ⌘K words for its pages, by path (`/work`). Only the
 * subtitle can be changed; a page left out keeps the shared description
 * from `content/site.ts`.
 */
export type PageOverrides = Readonly<
  Partial<Record<string, { readonly description?: string }>>
>;

/** A page's ⌘K subtitle: the edition's override, else the shared description. */
export function pageSubtitle(
  path: string,
  description: string,
  overrides?: PageOverrides
): string {
  return overrides?.[path]?.description ?? description;
}

/**
 * The shared `/search.json` index with an edition's page subtitles applied.
 * Returns the same index when nothing changes, so an edition without
 * overrides keeps it as it was loaded.
 */
export function withPageOverrides(
  index: SearchIndex,
  overrides?: PageOverrides
): SearchIndex {
  if (!overrides) return index;
  let changed = false;
  const entries = index.entries.map((entry) => {
    if (entry.group !== "Pages") return entry;
    const subtitle = overrides[entry.href]?.description;
    if (subtitle === undefined || subtitle === entry.subtitle) return entry;
    changed = true;
    return { ...entry, subtitle };
  });
  return changed ? { ...index, entries } : index;
}
