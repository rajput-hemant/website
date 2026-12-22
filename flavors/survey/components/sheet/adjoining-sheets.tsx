import Link from "next/link";
import { places } from "@/flavors/survey/content";
import { cn } from "@/flavors/survey/lib/utils";

import { SearchCell } from "./search-cell";

/**
 * Where each page lies on the 3 by 3 diagram, as the sheet itself lies:
 * employment (Experience) to the north, own work (Projects) to the south,
 * the first year (About) to the west and the coast (Now) to the east, the
 * notebook on the current summit to the north-east, the trials on their
 * lane to the south-west. The sheet itself is in the middle.
 */
/** A page path, or `search` for the cell that opens the index. */
const LAYOUT: readonly string[] = [
  "/resume",
  "/work",
  "/ask",
  "/about",
  "/",
  "/now",
  "/lab",
  "/projects",
  "search",
];

/**
 * The adjoining-sheets diagram from a map's margin: every page as a cell of
 * a 3 by 3 grid, the current one shaded. It is a real nav landmark, so it
 * also lists every page for keyboard and screen readers.
 */
export function AdjoiningSheets({
  current,
  className,
}: {
  /** The public path of this page, or null on a page that is none of them. */
  current: string | null;
  className?: string;
}) {
  return (
    <nav aria-label="Adjoining sheets" className={cn("w-full", className)}>
      <p aria-hidden className="caps mb-1.5 text-ink-faint">
        Adjoining sheets
      </p>
      <ul className="grid grid-cols-3 border-t border-l border-rule-strong">
        {LAYOUT.map((key) => {
          if (key === "search") {
            return (
              <li key={key} className="border-r border-b border-rule-strong">
                <SearchCell />
              </li>
            );
          }
          const place = places.find((p) => p.href === key);
          if (!place) return null;
          const here = current === place.href;
          return (
            <li key={key} className="border-r border-b border-rule-strong">
              <Link
                href={place.href}
                aria-current={here ? "page" : undefined}
                className={cn(
                  "flex h-full min-h-11 flex-col justify-center px-2 py-1.5 leading-tight transition-colors duration-150",
                  here
                    ? "bg-ink text-sheet"
                    : "text-ink fine:hover:bg-highlight fine:hover:text-water"
                )}
              >
                <span className="text-[0.75rem] font-medium">
                  {place.label}
                </span>
                <span
                  className={cn(
                    "font-serif text-[0.6875rem] italic max-sm:hidden",
                    here ? "text-sheet/80" : "text-ink-soft"
                  )}
                >
                  {place.sheet}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
