"use client";

import Link from "next/link";
import { nav } from "@/flavors/herbarium/content";
import { cn } from "@/flavors/herbarium/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

export const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/**
 * The four drawers of the cabinet, numbered like folders. The current one
 * carries a violet rule beneath it, the stamp's ink.
 */
export function NavLinks({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  return (
    <ul className={cn("flex items-center gap-7", className)}>
      {nav.map((item, i) => (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={isActive(pathname, item.href) ? "page" : undefined}
            className="group flex min-h-11 items-baseline gap-1.5 whitespace-nowrap text-soft transition-colors duration-(--duration-ui) aria-[current=page]:text-ink fine:hover:text-ink"
          >
            <span aria-hidden className="label text-faint">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="text-[1.0625rem] underline decoration-transparent decoration-1 underline-offset-[0.45em] transition-[text-decoration-color] duration-(--duration-ui) group-aria-[current=page]:decoration-accent">
              {item.label}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
