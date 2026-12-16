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
