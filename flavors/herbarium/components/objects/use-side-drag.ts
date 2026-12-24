"use client";

import * as React from "react";
import { sideIntent } from "@/flavors/herbarium/lib/side-drag";

export type SideDragHandlers = {
  /** The press became a sideways drag, now `dx` px from where it began. */
  drag: (dx: number) => void;
  /**
   * The press ended. `dragged` says whether it had become a drag (with its
   * last `dx` and sideways speed `vx` in px/s); a press that never moved
   * past the slop is a tap on `target`, the element first pressed.
   */
  end: (gesture: {
    dragged: boolean;
    dx: number;
    vx: number;
    target: Element | null;
    clientX: number;
  }) => void;
};

/**
 * The pointer pattern of the objects turned or flicked sideways. A mouse,
 * pen or finger drags only once its move is past 8 px and mostly sideways;
 * an upright move is the page scrolling (the host is `touch-action: pan-y`,
 * and the browser's pointercancel ends the press), and a release before
 * either is a tap. A press always ends: `pointerup` and `pointercancel` are
 * heard on the window, and a move with no button held is a lost release.
 * Once dragging the host takes the pointer, so a drag that ends over a link
 * inside it does not follow the link; nothing swallows a click, and
 * `dragstart` is cancelled (the hosts set `user-select: none`).
 */
export function useSideDrag(
  ref: React.RefObject<HTMLElement | null>,
  handlers: SideDragHandlers
): void {
  const latest = React.useRef(handlers);
  React.useLayoutEffect(() => {
    latest.current = handlers;
  });

  React.useEffect(() => {
    const host = ref.current;
    if (!host) return;
    const el: HTMLElement = host;
    let id: number | null = null;
    let x0 = 0;
    let y0 = 0;
    let dx = 0;
    let lastX = 0;
    let lastT = 0;
    let vx = 0;
    let dragging = false;
    let target: Element | null = null;

    const finish = (clientX: number, tap: boolean) => {
      if (id === null) return;
      const was = id;
      id = null;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      if (el.hasPointerCapture(was)) el.releasePointerCapture(was);
      if (!dragging && !tap) return;
      latest.current.end({ dragged: dragging, dx, vx, target, clientX });
      dragging = false;
    };

    function move(event: PointerEvent) {
      if (event.pointerId !== id) return;
      if (event.buttons === 0) {
        finish(event.clientX, false);
        return;
      }
      const mx = event.clientX - x0;
      if (!dragging) {
        const intent = sideIntent(mx, event.clientY - y0);
        if (intent === "scroll") {
          finish(event.clientX, false);
          return;
        }
        if (intent === "wait") return;
        dragging = true;
        el.setPointerCapture(event.pointerId);
      }
      const dt = (event.timeStamp - lastT) / 1000;
      if (dt > 0) vx = 0.6 * vx + (0.4 * (event.clientX - lastX)) / dt;
      lastX = event.clientX;
      lastT = event.timeStamp;
      dx = mx;
      latest.current.drag(dx);
    }

    function up(event: PointerEvent) {
      if (event.pointerId !== id) return;
      const tap = sideIntent(event.clientX - x0, event.clientY - y0) === "wait";
      finish(event.clientX, tap);
    }

    function cancel(event: PointerEvent) {
      // The browser took the gesture (a vertical swipe scrolls): let it go.
      if (event.pointerId === id) finish(event.clientX, false);
    }

    const down = (event: PointerEvent) => {
      if (event.button !== 0) return;
      if (id !== null) finish(event.clientX, false);
      id = event.pointerId;
      x0 = lastX = event.clientX;
      y0 = event.clientY;
      lastT = event.timeStamp;
      dx = 0;
      vx = 0;
      dragging = false;
      target = event.target instanceof Element ? event.target : null;
      window.addEventListener("pointermove", move, { passive: true });
      window.addEventListener("pointerup", up, { passive: true });
      window.addEventListener("pointercancel", cancel, { passive: true });
    };
    const dragstart = (event: Event) => event.preventDefault();

    el.addEventListener("pointerdown", down, { passive: true });
    el.addEventListener("dragstart", dragstart);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("dragstart", dragstart);
      id = null;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [ref]);
}
