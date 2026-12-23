import Link from "next/link";
import { cn } from "@/flavors/runout/lib/utils";

import { askPageHref } from "@/lib/ask/format";

/** Past this many boxes, the tabs show only the ends and the neighbours. */
const ALL_TABS = 9;

/** Which box numbers get a tab: all of them, or the ends and the current one's neighbours. */
export function boxTabs(page: number, pageCount: number): number[] {
  const all = Array.from({ length: pageCount }, (_, i) => i + 1);
  if (pageCount <= ALL_TABS) return all;
  return all.filter(
    (n) => n === 1 || n === pageCount || Math.abs(n - page) <= 2
  );
}

/**
 * The letter boxes, as the tabs of a filing box: one tab a page, the open
 * one standing up. Nothing for a single page.
 */
export function Pagination({
  page,
  pageCount,
  className,
}: {
  page: number;
  pageCount: number;
  className?: string;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pagination" className={cn("box-tabs", className)}>
      <ol>
        {boxTabs(page, pageCount).map((n) => (
          <li key={n}>
            <Link
              href={askPageHref(n)}
              aria-current={n === page ? "page" : undefined}
              rel={
                n === page - 1 ? "prev" : n === page + 1 ? "next" : undefined
              }
              className="box-tab"
            >
              <span className="sr-only">Box </span>
              {n}
            </Link>
          </li>
        ))}
      </ol>
      <p className="mono">
        Box {page} of {pageCount}, newest first
      </p>
    </nav>
  );
}
