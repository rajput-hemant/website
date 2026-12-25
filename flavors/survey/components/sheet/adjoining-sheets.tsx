import Link from "next/link";
import { places } from "@/flavors/survey/content";
import { cn } from "@/flavors/survey/lib/utils";

import { SearchCell } from "./search-cell";
import { SheetStrip } from "./sheet-strip";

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

/** A cell: a 44px named tab in the phone strip, a ruled box in the diagram. */
const cell =
  "shrink-0 border border-rule-strong lg:shrink lg:border-t-0 lg:border-l-0";

/**
 * The adjoining-sheets diagram from a map's margin: every page as a cell of
 * a 3 by 3 grid, the current one shaded. It is a real nav landmark, so it
 * also lists every page for keyboard and screen readers. Below `lg` it folds
 * to one strip of named tabs in the same order, the current one filled, that
 * scrolls sideways, so a phone's first screen goes to the page and not its
 * margin.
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
    <nav
      data-print="hide"
      aria-label="Adjoining sheets"
      className={cn("w-full min-w-0", className)}
    >
      <p aria-hidden className="caps mb-1.5 text-ink-faint max-sm:hidden">
        Adjoining sheets
      </p>
      <SheetStrip className="flex gap-1 overflow-x-auto max-lg:mask-x-from-[calc(100%-1.5rem)] max-lg:mask-x-to-100% lg:grid lg:grid-cols-3 lg:gap-0 lg:overflow-visible lg:border-t lg:border-l lg:border-rule-strong">
        {LAYOUT.map((key) => {
          if (key === "search") {
            return (
              <li key={key} className={cell}>
                <SearchCell />
              </li>
            );
          }
          const place = places.find((p) => p.href === key);
          if (!place) return null;
          const here = current === place.href;
          return (
            <li key={key} className={cell}>
              <Link
                href={place.href}
                aria-current={here ? "page" : undefined}
                className={cn(
                  "flex h-full min-h-11 flex-col justify-center leading-tight transition-colors duration-150 max-lg:px-3 lg:px-2 lg:py-1.5",
                  here
                    ? "bg-ink text-sheet"
                    : "text-ink fine:hover:bg-highlight fine:hover:text-water"
                )}
              >
                <span className="text-[0.75rem] font-medium whitespace-nowrap lg:whitespace-normal">
                  {place.label}
                </span>
                <span
                  className={cn(
                    "font-serif text-[0.6875rem] italic max-lg:hidden",
                    here ? "text-sheet/80" : "text-ink-soft"
                  )}
                >
                  {place.sheet}
                </span>
              </Link>
            </li>
          );
        })}
      </SheetStrip>
    </nav>
  );
}
