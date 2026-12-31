"use client";

import * as React from "react";
import { onLoupe } from "@/flavors/survey/lib/loupe";

/**
 * The folded sheet's pan keys on a phone: the strip opens on the coast
 * (today), so the years west of it, where most sites stand, are a pan away.
 * The two keys say so and pan it a screen at a time; a finger still drags
 * the strip itself, and a key at the strip's end is marked as done. The
 * east key is named for the axis's last month, where the sea begins.
 * Lettering the strip's edge would cut is left off until it is wholly in
 * view, so no fragment of a name reads as a word.
 */
export function StripPan({
  from,
  to,
  year,
}: {
  from: number;
  /** The axis's last month, as it is lettered there ("Dec 2026"). */
  to: string;
  /** One grid square's share of the sheet's width, for the scale bar. */
  year: number;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const barRef = React.useRef<HTMLSpanElement>(null);
  const [end, setEnd] = React.useState<"east" | "west" | null>("east");

  const strip = React.useCallback(
    () =>
      ref.current
        ?.closest("section")
        ?.querySelector<HTMLElement>("[data-sheet-strip]") ?? null,
    []
  );

  // The sheet's own scale bar sits at its west end, off the folded strip, so
  // one grid square is drawn here at the strip's scale.
  React.useEffect(() => {
    const map = strip()?.querySelector("svg[aria-labelledby]");
    const bar = barRef.current;
    if (!map || !bar) return;
    const size = () => {
      bar.style.width = `${map.getBoundingClientRect().width * year}px`;
    };
    const observer = new ResizeObserver(size);
    observer.observe(map);
    return () => observer.disconnect();
  }, [strip, year]);

  React.useEffect(() => {
    const el = strip();
    if (!el) return;
    const read = () => {
      // An rtl scroller: 0 at the east end, negative towards the west.
      const span = el.scrollWidth - el.clientWidth;
      if (span <= 1) setEnd(null);
      else if (el.scrollLeft >= -1) setEnd("east");
      else if (el.scrollLeft <= -span + 1) setEnd("west");
      else setEnd(null);
    };
    read();
    el.addEventListener("scroll", read, { passive: true });
    return () => el.removeEventListener("scroll", read);
  }, [strip]);

  // Lettering cut by the strip's edges is hidden until it is wholly in view.
  // One pass per frame, only while the strip or the lens moves, and only where
  // the strip folds (from `md` the whole sheet is in view and nothing runs).
  React.useEffect(() => {
    const el = strip();
    if (!el) return;
    let raf = 0;
    const clip = () => {
      raf = 0;
      const folded = el.scrollWidth - el.clientWidth > 1;
      const box = el.getBoundingClientRect();
      for (const text of el.querySelectorAll<SVGTextElement>(
        "[data-atlas-layer] text"
      )) {
        const r = text.getBoundingClientRect();
        const cut =
          folded &&
          r.width > 0 &&
          ((r.left < box.left && r.right > box.left) ||
            (r.left < box.right && r.right > box.right));
        if (cut) text.dataset.cut = "";
        else delete text.dataset.cut;
      }
    };
    const onScroll = () => {
      raf ||= requestAnimationFrame(clip);
    };
    clip();
    el.addEventListener("scroll", onScroll, { passive: true });
    const observer = new ResizeObserver(onScroll);
    observer.observe(el);
    // The lens's readout travels with the lens.
    const offLoupe = onLoupe(onScroll);
    return () => {
      cancelAnimationFrame(raf);
      offLoupe();
      observer.disconnect();
      el.removeEventListener("scroll", onScroll);
    };
  }, [strip]);

  const pan = (dir: -1 | 1) => {
    const el = strip();
    if (!el) return;
    const reduce = document.documentElement.dataset.motion !== "on";
    el.scrollBy({
      left: dir * el.clientWidth * 0.8,
      behavior: reduce ? "auto" : "smooth",
    });
  };

  const key =
    "caps inline-flex min-h-11 items-center gap-1.5 px-1 text-ink-soft aria-disabled:text-ink-faint fine:hover:text-water";
  return (
    <div
      ref={ref}
      className="mt-1 flex items-center justify-between md:hidden"
      data-print="hide"
    >
      <button
        type="button"
        aria-disabled={end === "west" || undefined}
        aria-label={`Pan the sheet west, towards ${from}`}
        onClick={() => {
          if (end !== "west") pan(-1);
        }}
        className={key}
      >
        <span aria-hidden>←</span> {from}
      </button>
      <span aria-hidden className="grid justify-items-center gap-1">
        <span ref={barRef} className="flex h-1 border border-ink">
          <span className="w-1/2 bg-ink" />
        </span>
        <span className="caps text-ink-faint">1 year · pan the sheet</span>
      </span>
      <button
        type="button"
        aria-disabled={end === "east" || undefined}
        aria-label={`Pan the sheet east, towards ${to}`}
        onClick={() => {
          if (end !== "east") pan(1);
        }}
        className={key}
      >
        {to} <span aria-hidden>→</span>
      </button>
    </div>
  );
}
