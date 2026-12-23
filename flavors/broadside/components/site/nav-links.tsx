"use client";

import Link from "next/link";
import { nav, pages } from "@/flavors/broadside/content";
import { cn } from "@/flavors/broadside/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

export const isActive = (pathname: string, href: string) =>
  href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);

/** Which corner of the sheet each of the four numbered sheets is printed in. */
type Corner = "tl" | "tr" | "bl" | "br";
const CORNERS: readonly Corner[] = ["tl", "tr", "bl", "br"];

/**
 * The four numbered sheets. On phones and tablets a row under the masthead;
 * from lg up each link moves out to a corner of the viewport, beside its fold
 * mark, set up the margin like a printer's sheet signature. One list, one
 * landmark, two presentations (styles.css, `.corner-nav`).
 */
export function NavLinks({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  return (
    <ul className={cn("corner-nav", className)}>
      {nav.map((item, i) => {
        const current = isActive(pathname, item.href);
        return (
          <li key={item.href} data-corner={CORNERS[i]}>
            <Link
              href={item.href}
              aria-current={current ? "page" : undefined}
              data-cursor={item.label}
              className="corner-link"
            >
              <span aria-hidden className="corner-n">
                {item.n}
              </span>
              <span className="corner-label">{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The running head in the masthead's middle: the number and name of the
 * sheet being read, as a newspaper prints its folio. Decoration for sighted
 * readers; the page's own h1 names it for everyone else.
 */
export function RunningHead() {
  const pathname = usePublicPathname();
  const page =
    [...pages].reverse().find((entry) => isActive(pathname, entry.href)) ??
    null;
  return (
    <p
      aria-hidden
      className="hidden items-center gap-3 meta text-meta-lg text-ink lg:flex"
    >
      <span className="h-px w-10 bg-line-strong" />
      {page ? (
        <>
          <span className="figure text-[0.9375rem] tracking-normal">
            Nº {page.n}
          </span>
          <span>{page.label}</span>
        </>
      ) : (
        <span>Misprint</span>
      )}
      <span className="h-px w-10 bg-line-strong" />
    </p>
  );
}
