"use client";

import Link from "next/link";
import { sections } from "@/flavors/mission/content";

import { isActivePath, usePublicPathname } from "@/lib/public-pathname";

/**
 * The manual's thumb index: every section, 1.0 to 8.0, as tabs cut into the
 * right edge of the sheet, like a ring-bound standards manual. The current
 * section's tab stands out in signal red. It is the primary navigation from
 * lg up; below that the header's row of sections takes over.
 */
export function ThumbTabs() {
  const pathname = usePublicPathname();
  return (
    <nav
      aria-label="Primary"
      data-print="hide"
      className="thumb-tabs fixed top-1/2 right-0 z-30 hidden -translate-y-1/2 lg:block"
    >
      <ul className="grid">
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
                className="thumb-tab"
              >
                <b className="font-mono text-[0.625rem] font-semibold tracking-[0.02em]">
                  {section.n}.0
                </b>
                <span className="thumb-label">{section.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
