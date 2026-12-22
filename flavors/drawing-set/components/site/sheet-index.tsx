"use client";

import * as React from "react";
import Link from "next/link";
import {
  nav,
  sheetFor,
  sheets,
  sheetTotal,
} from "@/flavors/drawing-set/content";
import { cn } from "@/flavors/drawing-set/lib/utils";

import { isActivePath, usePublicPathname } from "@/lib/public-pathname";

/** Sheets that are not in the primary four: home and the back of the set. */
const more = sheets.filter((sheet) => !nav.includes(sheet));

const isCurrent = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : isActivePath(pathname, href);

/**
 * The primary navigation as the drawing set's own title block, fixed in the
 * bottom right of the sheet from 768px (the dock takes over below). It lists
 * the four primary sheets; "Drawing list" opens the rest of the index above
 * it (home and sheets 05 to 07). It is the `Primary` nav landmark, so the
 * header carries only the wordmark, Resume, ⌘K and Customize.
 */
export function SheetIndex() {
  const pathname = usePublicPathname();
  const current = sheetFor(pathname);
  const [open, setOpen] = React.useState(false);
  const button = React.useRef<HTMLButtonElement>(null);
  const panelId = React.useId();

  // A navigation folds the list away again.
  const [seen, setSeen] = React.useState(pathname);
  if (seen !== pathname) {
    setSeen(pathname);
    setOpen(false);
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Escape" || !open) return;
    event.stopPropagation();
    setOpen(false);
    button.current?.focus();
  };

  const cell =
    "group relative flex min-h-11 flex-col justify-center gap-1 px-3 py-2 text-ink-soft transition-colors duration-200 aria-[current=page]:text-ink fine:hover:text-ink";

  return (
    <nav
      aria-label="Primary"
      data-print="hide"
      data-sheet-index
      onKeyDown={onKeyDown}
      style={{ viewTransitionName: "sheet-index" }}
      className="fixed right-[calc(var(--frame-inset)+1.25rem)] bottom-[calc(var(--frame-inset)+1.25rem)] z-30 hidden w-[25rem] border border-line-strong bg-ground font-mono text-[0.625rem] tracking-[0.08em] uppercase shadow-[0_1.25rem_2.5rem_-1.75rem_rgb(0_0_0/0.55)] md:block"
    >
      <div
        id={panelId}
        hidden={!open}
        className="sheet-index-panel border-b border-line-strong"
      >
        <p className="border-b border-line px-3 py-2 text-ink-faint">
          Sheet index
        </p>
        <ol>
          {more.map((sheet) => (
            <li key={sheet.href} className="border-b border-line last:border-0">
              <Link
                href={sheet.href}
                aria-current={
                  isCurrent(pathname, sheet.href) ? "page" : undefined
                }
                className="group flex min-h-11 items-center gap-4 px-3 text-ink-soft aria-[current=page]:text-ink fine:hover:text-accent"
              >
                <span className="text-ink-faint tabular-nums group-aria-[current=page]:text-accent">
                  {sheet.sheet}
                </span>
                <span className="font-display text-[0.875rem] font-semibold tracking-[0.08em] [font-stretch:72%]">
                  {sheet.label}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] border-b border-line-strong">
        <button
          ref={button}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="flex min-h-11 items-center gap-2 border-r border-line-strong px-3 text-left text-ink-soft uppercase fine:hover:text-ink"
        >
          <span
            aria-hidden
            className={cn(
              "inline-block text-accent transition-transform duration-200",
              open && "rotate-180"
            )}
          >
            ▴
          </span>
          Drawing list
        </button>
        <p className="flex items-center gap-2 px-3 text-ink-faint">
          Sheet
          <span className="font-display text-[1rem] leading-none tracking-normal text-ink [font-stretch:72%] tabular-nums">
            {current?.sheet ?? "--"} / {sheetTotal}
          </span>
        </p>
      </div>
      <ol className="grid grid-cols-4">
        {nav.map((item) => {
          const active = isCurrent(pathname, item.href);
          return (
            <li
              key={item.href}
              className="border-r border-line-strong last:border-0"
            >
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cell}
              >
                <span className="tabular-nums group-aria-[current=page]:text-accent">
                  {item.sheet}
                </span>
                <span className="font-display text-[0.75rem] leading-none font-semibold tracking-[0.07em] [font-stretch:72%]">
                  {item.label}
                </span>
                {active ? (
                  <span
                    aria-hidden
                    style={{ viewTransitionName: "sheet-tick" }}
                    className="absolute inset-x-0 top-0 h-[2px] bg-accent"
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
