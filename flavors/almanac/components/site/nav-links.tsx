"use client";

import * as React from "react";
import Link from "next/link";
import { nav } from "@/flavors/almanac/content";
import { roman } from "@/flavors/almanac/lib/almanac";
import { cn } from "@/flavors/almanac/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

export const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/**
 * The date ring's outer scale, unrolled under the running head: every plate
 * at a major tick with its Roman number, minor ticks between. The current
 * plate takes the rubric and the meridian's index mark.
 */
export function NavLinks({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  const ref = React.useRef<HTMLUListElement>(null);

  // Where the scale scrolls sideways (a phone), the current plate is brought
  // into view and the scroller marks which ends hide more plates, for a fade.
  React.useEffect(() => {
    const list = ref.current;
    const scroller = list?.parentElement;
    if (!list || !scroller) return;
    const mark = () => {
      const max = scroller.scrollWidth - scroller.clientWidth;
      scroller.toggleAttribute("data-more-start", scroller.scrollLeft > 2);
      scroller.toggleAttribute(
        "data-more-end",
        max > 2 && scroller.scrollLeft < max - 2
      );
    };
    const current = list.querySelector<HTMLElement>('[aria-current="page"]');
    if (current && scroller.scrollWidth > scroller.clientWidth) {
      const box = current.getBoundingClientRect();
      const at =
        box.left - scroller.getBoundingClientRect().left + scroller.scrollLeft;
      scroller.scrollLeft = Math.max(
        0,
        at - (scroller.clientWidth - box.width) / 2
      );
    }
    mark();
    scroller.addEventListener("scroll", mark, { passive: true });
    window.addEventListener("resize", mark);
    return () => {
      scroller.removeEventListener("scroll", mark);
      window.removeEventListener("resize", mark);
    };
  }, [pathname]);

  return (
    <ul ref={ref} className={cn("ring-scale flex items-stretch", className)}>
      {nav.map((item) => (
        <li key={item.href} className="flex-1">
          <Link
            href={item.href}
            aria-current={isActive(pathname, item.href) ? "page" : undefined}
            className="group relative flex min-h-12 items-end gap-1.5 pr-3 pb-1.5 pl-2.5 whitespace-nowrap text-soft transition-colors duration-(--duration-ui) aria-[current=page]:text-ink fine:hover:text-ink"
          >
            <span
              aria-hidden
              className="ring-tick absolute top-0 left-0 h-3 w-px bg-ink group-aria-[current=page]:h-full group-aria-[current=page]:bg-accent"
            />
            <span
              aria-hidden
              className="ring-index absolute top-0 left-0 hidden size-0 -translate-x-1/2 border-x-[5px] border-t-[8px] border-x-transparent border-t-accent group-aria-[current=page]:block"
            />
            <span
              aria-hidden
              className="italic-serif text-[0.9375rem] text-faint group-aria-[current=page]:text-accent"
            >
              {roman(item.plate)}
            </span>
            <span className="caps text-[1.0625rem] text-inherit">
              {item.label}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
