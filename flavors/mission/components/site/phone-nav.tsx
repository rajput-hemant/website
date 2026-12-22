"use client";

import * as React from "react";
import Link from "next/link";
import { sections } from "@/flavors/mission/content";

import { isActivePath, usePublicPathname } from "@/lib/public-pathname";

/**
 * The thumb index's phone twin: all eight sections, 1.0 to 8.0, in one
 * strip pinned under the header's edge that scrolls sideways, with the
 * current section brought into view. Below lg only; from lg the tabs on
 * the right edge take over.
 */
export function PhoneNav() {
  const pathname = usePublicPathname();
  const listRef = React.useRef<HTMLUListElement>(null);
  React.useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !current) return;
    // Centre the current tab by scrolling the strip only, never the page.
    list.scrollLeft =
      current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
  }, [pathname]);
  return (
    <nav aria-label="Primary" data-print="hide" className="phone-nav lg:hidden">
      <ul ref={listRef} className="phone-nav-list">
        {sections.map((section) => {
          const current =
            section.href === "/"
              ? pathname === "/"
              : isActivePath(pathname, section.href);
          return (
            <li key={section.href}>
              <Link
                href={section.href}
                aria-current={current ? "page" : undefined}
                className="phone-tab"
              >
                <b aria-hidden>{section.n}.0</b>
                {section.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
