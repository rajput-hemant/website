"use client";

import Link from "next/link";
import { nav } from "@/flavors/runout/content";

import { usePublicPathname } from "@/lib/public-pathname";

export const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/**
 * The four pages, numbered like sides of a set. The current one carries a
 * small accent mark under its number.
 */
export function NavLinks() {
  const pathname = usePublicPathname();
  return (
    <ul className="flex items-center justify-between gap-2 sm:justify-start sm:gap-8">
      {nav.map((item, i) => (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={isActive(pathname, item.href) ? "page" : undefined}
            className="group flex min-h-11 items-baseline gap-2 text-sm whitespace-nowrap text-soft transition-colors duration-(--duration-ui) aria-[current=page]:text-ink fine:hover:text-ink"
          >
            <span
              aria-hidden
              className="relative mono group-aria-[current=page]:text-accent after:absolute after:inset-x-0 after:-bottom-1.5 after:h-px after:bg-transparent group-aria-[current=page]:after:bg-accent max-sm:hidden"
            >
              0{i + 1}
            </span>
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
