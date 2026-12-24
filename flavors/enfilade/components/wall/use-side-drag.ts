"use client";

import * as React from "react";

/** Pixels of travel before a press decides between a sideways drag and a scroll. */
export const SLOP = 8;

type Handlers = {
  /** A press became a sideways drag. */
  onStart?: () => void;
  /** The drag has travelled `dx` px from the press. */
  onMove: (dx: number) => void;
  /** The drag ended; `released` is false when the press was lost (a cancel, or no button held). */
  onEnd: (dx: number, released: boolean) => void;
};

/**
 * A sideways drag on a host whose CSS is `touch-action: pan-y`, under the
 * edition's pointer rules: past an 8 px slop a mostly sideways press drags
 * and a mostly upright one is left to the page, so a vertical swipe
 * scrolls; the drag ends on a release anywhere (window `pointerup` and
 * `pointercancel`) and on a move with no button held (a release lost off
 * the page); `dragstart` is cancelled. No click is ever swallowed: the
 * host's own click handler asks `dragged()` whether the press it ends was
 * a drag, and the next press clears it, so the next tap always works.
 */
export function useSideDrag(handlers: Handlers) {
  const latest = React.useRef(handlers);
  React.useEffect(() => {
    latest.current = handlers;
  });
  const press = React.useRef({
    id: -1,
    x: 0,
    y: 0,
    dx: 0,
    dragging: false,
  });
  const moved = React.useRef(false);
  const unbind = React.useRef<(() => void) | null>(null);
  React.useEffect(() => () => unbind.current?.(), []);

  const end = (released: boolean) => {
    const p = press.current;
    unbind.current?.();
    unbind.current = null;
    if (p.id === -1) return;
    const was = p.dragging;
    p.id = -1;
    p.dragging = false;
    if (was) {
      moved.current = true;
      latest.current.onEnd(p.dx, released);
    }
  };

  const props: React.HTMLAttributes<HTMLElement> = {
    onPointerDown: (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      unbind.current?.();
      moved.current = false;
      const p = press.current;
      p.id = event.pointerId;
      p.x = event.clientX;
      p.y = event.clientY;
      p.dx = 0;
      p.dragging = false;
      const finish = (e: PointerEvent) => {
        if (e.pointerId !== press.current.id) return;
        end(e.type === "pointerup");
      };
      window.addEventListener("pointerup", finish);
      window.addEventListener("pointercancel", finish);
      unbind.current = () => {
        window.removeEventListener("pointerup", finish);
        window.removeEventListener("pointercancel", finish);
      };
    },
    onPointerMove: (event) => {
      const p = press.current;
      if (p.id !== event.pointerId) return;
      if (event.buttons === 0) {
        end(false);
        return;
      }
      p.dx = event.clientX - p.x;
      const dy = event.clientY - p.y;
      if (!p.dragging) {
        if (Math.abs(dy) > SLOP && Math.abs(dy) >= Math.abs(p.dx)) {
          // Heading up or down: the page scrolls, the object stays.
          p.id = -1;
          unbind.current?.();
          unbind.current = null;
          return;
        }
        if (Math.abs(p.dx) <= SLOP) return;
        p.dragging = true;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // The pointer is already gone.
        }
        latest.current.onStart?.();
      }
      latest.current.onMove(p.dx);
    },
    onDragStart: (event) => event.preventDefault(),
  };
  return { props, dragged: () => moved.current };
}
