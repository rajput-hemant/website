import Link from "next/link";
import { cn } from "@/flavors/enfilade/lib/utils";

import { askPageHref } from "@/lib/ask/format";

const cornerClass =
  "page-corner group relative inline-flex min-h-14 items-center gap-2 px-4 text-sm leading-none font-medium transition-colors fine:hover:text-patina";

/** Turning the book: back to newer pages, over to older ones, by the page corners. Nothing for a single page. */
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
    <nav
      aria-label="Pagination"
      className={cn("flex items-center justify-between gap-4", className)}
    >
      <div>
        {page > 1 ? (
          <Link
            href={askPageHref(page - 1)}
            rel="prev"
            data-corner="back"
            className={cornerClass}
          >
            <span aria-hidden>←</span> Turn back, newer
          </Link>
        ) : null}
      </div>
      <p className="smallcaps">
        Opening {page} of {pageCount}
      </p>
      <div>
        {page < pageCount ? (
          <Link
            href={askPageHref(page + 1)}
            rel="next"
            data-corner="over"
            className={cornerClass}
          >
            Turn over, older <span aria-hidden>→</span>
          </Link>
        ) : null}
      </div>
    </nav>
  );
}
