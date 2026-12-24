"use client";

import * as React from "react";
import { scrubIntent, shareAt } from "@/flavors/broadside/lib/scrub";

/**
 * Pointer handling for a strip that drives a native range whose own pointer
 * input is switched off (`pointer-events: none` on the input once bound;
 * keys and assistive tech still drive it). A mouse or pen sets the value
 * from the press on and drags it; a finger sets it only once its move is
 * mostly sideways past 8px, or on a tap, so an upright swipe that starts on
 * the strip scrolls the page and leaves the value alone (the host is
 * `touch-action: pan-y`). The press ends on any release, on the window too,
 * on a cancel, on lost capture, and on a move with no button held (a
 * release lost off the page). Nothing arms a click-swallow; dragstart is
 * cancelled.
 */
export function useScrub(
  onShare: (share: number) => void
): React.HTMLAttributes<HTMLElement> {
  const press = React.useRef<{
    id: number;
    x: number;
    y: number;
    scrubbing: boolean;
  } | null>(null);
  const stop = React.useRef<(() => void) | null>(null);
  const latest = React.useRef(onShare);
  React.useEffect(() => {
    latest.current = onShare;
  });
  React.useEffect(() => () => stop.current?.(), []);

  const held = React.useRef<Element | null>(null);

  // `data-scrubbing` tells the edition's cursor to stand aside.
  const hold = (host: Element) => {
    host.setAttribute("data-scrubbing", "");
    held.current = host;
  };
  const end = () => {
    held.current?.removeAttribute("data-scrubbing");
    held.current = null;
    press.current = null;
    stop.current?.();
    stop.current = null;
  };
  const read = (host: Element, clientX: number) => {
    const box = host.getBoundingClientRect();
    latest.current(shareAt(clientX, box.left, box.width));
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
        hold(e.currentTarget);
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
        hold(e.currentTarget);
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
