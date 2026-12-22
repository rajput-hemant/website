import Link from "next/link";
import { cn, cssVars } from "@/flavors/lens/lib/utils";

import { askPageHref } from "@/lib/ask/format";

/**
 * Pages of the correspondence as a filter wheel: every page a filter round
 * the wheel, the one in the beam at the top, with Newer and Older either
 * side. `size` "large" is the wheel as a page's centrepiece. Nothing for a
 * single page.
 */
export function Pagination({
  page,
  pageCount,
  size = "small",
  className,
}: {
  page: number;
  pageCount: number;
  size?: "small" | "large";
  className?: string;
}) {
  if (pageCount <= 1) return null;
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1);
  return (
    <nav
      aria-label="Pagination"
      className={cn("wheel-nav", className)}
      data-size={size}
    >
      {page > 1 ? (
        <Link href={askPageHref(page - 1)} rel="prev" className="wheel-step">
          <span aria-hidden>←</span> Newer
        </Link>
      ) : (
        <span />
      )}
      <ol
        className="wheel"
        style={cssVars({
          "--count": String(pageCount),
          "--at": String(page - 1),
        })}
      >
        {pages.map((n) => (
          <li
            key={n}
            className="wheel-filter"
            style={cssVars({ "--i": String(n - 1) })}
          >
            <Link
              href={askPageHref(n)}
              aria-current={n === page ? "page" : undefined}
              aria-label={`Page ${n} of ${pageCount}`}
              className="wheel-link figure"
            >
              {n}
            </Link>
          </li>
        ))}
      </ol>
      {page < pageCount ? (
        <Link href={askPageHref(page + 1)} rel="next" className="wheel-step">
          Older <span aria-hidden>→</span>
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
