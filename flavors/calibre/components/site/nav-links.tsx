"use client";

import Link from "next/link";
import { nav } from "@/flavors/calibre/content";
import { askHour } from "@/flavors/calibre/lib/beat";
import { roman } from "@/flavors/calibre/lib/movement";
import { cn } from "@/flavors/calibre/lib/utils";

import { isActivePath, usePublicPathname } from "@/lib/public-pathname";

/** Where each hour mark sits on the case's band, from md up. */
const AT: Record<number, string> = {
  0: "md:fixed md:top-0 md:left-1/2 md:h-14 md:-translate-x-1/2",
  3: "md:fixed md:top-1/2 md:right-0 md:w-7 md:-translate-y-1/2 md:[writing-mode:vertical-rl]",
  6: "md:fixed md:bottom-0 md:left-1/2 md:h-7 md:-translate-x-1/2",
  9: "md:fixed md:top-1/2 md:left-0 md:w-7 md:-translate-y-1/2 md:rotate-180 md:[writing-mode:vertical-rl]",
};

/**
 * The four pages at their hour marks on the case's band: XII Projects at
 * the top, III Experience on the right, VI Lab at the bottom, IX About on
 * the left. The current page's mark carries the lume pip. Pointing at one
 * (or focusing it) asks the dial's rim index to step to that mark; leaving
 * lets it run back to the seconds. On a phone the marks gather in a bar at
 * the bottom of the case, in the same order.
 */
export function NavLinks() {
  const pathname = usePublicPathname();
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 h-14 bg-ground md:static md:h-auto md:bg-transparent"
    >
      <ul className="grid h-full grid-cols-4 border-t border-line-strong md:contents">
        {nav.map((item) => {
          const current = isActivePath(pathname, item.href);
          return (
            <li key={item.href} className={cn("flex", AT[item.hour])}>
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                onPointerEnter={() => askHour(item.hour)}
                onPointerLeave={() => askHour(null)}
                onFocus={() => askHour(item.hour)}
                onBlur={() => askHour(null)}
                className="group flex min-h-11 w-full flex-col items-center justify-center gap-0.5 text-soft transition-[color] duration-(--duration-ui) aria-[current=page]:text-ink md:flex-row md:gap-2 md:bg-ground md:px-3 fine:hover:text-ink"
              >
                <span
                  aria-hidden
                  className="flex items-center gap-1.5 numeral-italic text-[1.0625rem] leading-none"
                >
                  <span className="lume" data-on={current ? "" : undefined} />
                  {roman(item.hour)}
                </span>
                <span className="spec text-spec text-inherit max-sm:tracking-[0.06em] md:text-spec-lg">
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
