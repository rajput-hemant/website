"use client";

import * as React from "react";

import { cursorLabel } from "@/components/semantic/interaction/cursor-follow";

export type CursorApi = {
  move: (x: number, y: number) => void;
  hover: (target: Element | null) => void;
  hide: () => void;
};

/**
 * A small difference-blended dot that follows a fine pointer beside the
 * native cursor, trailing it a little. Over a link or control it grows into
 * a lime disc that says what a click does. It sits above the focus rings'
 * layer but never hides them, and with motion off it jumps and never trails.
 */
export const Cursor = React.forwardRef<CursorApi>(function Cursor(_, ref) {
  const root = React.useRef<HTMLDivElement>(null);
  const dot = React.useRef<HTMLSpanElement>(null);
  const disc = React.useRef<HTMLSpanElement>(null);
  const label = React.useRef<HTMLSpanElement>(null);

  React.useImperativeHandle(ref, () => {
    const target = { x: -100, y: -100 };
    const at = { x: -100, y: -100 };
    let frame = 0;

    const draw = () => {
      const k = document.documentElement.dataset.motion === "on" ? 0.28 : 1;
      at.x += (target.x - at.x) * k;
      at.y += (target.y - at.y) * k;
      const place = `translate3d(${at.x}px, ${at.y}px, 0)`;
      if (dot.current) dot.current.style.transform = place;
      if (disc.current) disc.current.style.transform = place;
      const done =
        Math.abs(target.x - at.x) < 0.2 && Math.abs(target.y - at.y) < 0.2;
      frame = done ? 0 : requestAnimationFrame(draw);
    };

    return {
      move(x, y) {
        target.x = x;
        target.y = y;
        const el = root.current;
        if (el && !("shown" in el.dataset)) {
          at.x = x;
          at.y = y;
          el.dataset.shown = "";
        }
        frame ||= requestAnimationFrame(draw);
      },
      hover(el) {
        const text = cursorLabel(el);
        const node = root.current;
        if (!node || !label.current) return;
        if (text) label.current.textContent = text;
        node.toggleAttribute("data-label", !!text);
        node.toggleAttribute("data-over", text !== null);
      },
      hide() {
        delete root.current?.dataset.shown;
      },
    };
  }, []);

  return (
    <div
      ref={root}
      aria-hidden
      data-print="hide"
      className="group/cursor pointer-events-none fixed top-0 left-0 z-[300] hidden opacity-0 transition-opacity duration-150 data-shown:opacity-100 fine:block"
    >
      <span ref={dot} className="absolute top-0 left-0">
        <span className="absolute -top-1.5 -left-1.5 block size-3 rounded-full bg-white mix-blend-difference transition-[scale,opacity] duration-200 ease-out group-data-over/cursor:scale-0" />
      </span>
      <span ref={disc} className="absolute top-0 left-0">
        <span className="absolute -top-9 -left-9 grid size-[4.5rem] scale-0 place-items-center rounded-full bg-signal text-on-signal opacity-0 transition-[scale,opacity] duration-200 ease-out group-data-label/cursor:scale-100 group-data-label/cursor:opacity-100 group-data-over/cursor:opacity-100 group-[[data-over]:not([data-label])]/cursor:scale-[0.45]">
          <span
            ref={label}
            className="meta text-[0.6875rem] text-on-signal opacity-0 transition-opacity duration-150 group-data-label/cursor:opacity-100"
          />
        </span>
      </span>
    </div>
  );
});
