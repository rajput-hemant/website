"use client";

import * as React from "react";
import { LOUPE_PX } from "@/flavors/calibre/lib/scene/poses";
import {
  HOLD_MS,
  HOLD_SLOP,
  toPane,
  touchLoupe,
} from "@/flavors/calibre/lib/scene/touch-loupe";

import { kick } from "@/lib/scene/clock";

/** How far above a finger the loupe floats, so the finger never covers it. */
const LIFT = LOUPE_PX * 0.75;

/**
 * The loupe's brass ring and graduations, in HTML over the case's pane.
 * The magnified movement inside it is drawn by the scene (a second, narrow
 * view of the same movement); this is only its rim.
 *
 * A mouse carries it wherever it points. A finger holds it: rest a finger
 * on the movement for a moment and the loupe comes up just above it, then
 * follows the finger until it lifts. Until the hold completes nothing is
 * taken, so a swipe still scrolls the page or turns the movement; once the
 * loupe is up, that finger's moves are the loupe's alone. An idle page
 * paints nothing.
 */
export function LoupeRing() {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const ring = ref.current;
    const pane = ring?.parentElement;
    if (!ring || !pane) return;
    const live = () => pane.querySelector("[data-scene-live]") !== null;
    const slotBox = () =>
      (
        pane.querySelector<HTMLElement>("[data-scene-slot]") ?? pane
      ).getBoundingClientRect();
    const show = (x: number, y: number) => {
      const box = pane.getBoundingClientRect();
      ring.style.translate = `${(x - box.left).toFixed(1)}px ${(y - box.top).toFixed(1)}px`;
      ring.setAttribute("data-on", "");
    };
    const hide = () => ring.removeAttribute("data-on");

    // A mouse: the ring follows it; the scene reads the shared input.
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (e.buttons !== 0 || !live()) return hide();
      show(e.clientX, e.clientY);
    };

    // A finger: hold, then the loupe follows above it.
    let hold: { id: number; x: number; y: number } | null = null;
    let timer: number | undefined;
    let held = false;
    const place = (x: number, y: number) => {
      const at = toPane(x, y - LIFT, slotBox());
      touchLoupe.px = at.px;
      touchLoupe.py = at.py;
      show(x, y - LIFT);
      kick();
    };
    const release = () => {
      window.clearTimeout(timer);
      timer = undefined;
      hold = null;
      if (!held) return;
      held = false;
      touchLoupe.on = false;
      hide();
      kick();
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "touch" || hold || !live()) return;
      hold = { id: e.pointerId, x: e.clientX, y: e.clientY };
      timer = window.setTimeout(() => {
        if (!hold) return;
        held = true;
        touchLoupe.on = true;
        place(hold.x, hold.y);
        void import("@/lib/haptics").then(({ haptic }) => haptic("select"));
      }, HOLD_MS);
    };
    const touchMove = (e: PointerEvent) => {
      if (e.pointerType !== "touch" || !hold || e.pointerId !== hold.id) return;
      if (!held) {
        const far =
          Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > HOLD_SLOP;
        if (far) release();
        return;
      }
      // The loupe owns this finger: the movement must not turn under it.
      e.stopPropagation();
      place(e.clientX, e.clientY);
    };
    const end = (e: PointerEvent) => {
      if (hold && e.pointerId === hold.id) release();
    };
    // Only a held loupe stops the page scrolling; a plain swipe never does.
    const noScroll = (e: TouchEvent) => {
      if (held) e.preventDefault();
    };
    const noMenu = (e: Event) => {
      if (held || timer !== undefined) e.preventDefault();
    };

    pane.style.setProperty("-webkit-touch-callout", "none");
    pane.addEventListener("pointermove", move, { passive: true });
    pane.addEventListener("pointerleave", hide);
    pane.addEventListener("pointerdown", down, { capture: true });
    pane.addEventListener("pointermove", touchMove, { capture: true });
    pane.addEventListener("pointerup", end, { capture: true });
    pane.addEventListener("pointercancel", end, { capture: true });
    pane.addEventListener("touchmove", noScroll, { passive: false });
    pane.addEventListener("contextmenu", noMenu);
    return () => {
      release();
      pane.removeEventListener("pointermove", move);
      pane.removeEventListener("pointerleave", hide);
      pane.removeEventListener("pointerdown", down, { capture: true });
      pane.removeEventListener("pointermove", touchMove, { capture: true });
      pane.removeEventListener("pointerup", end, { capture: true });
      pane.removeEventListener("pointercancel", end, { capture: true });
      pane.removeEventListener("touchmove", noScroll);
      pane.removeEventListener("contextmenu", noMenu);
    };
  }, []);
  return (
    <span
      ref={ref}
      aria-hidden
      className="loupe-ring"
      style={{ width: LOUPE_PX, height: LOUPE_PX, margin: -LOUPE_PX / 2 }}
    />
  );
}
