"use client";

import Link from "next/link";
import { nav } from "@/flavors/lens/content";
import { pad2 } from "@/flavors/lens/lib/optics";
import { cn } from "@/flavors/lens/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

export const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/**
 * The four primary plates, each with its number in the micro type. The
 * current one is set in ink over a hairline that splits into the spectrum:
 * the one place the edition lets light part on purpose.
 */
export function NavLinks({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  return (
    <ul className={cn("flex items-center gap-7", className)}>
      {nav.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={isActive(pathname, item.href) ? "page" : undefined}
            className="group relative flex min-h-11 items-center text-[0.9375rem] whitespace-nowrap text-soft transition-colors duration-(--duration-ui) aria-[current=page]:text-ink fine:hover:text-ink"
          >
            <span className="flex items-baseline gap-2">
              <span aria-hidden className="micro text-[0.625rem]">
                {pad2(item.plate ?? 0)}
              </span>
              {item.label}
            </span>
            <span
              aria-hidden
              className="spectrum absolute inset-x-0 bottom-2 h-px origin-left scale-x-0 transition-transform duration-(--duration-slow) ease-(--ease-out) group-aria-[current=page]:scale-x-100"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
