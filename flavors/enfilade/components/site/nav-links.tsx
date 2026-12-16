"use client";

import Link from "next/link";
import { nav } from "@/flavors/enfilade/content";
import { cn } from "@/flavors/enfilade/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

export const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/**
 * The four galleries, each with its numeral, the way a floor plan in the
 * lobby numbers them. The one you are in carries a bronze rule.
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
            className="group relative flex min-h-11 items-baseline gap-2 whitespace-nowrap text-soft transition-colors duration-(--duration-ui) aria-[current=page]:text-ink fine:hover:text-ink"
          >
            <span
              aria-hidden
              className="numeral-italic text-[1.0625rem] text-faint group-aria-[current=page]:text-patina"
            >
              {item.gallery}
            </span>
            <span className="text-[0.9375rem] font-medium">{item.label}</span>
            <span
              aria-hidden
              className="absolute inset-x-0 bottom-1.5 h-px origin-left scale-x-0 bg-patina transition-transform duration-(--duration-ui) ease-(--ease-out) group-aria-[current=page]:scale-x-100"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
