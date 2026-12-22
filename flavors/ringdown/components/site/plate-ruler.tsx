"use client";

import * as React from "react";
import Link from "next/link";
import { pages } from "@/flavors/ringdown/content";
import { roman } from "@/flavors/ringdown/lib/harmonograph/figure";
import { cn, cssVars } from "@/flavors/ringdown/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

/** The page a path belongs to: its own entry, or the deepest one above it. */
export function rulerIndex(pathname: string): number {
  let best = -1;
  let length = -1;
  pages.forEach((page, i) => {
    const hit =
      page.href === "/"
        ? pathname === "/"
        : pathname === page.href || pathname.startsWith(`${page.href}/`);
    if (hit && page.href.length > length) {
      best = i;
      length = page.href.length;
    }
  });
  return best;
}

/**
 * The catalogue's plate ruler, across the top of every page: an engraved
 * scale with a division for each part, numbered in Roman as the plates
 * are, and a violet index that slides to the part you are in. It is the
 * site's navigation landmark and holds every page. On a phone the scale
 * runs wider than the screen and scrolls sideways, the current part kept
 * in view.
 */
export function PlateRuler({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  const current = rulerIndex(pathname);
  const list = React.useRef<HTMLOListElement>(null);
  React.useEffect(() => {
    const el = list.current?.querySelector<HTMLElement>("[aria-current]");
    const scroller = list.current?.parentElement;
    if (!el || !scroller || scroller.scrollWidth <= scroller.clientWidth)
      return;
    const left = el.offsetLeft - scroller.clientWidth / 2 + el.offsetWidth / 2;
    scroller.scrollTo({ left: Math.max(0, left) });
  }, [current]);
  return (
    <nav aria-label="Pages" className={cn("rd-ruler", className)}>
      <div className="rd-ruler-scroll">
        <ol
          ref={list}
          className="rd-ruler-scale"
          style={cssVars({
            "--i": String(Math.max(0, current)),
            "--count": String(pages.length),
          })}
          data-placed={current >= 0 ? "" : undefined}
        >
          {pages.map((page, i) => (
            <li key={page.href} className="rd-ruler-division">
              <Link
                href={page.href}
                aria-current={i === current ? "page" : undefined}
                className="rd-ruler-link"
              >
                <span aria-hidden className="rd-ruler-numeral">
                  {roman(i + 1)}
                </span>
                <span className="rd-ruler-label">{page.label}</span>
                <span aria-hidden className="rd-ruler-part">
                  {page.part}
                </span>
              </Link>
            </li>
          ))}
          <li aria-hidden className="rd-ruler-index" />
        </ol>
      </div>
    </nav>
  );
}
