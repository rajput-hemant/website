"use client";

import * as React from "react";
import {
  clampPull,
  linesOut,
  pullByDrag,
  pullByKey,
  pullToShow,
} from "@/flavors/broadside/lib/pull";
import { cssVars } from "@/flavors/broadside/lib/utils";

export type PullSay = "lines" | "proof";

/** What the slider says for a pull: lines out of the galley, or how far the proof is lifted. */
function sayPull(pull: number, say: PullSay, ends: readonly number[]): string {
  if (say === "lines") {
    return `${linesOut(pull, ends)} of ${ends.length} lines out`;
  }
  if (pull >= 0.99) return "The proof lies on its forme";
  if (pull <= 0.01) return "The proof is lifted off; the forme shows";
  return `The proof is lifted ${Math.round((1 - pull) * 100)}% off its forme`;
}

/**
 * A sheet in the press, drawn out by hand: the server sets the markup (the
 * paper, the roller, a `[data-pull-handle]` that is the slider, and the
 * `[data-pull-run]` the pull is measured along) and this only wires it. A
 * press on any `[data-pull-grab]` and a drag along `axis` moves the pull,
 * written as `--pull` on the root (CSS draws the rest: no frame loop, no
 * React state, nothing at rest). The handle answers the slider's keys. A
 * release anywhere, a cancel, or a move with no button held ends the drag;
 * nothing is armed to swallow a click after it, and a touch moves the
 * paper only from the handle, so a swipe elsewhere scrolls. Focus landing
 * on a line still in the press pulls the paper out to show it.
 */
export function Pull({
  axis,
  initial,
  say,
  className,
  style,
  children,
}: {
  axis: "x" | "y";
  initial: number;
  say: PullSay;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const root = ref.current;
    const handle = root?.querySelector<HTMLElement>("[data-pull-handle]");
    const run = root?.querySelector<HTMLElement>("[data-pull-run]");
    if (!root || !handle || !run) return;
    const forward = axis === "y" ? "down" : "right";
    const lines = [...root.querySelectorAll<HTMLElement>("[data-pull-line]")];
    let ends: number[] = [];
    const measure = () => {
      const box = run.getBoundingClientRect();
      const length = axis === "y" ? box.height : box.width;
      ends = lines.map((line) => {
        const r = line.getBoundingClientRect();
        const end = axis === "y" ? r.bottom - box.top : r.right - box.left;
        return length > 0 ? Math.min(1, end / length) : 1;
      });
      return length;
    };
    let pull = clampPull(initial);
    const set = (value: number) => {
      pull = clampPull(value);
      root.style.setProperty("--pull", pull.toFixed(4));
      handle.setAttribute("aria-valuenow", String(Math.round(pull * 100)));
      handle.setAttribute("aria-valuetext", sayPull(pull, say, ends));
    };

    let drag: {
      id: number;
      from: number;
      start: number;
      length: number;
    } | null = null;
    const at = (e: PointerEvent) => (axis === "y" ? e.clientY : e.clientX);
    const end = () => {
      if (!drag) return;
      drag = null;
      root.removeAttribute("data-pulling");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      // The release happened where no event reached us: the drag is over.
      if (e.buttons === 0) {
        end();
        return;
      }
      set(pullByDrag(drag.start, at(e) - drag.from, drag.length));
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || drag) return;
      // A finger moves the paper only from the handle; elsewhere it scrolls.
      const on = e.target instanceof Node && handle.contains(e.target);
      if (e.pointerType === "touch" && !on) return;
      // A link on the paper keeps its own press (and its click).
      if (e.target instanceof Element && e.target.closest("a")) return;
      // No preventDefault: a press on the handle focuses it the browser's
      // way (no ring for a mouse); the paper is unselectable in CSS.
      drag = { id: e.pointerId, from: at(e), start: pull, length: measure() };
      root.setAttribute("data-pulling", "");
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
    };
    const key = (e: KeyboardEvent) => {
      const next = pullByKey(pull, e.key, forward);
      if (next === null) return;
      e.preventDefault();
      measure();
      set(next);
    };
    const focus = (e: FocusEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      const line = target?.closest<HTMLElement>("[data-pull-line]");
      if (!line) return;
      measure();
      const i = lines.indexOf(line);
      const lineEnd = ends[i];
      if (lineEnd !== undefined) set(pullToShow(pull, lineEnd));
    };
    const noDrag = (e: DragEvent) => e.preventDefault();

    const grabs = [...root.querySelectorAll<HTMLElement>("[data-pull-grab]")];
    for (const grab of grabs) grab.addEventListener("pointerdown", down);
    handle.addEventListener("keydown", key);
    root.addEventListener("focusin", focus);
    root.addEventListener("dragstart", noDrag);
    measure();
    set(pull);
    root.setAttribute("data-bound", "");
    return () => {
      end();
      for (const grab of grabs) grab.removeEventListener("pointerdown", down);
      handle.removeEventListener("keydown", key);
      root.removeEventListener("focusin", focus);
      root.removeEventListener("dragstart", noDrag);
      root.removeAttribute("data-bound");
    };
  }, [axis, initial, say]);

  return (
    <div
      ref={ref}
      className={className}
      style={{ ...style, ...cssVars({ "--pull": String(initial) }) }}
    >
      {children}
    </div>
  );
}
