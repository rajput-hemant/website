"use client";

import Link from "next/link";
import { nav } from "@/flavors/almanac/content";
import { roman } from "@/flavors/almanac/lib/almanac";
import { cn } from "@/flavors/almanac/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

export const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/**
 * The four plates in the header, each with its Roman number in the italic.
 * The current one is underlined in the rubric.
 */
export function NavLinks({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  return (
    <ul className={cn("flex items-center", className)}>
      {nav.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={isActive(pathname, item.href) ? "page" : undefined}
            className="group flex min-h-11 items-baseline gap-1.5 whitespace-nowrap text-soft transition-colors duration-(--duration-ui) aria-[current=page]:text-ink fine:hover:text-ink"
          >
            <span
              aria-hidden
              className="italic-serif text-[0.9375rem] text-faint group-aria-[current=page]:text-accent"
            >
              {roman(item.plate)}
            </span>
            <span className="caps text-[1.0625rem] text-inherit underline decoration-transparent decoration-1 underline-offset-[0.45em] transition-[text-decoration-color] duration-(--duration-ui) group-aria-[current=page]:decoration-accent">
              {item.label}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
