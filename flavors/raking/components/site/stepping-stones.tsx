"use client";

import Link from "next/link";
import { pages } from "@/flavors/raking/content";
import { steppingStone } from "@/flavors/raking/lib/garden/stepping";
import { cn, cssVars } from "@/flavors/raking/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

export const isActive = (pathname: string, href: string) =>
  href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);

const STONES = pages.map((page, i) => steppingStone(page.href, i));

/**
 * The nav as a path of stepping stones, one per page: down the left edge
 * from 1024px, each set a little to one side and spaced as a path is; in a
 * row under the header below that. The page you are on is raked round in
 * the accent. A plain list of links underneath, every page in it.
 */
export function SteppingStones({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  return (
    <nav aria-label="Pages" className={cn("rl-path", className)}>
      <ol className="rl-path-list">
        {pages.map((page, i) => {
          const stone = STONES[i];
          if (!stone) return null;
          const current = isActive(pathname, page.href);
          return (
            <li
              key={page.href}
              className="rl-step"
              style={cssVars({
                "--shift": `${stone.shift}rem`,
                "--gap": `${stone.gap}rem`,
                "--turn": `${stone.turn}deg`,
              })}
            >
              <Link
                href={page.href}
                aria-current={current ? "page" : undefined}
                className="rl-step-link"
              >
                <svg
                  viewBox="-4 -8 56 48"
                  aria-hidden
                  focusable="false"
                  className="rl-step-stone"
                >
                  <g className="rl-step-turn">
                    <path d={stone.d} className="rl-step-ring rl-step-ring-2" />
                    <path d={stone.d} className="rl-step-ring rl-step-ring-1" />
                    <path d={stone.d} className="rl-step-body" />
                  </g>
                </svg>
                <span className="rl-step-label">{page.label}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
