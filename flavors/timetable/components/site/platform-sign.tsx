"use client";

import * as React from "react";
import Link from "next/link";
import { platformFor, platforms } from "@/flavors/timetable/content";
import { cn } from "@/flavors/timetable/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

/**
 * The wayfinding at the sign band's left: the current platform's number in
 * a white block, and a button that lowers the hanging directory sign, every
 * page as a platform with an arrow pointing the way (left for the lower
 * numbers, right for the higher). Escape, a click outside or arriving
 * anywhere raises it again.
 */
export function PlatformSign({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  const here = platformFor(pathname);
  const [open, setOpen] = React.useState(false);
  const [shownFor, setShownFor] = React.useState(pathname);
  const root = React.useRef<HTMLDivElement>(null);
  const button = React.useRef<HTMLButtonElement>(null);
  const panelId = React.useId();

  // Arriving on a new page raises the sign.
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setOpen(false);
  }

  React.useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (event.target instanceof Node && root.current?.contains(event.target))
        return;
      setOpen(false);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const n = Number(here?.platform ?? -1);

  return (
    <div ref={root} className={cn("relative flex items-center", className)}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        className="group flex min-h-11 items-center gap-2 rounded-[4px] px-1.5 font-mono text-mono-xs font-bold tracking-[0.08em] text-on-sign-soft uppercase fine:hover:text-on-sign"
      >
        <span
          aria-hidden
          className="grid size-8 place-items-center rounded-[4px] bg-on-sign pt-0.5 font-sans text-base leading-none font-extrabold tracking-normal text-sign group-aria-expanded:bg-signal group-aria-expanded:text-signal-ink"
        >
          {here?.platform ?? "?"}
        </span>
        <span className="max-sm:sr-only">
          {here ? `Platform ${here.platform}` : "Platforms"}
        </span>
        <span className="sr-only">, all platforms</span>
        <span
          aria-hidden
          className="transition-transform group-aria-expanded:rotate-180"
        >
          ▾
        </span>
      </button>
      <div
        id={panelId}
        hidden={!open}
        className="absolute top-[calc(100%+0.75rem)] left-0 z-50 w-[min(22rem,calc(100vw-2*var(--spacing-gutter,1rem)))] motion:origin-top motion:animate-[sign-drop_220ms_var(--ease-enter)_both]"
      >
        {/* The rods the directory sign hangs from. */}
        <span
          aria-hidden
          className="absolute -top-3 left-6 h-3 w-[3px] bg-on-sign-soft"
        />
        <span
          aria-hidden
          className="absolute -top-3 right-6 h-3 w-[3px] bg-on-sign-soft"
        />
        <nav aria-label="All platforms">
          <ul className="overflow-hidden rounded-[6px] border-[3px] border-on-sign-soft bg-sign text-on-sign shadow-board">
            {platforms.map((entry) => {
              const m = Number(entry.platform);
              const current = entry === here;
              return (
                <li
                  key={entry.href}
                  className="border-t border-board-rule first:border-t-0"
                >
                  <Link
                    href={entry.href}
                    aria-current={current ? "page" : undefined}
                    data-scene-item={`platform:${entry.href}`}
                    data-scene-label={entry.board.join("|")}
                    className="grid min-h-12 grid-cols-[2rem_minmax(0,1fr)_1.5rem] items-center gap-3 px-3 aria-[current=page]:bg-signal aria-[current=page]:text-signal-ink fine:hover:bg-white/5"
                  >
                    <span
                      aria-hidden
                      className="grid size-7 place-items-center rounded-[3px] border-[1.5px] border-current pt-px font-mono text-xs font-bold"
                    >
                      {entry.platform}
                    </span>
                    <span className="font-bold">{entry.label}</span>
                    <span
                      aria-hidden
                      className="text-right text-lg font-extrabold"
                    >
                      {current ? "●" : n >= 0 && m < n ? "←" : "→"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
