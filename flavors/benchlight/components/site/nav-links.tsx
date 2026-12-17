"use client";

import Link from "next/link";
import { nav } from "@/flavors/benchlight/content";
import { cn } from "@/flavors/benchlight/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

export const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/** The four primary pages; the current one carries a small ring in the accent. */
export function NavLinks({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  return (
    <ul className={cn("flex items-center gap-7", className)}>
      {nav.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={isActive(pathname, item.href) ? "page" : undefined}
            className="group flex min-h-11 items-center gap-2 text-sm font-medium whitespace-nowrap text-soft transition-colors duration-(--duration-ui) aria-[current=page]:text-ink fine:hover:text-ink"
          >
            <span
              aria-hidden
              className="size-2 rounded-full border border-transparent transition-colors duration-(--duration-ui) group-aria-[current=page]:border-accent"
            />
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
