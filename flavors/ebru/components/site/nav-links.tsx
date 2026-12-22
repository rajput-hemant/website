"use client";

import Link from "next/link";
import { rack } from "@/flavors/ebru/content";
import { cn, cssVars } from "@/flavors/ebru/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

export const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/**
 * The rack of ink pots along the top of the bench: one pot a page, each
 * holding its own colour, the page's word stamped on the shelf under it.
 * The page you are on has its brush standing in the pot; pointing at
 * another lifts a brush over it, ready to dip. Every pot is a plain link.
 */
export function NavLinks({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  return (
    <ul className={cn("eb-rack", className)}>
      {rack.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={isActive(pathname, item.href) ? "page" : undefined}
            className="eb-pot-link"
            style={cssVars({ "--pot-ink": item.pot.ink })}
          >
            <span aria-hidden className="eb-pot">
              <span className="eb-brush" />
              <span className="eb-pot-body" />
              <span className="eb-pot-ink" />
            </span>
            <span className="eb-pot-word">{item.pot.word}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
