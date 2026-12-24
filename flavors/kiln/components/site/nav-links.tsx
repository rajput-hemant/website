"use client";

import Link from "next/link";
import { nav } from "@/flavors/kiln/content";
import { pad2 } from "@/flavors/kiln/lib/catalogue";
import { cn } from "@/flavors/kiln/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

export const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/**
 * The four rooms, numbered as a catalogue's sections are. The current one
 * carries a celadon rule beneath it.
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
            className="group grid min-h-11 min-w-11 auto-cols-max grid-flow-col content-center items-baseline gap-1.5 whitespace-nowrap text-soft transition-colors duration-(--duration-ui) aria-[current=page]:text-ink fine:hover:text-ink"
          >
            <span aria-hidden className="folio text-[0.9375rem] text-faint">
              {pad2(i + 1)}
            </span>
            <span className="text-[0.9375rem] font-medium underline decoration-transparent decoration-[1.5px] underline-offset-[0.6em] transition-[text-decoration-color] duration-(--duration-ui) group-aria-[current=page]:decoration-accent">
              {item.label}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
