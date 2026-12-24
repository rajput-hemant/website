"use client";

import * as React from "react";
import { scrubIntent, travelAt } from "@/flavors/kiln/lib/scrub";

/**
 * Pointer handling for a native range whose own pointer input is switched
 * off (`pointer-events: none` on the input; keys and assistive tech still
 * drive it). A mouse or pen sets the value from the press on and drags it;
 * a finger sets it only once its move is mostly sideways, or on a tap, so
 * an upright swipe that starts on the range scrolls the page and leaves the
 * value alone (the host is `touch-action: pan-y`). The press ends on any
 * release, on the window too, on a cancel, on lost capture, and on a move
 * with no button held (a release lost off the page). Nothing here arms a
 * click-swallow; dragstart is cancelled.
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
  // Read along the range's own box, wherever the host sits round it.
  const read = (host: Element, clientX: number) => {
    const box = (host.querySelector("input") ?? host).getBoundingClientRect();
    latest.current(travelAt(clientX, box.left, box.width, half));
  };

  return {
    onPointerDown: (e) => {
      if (e.button !== 0) return;
      const touch = e.pointerType === "touch";
      press.current = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        scrubbing: !touch,
      };
      const off = () => end();
      window.addEventListener("pointerup", off);
      window.addEventListener("pointercancel", off);
      stop.current?.();
      stop.current = () => {
        window.removeEventListener("pointerup", off);
        window.removeEventListener("pointercancel", off);
      };
      if (!touch) {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.querySelector("input")?.focus({ preventScroll: true });
        read(e.currentTarget, e.clientX);
      }
    },
    onPointerMove: (e) => {
      const p = press.current;
      if (!p || p.id !== e.pointerId) return;
      if (e.buttons === 0) return end();
      if (!p.scrubbing) {
        const intent = scrubIntent(e.clientX - p.x, e.clientY - p.y);
        if (intent === "scroll") return end();
        if (intent === "wait") return;
        p.scrubbing = true;
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      read(e.currentTarget, e.clientX);
    },
    onPointerUp: (e) => {
      const p = press.current;
      if (!p || p.id !== e.pointerId) return end();
      const tap = scrubIntent(e.clientX - p.x, e.clientY - p.y) === "wait";
      if (p.scrubbing || tap) read(e.currentTarget, e.clientX);
      end();
    },
    onPointerCancel: () => end(),
    onLostPointerCapture: () => {
      if (press.current?.scrubbing) end();
    },
    onDragStart: (e) => e.preventDefault(),
  };
}
