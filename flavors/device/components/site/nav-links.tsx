"use client";

import Link from "next/link";
import { nav } from "@/flavors/device/content";
import { cn } from "@/flavors/device/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

export const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/**
 * The four pages as numbered sections of the datasheet. The current one
 * carries a lit LED, like the selected mode on a front panel.
 */
export function NavLinks({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  return (
    <ul className={cn("flex items-center", className)}>
      {nav.map((item) => {
        const current = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={current ? "page" : undefined}
              className="group flex min-h-11 items-center gap-2 whitespace-nowrap text-soft transition-colors duration-(--duration-ui) aria-[current=page]:text-ink fine:hover:text-ink"
            >
              {/* On a phone only the lit LED stays, so the four fit one row. */}
              <span
                aria-hidden
                className={cn("led", !current && "max-sm:hidden")}
                data-on={current ? "" : undefined}
              />
              <span aria-hidden className="figure text-label text-faint">
                {item.section}
              </span>
              <span className="text-sm font-medium">{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
