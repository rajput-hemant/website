"use client";

import * as React from "react";

/**
 * Pointer handling for a drawing that is read by where it is pressed: the
 * end grain on About, the incense trail on Now. A mouse or pen reads the
 * point from the press on and follows the drag; a finger reads it only on
 * a tap or once its move is mostly sideways past 8 px, so an upright swipe
 * that starts on the drawing scrolls the page (the host is
 * `touch-action: pan-y`). The press ends on a release or a cancel heard on
 * the window, and on a move with no button held (a release lost off the
 * page). No click is swallowed; dragstart is cancelled.
 *
 * `onPoint` gets the point in the host's own box, 0 to 1 on each axis,
 * and the host, for a drawing that is laid out differently by width.
 */
export function useTrace(
  onPoint: (fx: number, fy: number, host: HTMLElement) => void
): Pick<
  React.HTMLAttributes<HTMLElement>,
  "onPointerDown" | "onPointerMove" | "onDragStart"
> {
  const press = React.useRef<{
    id: number;
    x: number;
    y: number;
    host: HTMLElement;
    tracing: boolean;
  } | null>(null);
  const unlisten = React.useRef<(() => void) | null>(null);
  const latest = React.useRef(onPoint);
  React.useEffect(() => {
    latest.current = onPoint;
  });
  React.useEffect(() => () => unlisten.current?.(), []);

  const end = () => {
    press.current = null;
    unlisten.current?.();
    unlisten.current = null;
  };
  const read = (host: HTMLElement, x: number, y: number) => {
    const box = host.getBoundingClientRect();
    if (!(box.width > 0) || !(box.height > 0)) return;
    latest.current(
      (x - box.left) / box.width,
      (y - box.top) / box.height,
      host
    );
  };

  return {
    onPointerDown: (e) => {
      if (e.button !== 0) return;
      unlisten.current?.();
      const touch = e.pointerType === "touch";
      const host = e.currentTarget;
      const p = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        host,
        tracing: !touch,
      };
      press.current = p;
      const finish = (ev: PointerEvent) => {
        if (ev.pointerId !== p.id) return;
        const dx = Math.abs(ev.clientX - p.x);
        const dy = Math.abs(ev.clientY - p.y);
        // A finger that never travelled is a tap: it reads where it lifted.
        if (ev.type === "pointerup" && !p.tracing && dx <= 8 && dy <= 8)
          read(p.host, ev.clientX, ev.clientY);
        end();
      };
      window.addEventListener("pointerup", finish);
      window.addEventListener("pointercancel", finish);
      unlisten.current = () => {
        window.removeEventListener("pointerup", finish);
        window.removeEventListener("pointercancel", finish);
      };
      if (!touch) {
        e.preventDefault();
        host.focus({ preventScroll: true });
        try {
          host.setPointerCapture(e.pointerId);
        } catch {
          // The pointer is already gone.
        }
        read(host, e.clientX, e.clientY);
      }
    },
    onPointerMove: (e) => {
      const p = press.current;
      if (!p || p.id !== e.pointerId) return;
      if (e.buttons === 0) return end();
      if (!p.tracing) {
        const dx = Math.abs(e.clientX - p.x);
        const dy = Math.abs(e.clientY - p.y);
        if (dy > 8 && dy >= dx) return end();
        if (dx <= 8 || dx <= dy) return;
        p.tracing = true;
        try {
          p.host.setPointerCapture(e.pointerId);
        } catch {
          // The pointer is already gone.
        }
      }
      read(p.host, e.clientX, e.clientY);
    },
    onDragStart: (e) => e.preventDefault(),
  };
}
