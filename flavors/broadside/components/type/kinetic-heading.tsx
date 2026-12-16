"use client";

import * as React from "react";
import { cn } from "@/flavors/broadside/lib/utils";

export type Line = { text: string; className?: string };

type Letter = { el: HTMLElement; x: number; y: number };

/** The widest a letter gets under the pointer, as `font-stretch`. */
const PEAK = 150;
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
    let at = { x: 0, y: 0 };

    const measure = () => {
      letters = [...root.querySelectorAll<HTMLElement>(".wave-letter")].map(
        (el) => {
          const r = el.getBoundingClientRect();
          return { el, x: r.left + r.width / 2, y: r.top + r.height / 2 };
        }
      );
      sigma = Math.max(60, parseFloat(getComputedStyle(root).fontSize) * 0.7);
    };
    const paint = () => {
      frame = 0;
      for (const { el, x, y } of letters) {
        const d2 = (x - at.x) ** 2 + (y - at.y) ** 2;
        const w = REST + (PEAK - REST) * Math.exp(-d2 / (2 * sigma * sigma));
        el.style.setProperty("--w", `${w.toFixed(1)}%`);
      }
    };
    const enabled = () =>
      fine.matches && document.documentElement.dataset.motion === "on";
    const enter = () => {
      if (enabled()) measure();
    };
    const move = (event: PointerEvent) => {
      if (!enabled() || event.pointerType === "touch") return;
      at = { x: event.clientX, y: event.clientY };
      frame ||= requestAnimationFrame(paint);
    };
    const leave = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      for (const { el } of letters) el.style.removeProperty("--w");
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
    <Tag id={id} className={className} style={style}>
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
