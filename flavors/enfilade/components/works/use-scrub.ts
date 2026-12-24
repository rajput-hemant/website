"use client";

import * as React from "react";
import { SLOP } from "@/flavors/enfilade/components/wall/use-side-drag";
import { travelAt } from "@/flavors/enfilade/lib/objects";

/**
 * Pointer handling for a native range whose own pointer input is off
 * (`pointer-events: none` on the input; keys and assistive tech still
 * drive it), so it never jumps to a finger. A mouse or pen sets the value
 * from the press and drags it; a finger sets it only on a tap or once its
 * move is mostly sideways past 8 px, so an upright swipe that starts on
 * the range scrolls the page (the host is `touch-action: pan-y`). The
 * press ends on any release, on the window too, on a cancel and on a move
 * with no button held. No click is swallowed; dragstart is cancelled.
 */
export function useScrub(
  onTravel: (share: number) => void,
  half: number
): React.HTMLAttributes<HTMLElement> {
  const press = React.useRef<{
    id: number;
    x: number;
    y: number;
    scrubbing: boolean;
  } | null>(null);
  const stop = React.useRef<(() => void) | null>(null);
  const latest = React.useRef(onTravel);
  React.useEffect(() => {
    latest.current = onTravel;
  });
  React.useEffect(() => () => stop.current?.(), []);

  const end = () => {
    press.current = null;
    stop.current?.();
    stop.current = null;
  };
  const read = (host: Element, clientX: number) => {
    const box = (host.querySelector("input") ?? host).getBoundingClientRect();
    latest.current(travelAt(clientX, box.left, box.width, half));
  };
  const capture = (el: Element, id: number) => {
    try {
      el.setPointerCapture(id);
    } catch {
      // The pointer is already gone.
    }
  };

  return {
    onPointerDown: (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const touch = e.pointerType === "touch";
      press.current = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        scrubbing: !touch,
      };
      const off = (ev: PointerEvent) => {
        if (ev.pointerId === press.current?.id) end();
      };
      stop.current?.();
      window.addEventListener("pointerup", off);
      window.addEventListener("pointercancel", off);
      stop.current = () => {
        window.removeEventListener("pointerup", off);
        window.removeEventListener("pointercancel", off);
      };
      if (!touch) {
        e.preventDefault();
        capture(e.currentTarget, e.pointerId);
        e.currentTarget.querySelector("input")?.focus({ preventScroll: true });
        read(e.currentTarget, e.clientX);
      }
    },
    onPointerMove: (e) => {
      const p = press.current;
      if (!p || p.id !== e.pointerId) return;
      if (e.buttons === 0) return end();
      if (!p.scrubbing) {
        const dx = Math.abs(e.clientX - p.x);
        const dy = Math.abs(e.clientY - p.y);
        if (dy > SLOP && dy >= dx) return end();
        if (dx <= SLOP) return;
        p.scrubbing = true;
        capture(e.currentTarget, e.pointerId);
      }
      read(e.currentTarget, e.clientX);
    },
    onPointerUp: (e) => {
      const p = press.current;
      if (!p || p.id !== e.pointerId) return end();
      const tap =
        Math.abs(e.clientX - p.x) <= SLOP && Math.abs(e.clientY - p.y) <= SLOP;
      if (p.scrubbing || tap) read(e.currentTarget, e.clientX);
      end();
    },
    onPointerCancel: () => end(),
    onDragStart: (e) => e.preventDefault(),
  };
}
