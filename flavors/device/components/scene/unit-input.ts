import { unitSound } from "@/flavors/device/lib/sound/voices";
import {
  hold,
  hover,
  press,
  release,
  selectedHref,
  step,
  unitStore,
} from "@/flavors/device/lib/unit-store";

import { kick } from "@/lib/scene/clock";
import { sceneStore } from "@/lib/scene/store";

import { picker, type Target } from "./world";

/** CSS px of drag per dial detent. */
const DETENT_PX = 26;
/** Wheel delta per detent; trackpads send many small deltas. */
const WHEEL_STEP = 60;

/**
 * Pointer input over the slot, read through the world's picker: hover lifts
 * a key and ticks, pressing a key holds it down and acts on release, a drag
 * on the dial turns it one detent at a time, and the display opens the
 * selected program. Touch keeps vertical scroll: only a sideways drag on
 * the dial captures the pointer.
 */
export function bindUnitInput(host: HTMLElement) {
  let down: { id: number; target: Target; x: number; y: number } | null = null;
  let turned = 0;
  let wheel = 0;
  let over: Target | null = null;

  const at = (e: { clientX: number; clientY: number }) => {
    const r = host.getBoundingClientRect();
    return picker.pick(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -(((e.clientY - r.top) / r.height) * 2 - 1)
    );
  };

  const setOver = (target: Target | null, sound: boolean) => {
    if (target === over) return;
    over = target;
    host.style.cursor = target ? "pointer" : "";
    hover(target === "display" ? null : target);
    if (target && sound) unitSound("touch");
    kick();
  };

  const move = (e: PointerEvent) => {
    if (down && e.pointerId === down.id && down.target === "dial") {
      const dx = e.clientX - down.x;
      const dy = e.clientY - down.y;
      // Clockwise: right or up turns forward.
      const travel = Math.abs(dx) >= Math.abs(dy) ? dx : -dy;
      if (e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx) + 4) {
        return;
      }
      if (!host.hasPointerCapture(e.pointerId) && Math.abs(travel) > 4) {
        host.setPointerCapture(e.pointerId);
      }
      const detents = Math.trunc(travel / DETENT_PX);
      while (turned !== detents) {
        const dir = detents > turned ? 1 : -1;
        turned += dir;
        step(dir);
        unitSound("detent");
      }
      return;
    }
    if (e.pointerType === "touch") return;
    setOver(at(e), !down);
  };

  const pointerdown = (e: PointerEvent) => {
    if (e.button !== 0 || down) return;
    const target = at(e);
    if (!target) return;
    down = { id: e.pointerId, target, x: e.clientX, y: e.clientY };
    turned = 0;
    if (target === "dial") {
      hold("dial");
      if (e.pointerType !== "touch") e.preventDefault();
    } else if (target !== "display") {
      hold(target);
      unitSound("key");
    }
    kick();
  };

  const pointerup = (e: PointerEvent) => {
    if (!down || e.pointerId !== down.id) return;
    const { target } = down;
    down = null;
    if (host.hasPointerCapture(e.pointerId)) {
      host.releasePointerCapture(e.pointerId);
    }
    const landed = e.type === "pointerup" ? at(e) : null;
    if (target === "display") {
      if (landed === "display") open();
    } else if (target === "enter") {
      release();
      if (landed === "enter") open();
    } else if (target !== "dial" && landed === target) {
      press(target);
      release();
    } else {
      release();
    }
    kick();
  };

  const open = () => {
    const href = selectedHref();
    const navigate = sceneStore.getState().navigate;
    if (!href || !navigate) return;
    unitSound("beep");
    navigate(href);
  };

  const wheelOn = (e: WheelEvent) => {
    // Only once the pointer has moved onto the dial: a page scrolling under
    // a still pointer carries the dial past it, and must keep scrolling.
    if (over !== "dial" || at(e) !== "dial") {
      wheel = 0;
      return;
    }
    e.preventDefault();
    wheel += e.deltaY;
    while (Math.abs(wheel) >= WHEEL_STEP) {
      const dir = wheel > 0 ? 1 : -1;
      wheel -= dir * WHEEL_STEP;
      step(dir);
      unitSound("detent");
    }
  };

  const leave = () => setOver(null, false);

  host.addEventListener("pointermove", move);
  host.addEventListener("pointerdown", pointerdown);
  host.addEventListener("pointerup", pointerup);
  host.addEventListener("pointercancel", pointerup);
  host.addEventListener("pointerleave", leave);
  host.addEventListener("wheel", wheelOn, { passive: false });
  return () => {
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerdown", pointerdown);
    host.removeEventListener("pointerup", pointerup);
    host.removeEventListener("pointercancel", pointerup);
    host.removeEventListener("pointerleave", leave);
    host.removeEventListener("wheel", wheelOn);
    host.style.cursor = "";
    if (unitStore.getState().pressed) release();
    leave();
  };
}
