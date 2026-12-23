import Link from "next/link";
import { roman } from "@/flavors/almanac/lib/almanac";
import { cn } from "@/flavors/almanac/lib/utils";

import { askPageHref } from "@/lib/ask/format";

const stepClass =
  "inline-flex min-h-11 items-center gap-2 px-3 caps text-ink! transition-colors duration-(--duration-ui) fine:hover:text-accent!";

/**
 * The register's folios: every folio by its Roman number, the current one
 * in the rubric, with newer and older at the ends. Nothing for one folio.
 */
export function Pagination({
  page,
  pageCount,
  label = "Folios of the register",
  className,
}: {
  page: number;
  pageCount: number;
  /** The landmark's name; give a second copy on a page its own. */
  label?: string;
  className?: string;
}) {
  if (pageCount <= 1) return null;
  const folios = Array.from({ length: pageCount }, (_, i) => i + 1);
  return (
    <nav
      aria-label={label}
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-y border-ink py-1",
        className
      )}
    >
      {page > 1 ? (
        <Link href={askPageHref(page - 1)} rel="prev" className={stepClass}>
          ← Newer
        </Link>
      ) : (
        <span aria-hidden className={cn(stepClass, "text-faint!")}>
          ← Newer
        </span>
      )}
      <ol className="flex flex-wrap items-center">
        {folios.map((n) => (
          <li key={n}>
            <Link
              href={askPageHref(n)}
              aria-current={n === page ? "page" : undefined}
              aria-label={`Folio ${n}`}
              className="inline-flex min-h-11 min-w-11 items-center justify-center italic-serif text-lead text-soft transition-colors duration-(--duration-ui) aria-[current=page]:text-accent aria-[current=page]:underline aria-[current=page]:decoration-1 aria-[current=page]:underline-offset-[0.3em] fine:hover:text-ink"
            >
              {roman(n)}
            </Link>
          </li>
        ))}
      </ol>
      {page < pageCount ? (
        <Link href={askPageHref(page + 1)} rel="next" className={stepClass}>
          Older →
        </Link>
      ) : (
        <span aria-hidden className={cn(stepClass, "text-faint!")}>
          Older →
        </span>
      )}
    </nav>
  );
}
