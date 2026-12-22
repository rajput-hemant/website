"use client";

import Link from "next/link";
import { sheetFor, sheets, sheetTotal } from "@/flavors/drawing-set/content";

import { isActivePath, usePublicPathname } from "@/lib/public-pathname";

const isCurrent = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : isActivePath(pathname, href);

/**
 * The primary navigation as the set's vertical title strip: down the right
 * edge of the sheet from 768px, as on a real drawing, it carries the sheet
 * number of the page and the whole drawing list (00 Home to 07 Resume),
 * labels set sideways. The shell reserves its width (`md:pr-14` on
 * `[data-site-shell]`), so it never covers content. It is the `Primary` nav
 * landmark; below 768px the dock is.
 */
export function SheetIndex() {
  const pathname = usePublicPathname();
  const current = sheetFor(pathname);

  return (
    <nav
      aria-label="Primary"
      data-print="hide"
      data-sheet-index
      style={{ viewTransitionName: "sheet-index" }}
      className="fixed top-[calc(var(--frame-inset)+0.875rem)] right-(--frame-inset) bottom-(--frame-inset) z-30 hidden w-14 flex-col border-l border-line-strong bg-ground font-mono text-[0.625rem] tracking-[0.08em] uppercase md:flex"
    >
      <p className="grid min-h-15 shrink-0 place-items-center content-center gap-0.5 border-b border-line-strong text-center text-ink-faint">
        <span className="sr-only">Sheet </span>
        <span className="font-display text-[1.0625rem] leading-none tracking-normal text-ink [font-stretch:72%] tabular-nums">
          {current?.sheet ?? "--"}
        </span>
        <span aria-hidden className="tabular-nums">
          / {sheetTotal}
        </span>
        <span className="sr-only">of {sheetTotal}</span>
      </p>
      <ol className="flex min-h-0 flex-1 flex-col">
        {sheets.map((sheet) => {
          const active = isCurrent(pathname, sheet.href);
          return (
            <li
              key={sheet.href}
              className="flex min-h-11 flex-1 border-b border-line last:border-0"
            >
              <Link
                href={sheet.href}
                aria-current={active ? "page" : undefined}
                className="group relative flex flex-1 items-start justify-center gap-1 overflow-hidden pt-2.5 text-ink-soft transition-colors duration-200 aria-[current=page]:text-ink fine:hover:bg-sheet fine:hover:text-ink"
              >
                <span className="tabular-nums [writing-mode:vertical-rl] group-aria-[current=page]:text-accent">
                  {sheet.sheet}
                </span>
                <span className="font-display text-[0.6875rem] leading-[1.1] font-semibold tracking-[0.05em] whitespace-nowrap [font-stretch:72%] [writing-mode:vertical-rl]">
                  {sheet.label}
                </span>
                {active ? (
                  <span
                    aria-hidden
                    style={{ viewTransitionName: "sheet-tick" }}
                    className="absolute inset-y-0 left-0 w-[2px] bg-accent"
                  />
                ) : null}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
