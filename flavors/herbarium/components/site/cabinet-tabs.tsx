"use client";

import * as React from "react";
import Link from "next/link";
import { pages } from "@/flavors/herbarium/content";
import { cn, cssVars } from "@/flavors/herbarium/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";
import { PrePaintScript } from "@/components/semantic/prefs/pre-paint-script";

export const isActive = (pathname: string, href: string) =>
  href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);

/** The effect's sum, run on the server's strip before it is first painted. */
const CENTRE_CURRENT =
  "(()=>{const l=document.currentScript.previousElementSibling,c=l&&l.querySelector('[aria-current=page]');if(c&&l.scrollWidth>l.clientWidth)l.scrollLeft=c.offsetLeft-(l.clientWidth-c.offsetWidth)/2})()";

/**
 * The cabinet's index tabs: one per page, cut into the edge of the folder
 * the page is filed in, the way a herbarium cabinet's genus folders carry
 * their names. On a wide screen they run down the right edge, each a little
 * lower than the last; below that they run along the top of the folder and
 * scroll sideways. The open page's tab is the folder's own paper, joined to
 * it; the others sit back in the cabinet's shade.
 */
export function CabinetTabs() {
  const pathname = usePublicPathname();
  const listRef = React.useRef<HTMLUListElement>(null);

  // On a narrow screen the current tab is scrolled into the strip's view.
  React.useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>("[aria-current=page]");
    if (!list || !current || list.scrollWidth <= list.clientWidth) return;
    list.scrollLeft =
      current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav aria-label="Cabinet" data-print="hide" className="cabinet-tabs">
      <ul ref={listRef} className="cabinet-tabs__list">
        {pages.map((page, i) => {
          const current = isActive(pathname, page.href);
          return (
            <li key={page.href} style={cssVars({ "--i": String(i) })}>
              <Link
                href={page.href}
                aria-current={current ? "page" : undefined}
                className={cn("cabinet-tab", current && "is-current")}
              >
                <span aria-hidden className="cabinet-tab__job">
                  {page.job}
                </span>
                <span className="cabinet-tab__label">{page.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <PrePaintScript html={CENTRE_CURRENT} />
    </nav>
  );
}
