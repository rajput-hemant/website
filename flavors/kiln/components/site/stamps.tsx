"use client";

import Link from "next/link";
import { pages } from "@/flavors/kiln/content";
import { cn } from "@/flavors/kiln/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

import { isActive } from "./nav-links";

type Seal = {
  shape: "round" | "square" | "oval" | "cone" | "tile" | "drop";
  glyph: string;
};

/**
 * Each page's chop, as a potter presses a maker's mark into the foot: a
 * seal shape and a small mark cut into it, drawn in a 40 unit square.
 */
const seals: Record<string, Seal> = {
  // The book: a K in a round chop.
  "/": { shape: "round", glyph: "M15 10v20M15 20l11-10M18 17l9 13" },
  // The pieces: a jar.
  "/projects": {
    shape: "square",
    glyph: "M16 10h8M17 10c0 3-5 5-5 12 0 5 3 8 8 8s8-3 8-8c0-7-5-9-5-12",
  },
  // The kiln log: a firing cone, bent at the tip.
  "/work": { shape: "cone", glyph: "M14 30l5-19c2 0 5 2 6 5M12 30h16" },
  // Test tiles: a tile with its ledge.
  "/lab": { shape: "tile", glyph: "M15 9h10v17h3v4H12v-4h3zM15 19h10" },
  // The studio: a hand.
  "/about": {
    shape: "oval",
    glyph:
      "M14 22v-9M18 21v-11M22 21v-10M26 23v-8M14 22c0 6 3 9 7 9s6-3 7-7l2-6",
  },
  // On the wheel: a spiral.
  "/now": {
    shape: "round",
    glyph:
      "M20 20m-2 0a2 2 0 1 1 4 0a4 4 0 1 1-8 0a6 6 0 1 1 12 0a8 8 0 1 1-16 0",
  },
  // Enquiries: a jug's spout and handle.
  "/ask": {
    shape: "drop",
    glyph:
      "M13 13h12l3-3M14 13c0 6-2 8-2 12 0 3 3 5 7 5s7-2 7-5c0-4-2-6-2-12M26 16c4 0 4 7 0 7",
  },
  // The curriculum: ruled lines.
  "/resume": { shape: "square", glyph: "M12 13h16M12 18h16M12 23h16M12 28h10" },
};

/**
 * The maker's stamps along the foot of every page: one chop per page,
 * pressed into the clay; the page you are on is glazed celadon. A plain
 * nav landmark of links underneath, so it is also every page's way out.
 */
export function Stamps({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  return (
    <nav aria-label="Maker's stamps" className={className}>
      <ul className="flex flex-wrap justify-center gap-x-2 gap-y-4 sm:justify-start sm:gap-x-5">
        {pages.map((page) => {
          const seal = seals[page.href] ?? { shape: "round", glyph: "" };
          const here =
            page.href === "/"
              ? pathname === "/"
              : isActive(pathname, page.href);
          return (
            <li key={page.href}>
              <Link
                href={page.href}
                aria-current={here ? "page" : undefined}
                className="group grid w-[4.25rem] justify-items-center gap-1.5 py-1 text-center"
              >
                <span
                  aria-hidden
                  className={cn("stamp", `stamp-${seal.shape}`)}
                >
                  <svg
                    viewBox="0 0 40 40"
                    className="size-full"
                    focusable="false"
                  >
                    <path
                      d={seal.glyph}
                      fill="none"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span className="text-[0.8125rem] leading-tight font-medium text-soft group-aria-[current=page]:text-ink fine:group-hover:text-ink">
                  {page.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
