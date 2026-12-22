"use client";

import Link from "next/link";
import { pages } from "@/flavors/benchlight/content";
import { cn } from "@/flavors/benchlight/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

export const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/** Every page but home (the name in the banner is home), in the board's order. */
const circuits = pages.filter((page) => page.href !== "/");

/**
 * The switchboard: one labelled toggle per page, screwed to a strip of
 * panel. The current page's switch is thrown and its pilot lamp is lit;
 * the rest are off. Each switch is a plain link (`aria-current` on the
 * page's own), so the board is the landmark nav as well as the metaphor.
 */
export function NavLinks({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  return (
    <ul className={cn("bn-board", className)}>
      {circuits.map((item, i) => (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={isActive(pathname, item.href) ? "page" : undefined}
            className="bn-circuit"
          >
            <span aria-hidden className="bn-circuit-no">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span aria-hidden className="bn-toggle">
              <span className="bn-toggle-bat" />
            </span>
            <span className="bn-circuit-label">{item.label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
