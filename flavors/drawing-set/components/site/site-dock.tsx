"use client";

import * as React from "react";
import Link from "next/link";
import {
  nav,
  sheetFor,
  sheets,
  sheetTotal,
} from "@/flavors/drawing-set/content";

import { isActivePath, usePublicPathname } from "@/lib/public-pathname";

const isCurrent = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : isActivePath(pathname, href);

const key =
  "group relative flex min-h-14 w-full flex-col items-center justify-center gap-1 text-ink-soft transition-colors duration-200 before:absolute before:inset-x-3 before:top-0 before:h-[1.5px] before:origin-left before:scale-x-0 before:bg-accent aria-[current=page]:text-ink aria-[current=page]:before:scale-x-100 motion:before:transition-transform motion:before:duration-200 motion:before:ease-glide";

/**
 * Mobile-only (<768px) sheet index along the bottom of the frame: the four
 * primary sheets, sheet number over label, and a fifth "Set" key that opens
 * the whole drawing list (00 to 07) above the dock, so Now, Ask, Resume and
 * Home are one tap away too. When the page is one of those, the Set key
 * carries its sheet number and the current mark. Escape, a tap outside or a
 * navigation folds the list away.
 */
export function SiteDock() {
  const pathname = usePublicPathname();
  const current = sheetFor(pathname);
  const offNav = !nav.some((item) => isCurrent(pathname, item.href));
  const [open, setOpen] = React.useState(false);
  const root = React.useRef<HTMLElement>(null);
  const button = React.useRef<HTMLButtonElement>(null);
  const panelId = React.useId();

  const [seen, setSeen] = React.useState(pathname);
  if (seen !== pathname) {
    setSeen(pathname);
    setOpen(false);
  }

  React.useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    const onDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && root.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <nav
      ref={root}
      aria-label="Primary"
      data-print="hide"
      data-site-dock
      style={{ viewTransitionName: "site-dock" }}
      className="fixed inset-x-(--frame-inset) bottom-(--frame-inset) z-20 border-t border-line bg-ground md:hidden"
    >
      <div
        id={panelId}
        hidden={!open}
        className="absolute inset-x-0 bottom-full border-t border-line-strong bg-ground"
      >
        <p className="flex justify-between border-b border-line px-4 py-2 font-mono text-[0.625rem] tracking-[0.08em] text-ink-faint uppercase">
          <span>Drawing list</span>
          <span className="tabular-nums">{sheets.length} sheets</span>
        </p>
        <ol className="grid grid-cols-2">
          {sheets.map((sheet) => (
            <li key={sheet.href} className="border-b border-line odd:border-r">
              <Link
                href={sheet.href}
                aria-current={
                  isCurrent(pathname, sheet.href) ? "page" : undefined
                }
                className="flex min-h-12 items-center gap-3 px-4 text-ink-soft aria-[current=page]:text-ink"
              >
                <span className="font-mono text-[0.625rem] text-ink-faint tabular-nums">
                  {sheet.sheet}
                </span>
                <span className="font-display text-sm leading-none font-semibold tracking-[0.08em] uppercase [font-stretch:72%]">
                  {sheet.label}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
      <ul className="grid grid-cols-5 pb-[env(safe-area-inset-bottom)]">
        {nav.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={isCurrent(pathname, item.href) ? "page" : undefined}
              className={key}
            >
              <span className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.06em] group-aria-[current=page]:text-accent">
                {item.sheet}
              </span>
              <span className="font-display text-xs leading-none font-semibold tracking-[0.04em] uppercase [font-stretch:72%]">
                {item.label}
              </span>
            </Link>
          </li>
        ))}
        <li>
          <button
            ref={button}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            aria-current={offNav && current ? "page" : undefined}
            onClick={() => setOpen((value) => !value)}
            className={`${key} border-l border-line aria-expanded:text-ink`}
          >
            <span
              aria-hidden
              className="font-mono text-[0.625rem] leading-none font-medium tracking-[0.06em] tabular-nums group-aria-[current=page]:text-accent"
            >
              {offNav && current
                ? `${current.sheet}/${sheetTotal}`
                : `00-${sheetTotal}`}
            </span>
            <span className="font-display text-xs leading-none font-semibold tracking-[0.04em] uppercase [font-stretch:72%]">
              Set
              <span className="sr-only">, all {sheets.length} sheets</span>
            </span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
