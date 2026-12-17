"use client";

import * as React from "react";
import Link from "next/link";
import { pages } from "@/flavors/darkroom/content";
import { STOCK } from "@/flavors/darkroom/lib/roll";
import { cn } from "@/flavors/darkroom/lib/utils";

import { isActivePath, usePublicPathname } from "@/lib/public-pathname";

/** The frame number a page prints on the rebate: `▸00` for home, then `▸01` on. */
export const frameNumber = (key: string) =>
  `▸${key === "h" ? "00" : key.padStart(2, "0")}`;

/**
 * The primary nav: the film rebate along the bottom edge of the window, every
 * page a frame number on it, as edge print runs under a strip of negatives.
 * The page you are on is circled in wax. The perforations advance as the
 * page scrolls (a scroll-driven animation, so no script runs for it). On a
 * phone the rebate scrolls sideways and opens on the current frame.
 */
export function RebateNav({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  const listRef = React.useRef<HTMLUListElement>(null);

  React.useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>("[aria-current=page]");
    if (!list || !current || list.scrollWidth <= list.clientWidth) return;
    list.scrollLeft =
      current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav
      aria-label="Primary"
      data-print="hide"
      style={{ viewTransitionName: "rebate" }}
      className={cn("rebate fixed inset-x-0 bottom-0 z-30", className)}
    >
      <span aria-hidden className="rebate-perfs" />
      <div className="mx-auto flex max-w-[96rem] items-stretch gap-6 px-gutter">
        <span
          aria-hidden
          className="hidden shrink-0 items-center edge text-[0.6875rem] text-edge-ink xl:flex"
        >
          {STOCK}
        </span>
        <ul
          ref={listRef}
          className="flex min-w-0 flex-1 items-stretch justify-between gap-1 overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
        >
          {pages.map((item) => (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={
                  isActivePath(pathname, item.href) ? "page" : undefined
                }
                className="rebate-link group relative flex min-h-12 items-center gap-2 px-2.5 text-[0.9375rem] leading-none font-medium text-edge-ink transition-colors duration-(--duration-ui) aria-[current=page]:text-ink fine:hover:text-ink"
              >
                <span aria-hidden className="edge text-[0.75rem] text-inherit">
                  {frameNumber(item.key)}
                </span>
                {item.label}
                <svg
                  aria-hidden
                  viewBox="0 0 100 40"
                  preserveAspectRatio="none"
                  className="rebate-ring pointer-events-none absolute -inset-x-1 inset-y-1 h-[calc(100%-0.5rem)] w-[calc(100%+0.5rem)] overflow-visible"
                >
                  <path
                    pathLength={1}
                    className="grease"
                    d="M8 30C-2 22 2 7 30 4c28-3 62-2 66 12 4 15-24 21-52 21C24 37 8 32 7 20"
                  />
                </svg>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
