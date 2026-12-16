"use client";

import Link from "next/link";
import { nav } from "@/flavors/broadside/content";
import { cn } from "@/flavors/broadside/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

export const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/**
 * The four sheets by number. The current page is a lime pill; the others
 * underline on hover. The number is small print beside the label.
 */
export function NavLinks({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  return (
    <ul className={cn("flex items-center gap-1", className)}>
      {nav.map((item) => {
        const current = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={current ? "page" : undefined}
              data-cursor={item.label}
              className={cn(
                "group flex min-h-11 items-center gap-1.5 rounded-full px-2 whitespace-nowrap transition-colors duration-(--duration-ui) sm:px-3",
                current
                  ? "bg-signal text-on-signal"
                  : "text-soft fine:hover:text-ink"
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "figure text-[0.6875rem] tabular-nums",
                  current ? "text-on-signal" : "text-faint"
                )}
              >
                {item.n}
              </span>
              <span
                className={cn(
                  "text-[0.9375rem] font-medium underline decoration-transparent decoration-2 underline-offset-[0.35em] transition-[text-decoration-color] duration-(--duration-ui)",
                  !current && "fine:group-hover:decoration-signal-ink"
                )}
              >
                {item.label}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
