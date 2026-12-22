"use client";

import Link from "next/link";
import { nav } from "@/flavors/maquette/content";
import { cn, cssVars } from "@/flavors/maquette/lib/utils";

import { isActivePath, usePublicPathname } from "@/lib/public-pathname";

/**
 * The four rooms. The current one is set in ink over a basswood rule, and
 * the lift panel beside them, a section through a four-floor building with
 * a floor per room, stands its car at the current floor (none off the plan).
 */
export function NavLinks({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  const floor = nav.findIndex((item) => isActivePath(pathname, item.href));
  return (
    <div className="flex items-center gap-4 sm:gap-6">
      <span
        aria-hidden
        data-floor={floor}
        style={cssVars({ "--floor": String(Math.max(0, floor)) })}
        className="mq-lift shrink-0 max-sm:hidden"
      >
        <i />
      </span>
      <ul className={cn("flex items-center gap-8", className)}>
        {nav.map((item, i) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={i === floor ? "page" : undefined}
              className="flex min-h-11 min-w-6 items-center justify-center gap-1.5 font-display text-[0.9375rem] leading-none tracking-[0.02em] text-soft underline decoration-transparent decoration-2 underline-offset-[0.6em] transition-[color,text-decoration-color] duration-(--duration-ui) aria-[current=page]:text-ink aria-[current=page]:decoration-wood fine:hover:text-ink"
            >
              <span aria-hidden className="num text-[0.625rem] max-sm:hidden">
                {String(i + 1)}F
              </span>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
