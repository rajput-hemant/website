"use client";

import * as React from "react";
import { cn } from "@/flavors/broadside/lib/utils";

export type Line = { text: string; className?: string };

/** A letter's centre, relative to the heading's box, so a scroll under a still pointer keeps the wave in place. */
type Letter = { el: HTMLElement; x: number; y: number };

/** The widest a letter gets under the pointer, as `font-stretch`. */
const PEAK = 138;
/** The resting width; `.kinetic` in styles.css sets the same on the heading. */
const REST = 108;

/**
 * A heading whose letters widen toward a fine pointer, through the display
 * face's width axis. The real words are in a visually hidden copy, so
 * screen readers, find-in-page and no-JS read plain text; the letters are a
 * painted duplicate. The wave runs only under a fine pointer with motion on,
 * and frames run only while the pointer moves over the heading.
 */
export function KineticHeading({
  as: Tag = "h1",
  lines,
  id,
  className,
  style,
}: {
  as?: "h1" | "h2";
  lines: readonly Line[];
  id?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const rootRef = React.useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    let letters: Letter[] = [];
    let sigma = 100;
    let frame = 0;
    const at = { x: 0, y: 0 };

    const measure = () => {
      const box = root.getBoundingClientRect();
      letters = [...root.querySelectorAll<HTMLElement>(".wave-letter")].map(
        (el) => {
          const r = el.getBoundingClientRect();
          return {
            el,
            x: r.left + r.width / 2 - box.left,
            y: r.top + r.height / 2 - box.top,
          };
        }
      );
      sigma = Math.max(60, parseFloat(getComputedStyle(root).fontSize) * 0.7);
    };
    const paint = () => {
      frame = 0;
      const box = root.getBoundingClientRect();
      const px = at.x - box.left;
      const py = at.y - box.top;
      for (const { el, x, y } of letters) {
        const d2 = (x - px) ** 2 + (y - py) ** 2;
        const w = REST + (PEAK - REST) * Math.exp(-d2 / (2 * sigma * sigma));
        el.style.fontStretch = `${w.toFixed(1)}%`;
      }
    };
    const enabled = () =>
      fine.matches && document.documentElement.dataset.motion === "on";
    const enter = () => {
      if (enabled()) measure();
    };
    const move = (event: PointerEvent) => {
      if (!enabled() || event.pointerType === "touch") return;
      at.x = event.clientX;
      at.y = event.clientY;
      frame ||= requestAnimationFrame(paint);
    };
    const leave = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      // Back to the inherited width, which the scroll timeline may be animating.
      for (const { el } of letters) el.style.removeProperty("font-stretch");
    };

    root.addEventListener("pointerenter", enter);
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointerenter", enter);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", leave);
    };
  }, []);

  const plain = lines.map((line) => line.text).join(" ");
  return (
    <Tag id={id} className={cn("kinetic", className)} style={style}>
      <span className="sr-only">{plain}</span>
      <span ref={rootRef} aria-hidden className="block">
        {lines.map((line, i) => (
          <span key={i} className={cn("block", line.className)}>
            {line.text.split(" ").map((word, w, words) => (
              <React.Fragment key={w}>
                <span className="inline-block whitespace-nowrap">
                  {[...word].map((char, c) => (
                    <span key={c} className="wave-letter">
                      {char}
                    </span>
                  ))}
                </span>
                {w < words.length - 1 ? " " : null}
              </React.Fragment>
            ))}
          </span>
        ))}
      </span>
    </Tag>
  );
}
