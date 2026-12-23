import type { PosterTarget } from "@/flavors/device/lib/scene/poster-target";
import { unitSound } from "@/flavors/device/lib/sound/voices";
import {
  disarm,
  hold,
  press,
  release,
  selectedHref,
  step,
  tapDisplay,
} from "@/flavors/device/lib/unit-store";

import { sceneStore } from "@/lib/scene/store";

/** CSS px a press may travel and still count as a tap. */
const TAP_TRAVEL = 6;

const isTarget = (value: string | undefined): value is PosterTarget =>
  value === "display" ||
  value === "dial" ||
  value === "prev" ||
  value === "next" ||
  value === "enter" ||
  value === "p1" ||
  value === "p2" ||
  value === "p3" ||
  value === "p4";

/**
 * The drawn unit, operated by hand while the scene is off (no WebGL, 3D
 * off, or a slow device stepped down to the poster): a tap on a key acts
 * as the key does, a tap on the dial turns it one detent, and the display
 * or the enter key opens the program. Everything goes through the same
 * store as the HTML twin. The poster does not turn, so it never offers a
 * grab; a vertical swipe stays the page's scroll.
 */
export function bindPosterInput(host: HTMLElement, poster: HTMLElement) {
  let down: { id: number; target: PosterTarget; x: number; y: number } | null =
    null;

  const at = (x: number, y: number): PosterTarget | null => {
    for (const el of document.elementsFromPoint(x, y)) {
      if (!poster.contains(el)) continue;
      const part = el.closest<SVGElement>("[data-control]");
      const value = part?.dataset.control;
      if (isTarget(value)) return value;
    }
    return null;
  };

  const end = () => {
    down = null;
    release();
  };

  const pointerdown = (e: PointerEvent) => {
    if (e.button !== 0 || down) return;
    const target = at(e.clientX, e.clientY);
    if (target !== "display") disarm();
    if (!target) return;
    if (e.pointerType !== "touch") e.preventDefault();
    down = { id: e.pointerId, target, x: e.clientX, y: e.clientY };
    if (target !== "display") hold(target);
  };

  const pointerup = (e: PointerEvent) => {
    if (!down || e.pointerId !== down.id) return;
    const { target, x, y } = down;
    end();
    const still = Math.hypot(e.clientX - x, e.clientY - y) < TAP_TRAVEL;
    if (e.type !== "pointerup" || !still) return;
    if (at(e.clientX, e.clientY) !== target) return;
    if (target === "dial") {
      step(e.shiftKey ? -1 : 1);
      unitSound("detent");
    } else if (target === "display" || target === "enter") {
      const navigate = sceneStore.getState().navigate;
      if (!navigate) return;
      // A finger's first tap on the display only wakes it (see the scene's).
      if (target === "display" && e.pointerType === "touch" && !tapDisplay()) {
        unitSound("touch");
        return;
      }
      unitSound("beep");
      navigate(selectedHref());
    } else {
      press(target);
      unitSound("key");
      release();
    }
  };

  const move = (e: PointerEvent) => {
    // Nothing held: a release we did not hear.
    if (down && e.buttons === 0) end();
    if (e.pointerType === "touch") return;
    const cursor = at(e.clientX, e.clientY) ? "pointer" : "";
    if (host.style.cursor !== cursor) host.style.cursor = cursor;
  };

  const leave = () => {
    host.style.cursor = "";
  };
  const away = (e: PointerEvent) => {
    if (!(e.target instanceof Node) || !host.contains(e.target)) disarm();
  };

  const noDrag = (e: Event) => e.preventDefault();

  host.addEventListener("pointerdown", pointerdown);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerleave", leave);
  host.addEventListener("dragstart", noDrag);
  addEventListener("pointerup", pointerup);
  // A press anywhere off the unit puts a woken display back to sleep.
  addEventListener("pointerdown", away, true);
  addEventListener("pointercancel", pointerup);
  return () => {
    host.removeEventListener("pointerdown", pointerdown);
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerleave", leave);
    host.removeEventListener("dragstart", noDrag);
    removeEventListener("pointerup", pointerup);
    removeEventListener("pointercancel", pointerup);
    removeEventListener("pointerdown", away, true);
    if (down) end();
    host.style.cursor = "";
  };
}
