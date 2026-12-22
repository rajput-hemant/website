import Link from "next/link";
import { cn } from "@/flavors/device/lib/utils";

import { askPageHref } from "@/lib/ask/format";

const tabClass =
  "hw-key inline-flex min-h-11 items-center gap-2 px-4 font-mono text-label-lg uppercase tracking-[0.06em] leading-none fine:hover:bg-ground";

/** Newer and older pages of the support log. Nothing for a single page. */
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
          <Link href={askPageHref(page - 1)} rel="prev" className={tabClass}>
            ← Newer
          </Link>
        ) : null}
      </div>
      <p className="label">
        Page {page} of {pageCount}
      </p>
      <div>
        {page < pageCount ? (
          <Link href={askPageHref(page + 1)} rel="next" className={tabClass}>
            Older →
          </Link>
        ) : null}
      </div>
    </nav>
  );
}

/**
 * Every page of the log as a key on a keypad, the current one held down.
 * Long logs show the first, the last and the pages around this one.
 */
export function PageKeys({
  page,
  pageCount,
  className,
}: {
  page: number;
  pageCount: number;
  className?: string;
}) {
  if (pageCount <= 1) return null;
  const shown = Array.from({ length: pageCount }, (_, i) => i + 1).filter(
    (n) =>
      pageCount <= 9 || n === 1 || n === pageCount || Math.abs(n - page) <= 2
  );
  return (
    <nav aria-label="Pages of the log" className={className}>
      <ol className="grid grid-cols-[repeat(auto-fill,minmax(3rem,1fr))] gap-1.5">
        {shown.map((n) => (
          <li key={n}>
            <Link
              href={askPageHref(n)}
              aria-current={n === page ? "page" : undefined}
              data-pressed={n === page ? "" : undefined}
              className="hw-key grid h-12 place-items-center figure text-label-lg aria-[current=page]:bg-sunk aria-[current=page]:text-signal-ink"
            >
              <span className="sr-only">Page </span>
              {String(n).padStart(2, "0")}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
