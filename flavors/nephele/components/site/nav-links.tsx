"use client";

import Link from "next/link";
import { nav, pages } from "@/flavors/nephele/content";
import { cn, cssVars } from "@/flavors/nephele/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

export const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/** The four primary pages; the current one carries a small ring in the accent. */
export function NavLinks({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  return (
    <ul className={cn("flex items-center gap-7", className)}>
      {nav.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={isActive(pathname, item.href) ? "page" : undefined}
            className="group flex min-h-11 items-center gap-2 text-sm font-medium whitespace-nowrap text-soft transition-colors duration-(--duration-ui) aria-[current=page]:text-ink fine:hover:text-ink"
          >
            <span
              aria-hidden
              className="size-2 rounded-full border border-transparent transition-colors duration-(--duration-ui) group-aria-[current=page]:border-accent"
            />
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The ladder's top, km: a little over the highest page. */
const LADDER_TOP = 12.5;

/** The étages ruled across the ladder, km. */
const RULES = [
  { km: 2, label: "2 km" },
  { km: 7, label: "7 km" },
];

const isCurrent = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : isActive(pathname, href);

/**
 * The altitude ladder: every page of the register as a rung at its own
 * height on a rail up the right edge, the home page at the station on
 * the ground and the curriculum vitae at the top of the weather. The
 * current page's rung is drawn in the accent with a small cloud on it.
 * From lg; below it the header's row of the four primary pages serves.
 */
export function Ladder({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  const ordered = [...pages].sort((a, b) => a.km - b.km);
  return (
    <nav aria-label="Pages" className={cn("nf-ladder", className)}>
      <span aria-hidden className="nf-ladder-rail" />
      {RULES.map((rule) => (
        <span
          key={rule.km}
          aria-hidden
          className="nf-ladder-rule figures"
          style={cssVars({ "--at": String(rule.km / LADDER_TOP) })}
        >
          {rule.label}
        </span>
      ))}
      <ol className="contents">
        {ordered.map((page) => (
          <li
            key={page.href}
            className="nf-rung"
            style={cssVars({ "--at": String(page.km / LADDER_TOP) })}
          >
            <Link
              href={page.href}
              aria-current={isCurrent(pathname, page.href) ? "page" : undefined}
              className="nf-rung-link"
            >
              <span className="nf-rung-label">{page.label}</span>
              <span aria-hidden className="nf-rung-bar" />
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
