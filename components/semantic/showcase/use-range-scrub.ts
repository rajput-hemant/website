"use client";

import * as React from "react";

/**
 * What a finger's move so far means on a scrubbed range: past `slop` and
 * mostly sideways it scrubs, past `slop` and mostly upright it is the page
 * scrolling (the range lets it go), otherwise it is still too soon to say.
 */
export function scrubIntent(
  dx: number,
  dy: number,
  slop = 8
): "wait" | "scrub" | "scroll" {
  const x = Math.abs(dx);
  const y = Math.abs(dy);
  if (y > slop && y >= x) return "scroll";
  if (x > slop && x > y) return "scrub";
  return "wait";
}

/**
 * Where `clientX` falls along a track, 0 to 1. `half` is a native range's
 * thumb half width: its value runs between the thumb's centres at each end.
 */
export function travelAt(
  clientX: number,
  left: number,
  width: number,
  half = 0
): number {
  const span = width - 2 * half;
  if (!(span > 0)) return 0;
  return Math.min(1, Math.max(0, (clientX - left - half) / span));
}

/** A share of the travel as a value of the range, on its steps. */
export function valueAt(
  share: number,
  min: number,
  max: number,
  step = 1
): number {
  const raw = min + share * (max - min);
  const stepped = step > 0 ? min + Math.round((raw - min) / step) * step : raw;
  const clamped = Math.min(max, Math.max(min, stepped));
  // Drops float noise such as 0.30000000000000004 without a string round trip.
  return Math.round(clamped * 1e9) / 1e9;
}

export type RangeScrubOptions = {
  /** Called with the share of the travel (0 to 1) under the pointer. */
  onScrub: (share: number) => void;
  /** A native range's thumb half width in px; 0 for a plain track. 8 by default. */
  half?: number | undefined;
  /**
   * What a mouse or pen does: `press` (default) sets the value from the
   * press on and drags it; `skip` leaves mouse and pen to the host's own
   * handlers (a hover scrub, say), so only a finger is handled here.
   */
  fine?: "press" | "skip" | undefined;
};

/**
 * Pointer handling for a range whose own pointer input is switched off: a
 * native `<input type="range">` with `pointer-events: none` inside the host
 * (keys and assistive tech still drive it), or a drawn slider. Spread the
 * returned handlers on the host and give it `touch-action: pan-y`.
 *
 * A finger acts only on a tap or once its move is past 8px and mostly
 * sideways, so an upright swipe that starts on the range scrolls the page
 * and leaves the value alone. A mouse or pen sets the value from the press
 * on and drags it. The press ends on a release or cancel, on the window
 * too, on lost capture, and on a move with no button held (a release lost
 * off the page). While it lasts the page selects no text; dragstart is
 * cancelled; no click is ever swallowed. The track is the host's range
 * input when it has one, else the host itself.
 */
export function useRangeScrub({
  onScrub,
  half = 8,
  fine = "press",
}: RangeScrubOptions): Pick<
  React.DOMAttributes<Element>,
  | "onPointerDown"
  | "onPointerMove"
  | "onPointerUp"
  | "onPointerCancel"
  | "onLostPointerCapture"
  | "onDragStart"
> {
  const press = React.useRef<{
    id: number;
    x: number;
    y: number;
    scrubbing: boolean;
  } | null>(null);
  const stop = React.useRef<(() => void) | null>(null);
  const latest = React.useRef(onScrub);
  React.useEffect(() => {
    latest.current = onScrub;
  });
  React.useEffect(() => () => stop.current?.(), []);

  const end = () => {
    press.current = null;
    stop.current?.();
    stop.current = null;
  };
  const read = (host: Element, clientX: number) => {
    const box = (
      host.querySelector('input[type="range"]') ?? host
    ).getBoundingClientRect();
    latest.current(travelAt(clientX, box.left, box.width, half));
  };
  const capture = (el: Element, pointerId: number) => {
    try {
      el.setPointerCapture(pointerId);
    } catch {
      // The pointer is already gone; the window listeners still end the press.
    }
  };
  const handles = (pointerType: string) =>
    fine === "press" || pointerType === "touch";

  return {
    onPointerDown: (e) => {
      if (e.button !== 0 || !handles(e.pointerType)) return;
      const touch = e.pointerType === "touch";
      press.current = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        scrubbing: !touch,
      };
      const root = document.documentElement;
      const select = root.style.userSelect;
      const webkitSelect = root.style.webkitUserSelect;
      root.style.userSelect = "none";
      root.style.webkitUserSelect = "none";
      const off = () => end();
      window.addEventListener("pointerup", off);
      window.addEventListener("pointercancel", off);
      stop.current?.();
      stop.current = () => {
        window.removeEventListener("pointerup", off);
        window.removeEventListener("pointercancel", off);
        root.style.userSelect = select;
        root.style.webkitUserSelect = webkitSelect;
      };
      if (!touch) {
        e.preventDefault();
        capture(e.currentTarget, e.pointerId);
        const input = e.currentTarget.querySelector('input[type="range"]');
        if (input instanceof HTMLElement) input.focus({ preventScroll: true });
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
        capture(e.currentTarget, e.pointerId);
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
