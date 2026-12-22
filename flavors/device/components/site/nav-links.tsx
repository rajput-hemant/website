"use client";

import Link from "next/link";
import { nav } from "@/flavors/device/content";
import { cn } from "@/flavors/device/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

export const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/**
 * The unit's own keys, drawn in the chrome: one keycap per section, the
 * same soft square caps as the keys on the unit and its panel, numbered
 * like the presets. The current page's key stays down with its LED lit,
 * as a selected mode does on a front panel.
 */
export function NavLinks({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  return (
    <ul className={cn("grid grid-cols-4 gap-1.5 sm:flex", className)}>
      {nav.map((item) => {
        const current = isActive(pathname, item.href);
        return (
          <li key={item.href} className="min-w-0">
            <Link
              href={item.href}
              aria-current={current ? "page" : undefined}
              data-pressed={current ? "" : undefined}
              data-voice="key"
              className="hw-key group relative grid h-11 min-w-0 grid-cols-[minmax(0,1fr)] items-center gap-x-2 px-2 text-center text-soft aria-[current=page]:bg-sunk aria-[current=page]:text-ink sm:min-w-[7.5rem] sm:grid-cols-[auto_minmax(0,1fr)] sm:px-3 sm:text-left fine:hover:text-ink"
            >
              <span
                aria-hidden
                className="led max-sm:absolute max-sm:top-1.5 max-sm:left-1.5 max-sm:size-1.5"
                data-on={current ? "" : undefined}
              />
              <span className="grid min-w-0 leading-none">
                <span
                  aria-hidden
                  className="figure text-[0.625rem] text-faint max-sm:hidden"
                >
                  F{item.section.replace(/^0/, "")}
                </span>
                <span className="truncate text-[0.75rem] font-medium sm:mt-1 sm:text-[0.8125rem]">
                  {item.label}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
