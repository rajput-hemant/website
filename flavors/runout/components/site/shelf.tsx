"use client";

import Link from "next/link";
import { pages } from "@/flavors/runout/content";
import { toneOf } from "@/flavors/runout/lib/art";

import { usePublicPathname } from "@/lib/public-pathname";

export const isActive = (pathname: string, href: string) =>
  href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);

/**
 * The record shelf: every page of the label is a spine, filed in catalogue
 * order along the left edge (a row under the masthead on narrow screens).
 * The page you are on is pulled half out of the shelf. Spines are printed
 * board in the sleeves' own tones, so they look the same in either theme.
 */
export function Shelf() {
  const pathname = usePublicPathname();
  return (
    <nav aria-label="Primary" data-print="hide" className="shelf">
      <ul className="shelf-row">
        {pages.map((page, i) => {
          const tone = toneOf(i + 1);
          const number = page.key === "h" ? "00" : page.key.padStart(2, "0");
          return (
            <li
              key={page.href}
              className="shelf-slot"
              // Each spine is a slightly different thickness, as real ones are.
              style={{ flexGrow: 4 + (page.job.length % 3) }}
            >
              <Link
                href={page.href}
                aria-current={
                  isActive(pathname, page.href) ? "page" : undefined
                }
                data-voice="sleeve"
                className="spine"
                style={{ backgroundColor: tone.ground, color: tone.ink }}
              >
                <span aria-hidden className="spine-no">
                  {number}
                </span>
                <span className="spine-label">{page.label}</span>
                <span aria-hidden className="spine-job">
                  {page.job}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
