import {
  ORBIT,
  orbit,
  ORBIT_ROUTES,
  orbitFrom,
  orbitTo,
} from "@/flavors/device/lib/scene/orbit";
import { unitSound } from "@/flavors/device/lib/sound/voices";
import {
  DETENT_PX,
  disarm,
  hold,
  hover,
  press,
  release,
  selectedHref,
  step,
  tapDisplay,
  unitStore,
} from "@/flavors/device/lib/unit-store";

import { kick, motionOn } from "@/lib/scene/clock";
import { sceneStore } from "@/lib/scene/store";

import { picker, type Target } from "./world";

/** Wheel delta per detent; trackpads send many small deltas. */
const WHEEL_STEP = 60;

/**
 * A fingertip covers more than a pixel: a tap that misses every part is
 * tried again this far round it (CSS px), nearest first, so a preset key
 * a few pixels wide on a phone still takes a thumb.
 */
const TOUCH_SLOP: readonly (readonly [number, number])[] = [
  [0, -7],
  [0, 7],
  [-7, 0],
  [7, 0],
  [-6, -6],
  [6, -6],
  [-6, 6],
  [6, 6],
  [0, -13],
  [0, 13],
  [-13, 0],
  [13, 0],
];

/**
 * Further down, where the keys sit under the display: a thumb on the
 * display's lower edge is taken for the key below it.
 */
const KEY_REACH: readonly (readonly [number, number])[] = [
  [0, 19],
  [-9, 19],
  [9, 19],
];

/** CSS px a finger may move during a tap on the display. */
const TAP_TRAVEL = 6;

/** How long the unit takes to ease home after a turn, ms. */
const HOMING_MS = 1400;

const orbitable = () => ORBIT_ROUTES.has(sceneStore.getState().route);

/**
 * Pointer input over the slot, read through the world's picker: hover lifts
 * a key and ticks, pressing a key holds it down and acts on release, a drag
 * on the dial turns it one detent at a time, and the display opens the
 * selected program. On the configurator and the teardown a drag anywhere
 * else turns the unit itself, a little: it glides on, holds a moment where
 * the hand left it, and eases back home to the page's pose. Touch keeps
 * vertical scroll: only a sideways drag on the dial or the unit captures
 * the pointer.
 */
export function bindUnitInput(host: HTMLElement) {
  let down: {
    id: number;
    target: Target;
    x: number;
    y: number;
    /** Picked where the unit rests, not where the hand left it turned. */
    home: boolean;
  } | null = null;
  let turned = 0;
  let wheel = 0;
  let over: Target | null = null;
  /** The unit's way home after a turn, pending. */
  let homeTimer: ReturnType<typeof setTimeout> | undefined;
  /** When the unit last set off home; it is still on its way for a moment. */
  let homeAt = -Infinity;
  const goHome = () => {
    homeTimer = undefined;
    if (orbit.dragging) return;
    orbitTo(0, 0);
    homeAt = performance.now();
    kick();
  };
  /** Turned by a hand, or still easing back from a turn. */
  const awayFromHome = () =>
    orbit.azimuth !== 0 ||
    orbit.elevation !== 0 ||
    performance.now() - homeAt < HOMING_MS;
  /** A hand turning the unit: where it took hold, and its last speed. */
  let spin: {
    id: number;
    x: number;
    y: number;
    touch: boolean;
    held: boolean;
    from: { azimuth: number; elevation: number };
    last: { x: number; y: number; t: number };
    vx: number;
    vy: number;
  } | null = null;

  const pickAt = (r: DOMRect, x: number, y: number, home = false) =>
    (home ? picker.pickHome : picker.pick)(
      ((x - r.left) / r.width) * 2 - 1,
      -(((y - r.top) / r.height) * 2 - 1)
    );

  const at = (
    e: {
      clientX: number;
      clientY: number;
      pointerType?: string;
    },
    home = false
  ) => {
    const r = host.getBoundingClientRect();
    const probe = (x: number, y: number) => pickAt(r, x, y, home);
    const hit = probe(e.clientX, e.clientY);
    if (e.pointerType !== "touch" || (hit && hit !== "display")) return hit;
    // A thumb on a key's edge often lands on the display just above it:
    // the keys and the dial win over the display within the slop, so the
    // control is the larger target and the display, which navigates, the
    // smaller one.
    for (const [dx, dy] of hit ? [...TOUCH_SLOP, ...KEY_REACH] : TOUCH_SLOP) {
      const near = probe(e.clientX + dx, e.clientY + dy);
      if (near && near !== "display") return near;
    }
    return hit;
  };

  const restingCursor = () => (orbitable() ? "grab" : "");

  const setOver = (target: Target | null, sound: boolean) => {
    if (target === over) return;
    over = target;
    host.style.cursor = target ? "pointer" : restingCursor();
    hover(target === "display" ? null : target);
    if (target && sound) unitSound("touch");
    kick();
  };

  const turn = (e: PointerEvent) => {
    if (!spin) return;
    const dx = e.clientX - spin.x;
    const dy = e.clientY - spin.y;
    if (!spin.held) {
      // A finger moving mostly up or down is the page's scroll.
      if (spin.touch && Math.abs(dy) > Math.abs(dx)) {
        if (Math.abs(dy) > 6) spin = null;
        return;
      }
      if (Math.hypot(dx, dy) < (spin.touch ? 8 : 4)) return;
      spin.held = true;
      orbit.dragging = true;
      host.setPointerCapture(e.pointerId);
      host.style.cursor = "grabbing";
    }
    const t = e.timeStamp;
    const dt = Math.max(1, t - spin.last.t);
    // The hand's speed, smoothed over the last few moves (px per ms).
    spin.vx = spin.vx * 0.5 + ((e.clientX - spin.last.x) / dt) * 0.5;
    spin.vy = spin.vy * 0.5 + ((e.clientY - spin.last.y) / dt) * 0.5;
    spin.last.x = e.clientX;
    spin.last.y = e.clientY;
    spin.last.t = t;
    // A finger turns only round; up and down stay the page's.
    orbitFrom(spin.from, dx, spin.touch ? 0 : dy);
    kick();
  };

  const letGo = (e: PointerEvent) => {
    if (!spin || e.pointerId !== spin.id) return false;
    const { held, touch, vx, vy, last } = spin;
    spin = null;
    if (host.hasPointerCapture(e.pointerId)) {
      host.releasePointerCapture(e.pointerId);
    }
    if (!held) return true;
    orbit.dragging = false;
    host.style.cursor = restingCursor();
    // Where the hand came to rest is not a hover: a program's row under it
    // keeps still until the pointer leaves it (see `orbit.landed`).
    orbit.landed = document.elementFromPoint(e.clientX, e.clientY);
    // A beat where the hand left it, then home.
    clearTimeout(homeTimer);
    homeTimer = setTimeout(goHome, ORBIT.homeAfterMs);
    // A flick glides on a little; a hand that stopped before letting go
    // leaves the unit where it is.
    const fresh = e.timeStamp - last.t < 80;
    if (motionOn() && fresh && e.type === "pointerup") {
      orbitTo(
        orbit.raw.azimuth - vx * ORBIT.glideMs * ORBIT.perPx,
        orbit.raw.elevation + (touch ? 0 : vy * ORBIT.glideMs * ORBIT.perPx)
      );
    }
    kick();
    return true;
  };

  const move = (e: PointerEvent) => {
    // A hand that moves with nothing held has let go somewhere we did not
    // hear: end the gesture instead of dragging on its hover.
    if ((spin || down) && e.buttons === 0) {
      pointerup(e);
      if (!spin && !down) setOver(at(e), false);
      return;
    }
    if (spin && e.pointerId === spin.id) {
      turn(e);
      return;
    }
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
    // Off the controls, a unit that turns says so.
    if (!over && !down) {
      const cursor = restingCursor();
      if (host.style.cursor !== cursor) host.style.cursor = cursor;
    }
  };

  const pointerdown = (e: PointerEvent) => {
    if (e.button !== 0 || down || spin) return;
    let target = at(e);
    let home = false;
    // A finger tapping a key just after turning the unit aims where the key
    // rests, not where the turn left it: the tap takes the key there, and
    // the unit comes straight home under it.
    if (
      e.pointerType === "touch" &&
      (!target || target === "display") &&
      orbitable() &&
      awayFromHome()
    ) {
      const rest = at(e, true);
      if (rest && rest !== "display") {
        target = rest;
        home = true;
        clearTimeout(homeTimer);
        homeTimer = undefined;
        orbitTo(0, 0);
        homeAt = performance.now();
      }
    }
    // A press anywhere but the display puts a woken display back to sleep.
    if (target !== "display") disarm();
    if (!target) {
      if (!orbitable()) return;
      clearTimeout(homeTimer);
      homeTimer = undefined;
      const touch = e.pointerType === "touch";
      // No text selection or native drag while a mouse turns the unit.
      if (!touch) e.preventDefault();
      spin = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        touch,
        held: false,
        from: { ...orbit.raw },
        last: { x: e.clientX, y: e.clientY, t: e.timeStamp },
        vx: 0,
        vy: 0,
      };
      return;
    }
    down = { id: e.pointerId, target, x: e.clientX, y: e.clientY, home };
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
    if (letGo(e)) return;
    if (!down || e.pointerId !== down.id) return;
    const { target, x, y, home } = down;
    down = null;
    if (host.hasPointerCapture(e.pointerId)) {
      host.releasePointerCapture(e.pointerId);
    }
    const landed = e.type === "pointerup" ? at(e, home) : null;
    if (target === "display") {
      // On touch only a deliberate tap counts: one that starts and ends on
      // the display and barely moves. And a finger's first tap only wakes
      // the display (it lights up); the second opens the program, so a
      // thumb that lands on the unit by chance never leaves the page.
      const touch = e.pointerType === "touch";
      const still =
        !touch || Math.hypot(e.clientX - x, e.clientY - y) < TAP_TRAVEL;
      if (landed === "display" && still) {
        if (!touch || tapDisplay()) open();
        else unitSound("touch");
      }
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

  const away = (e: PointerEvent) => {
    if (!(e.target instanceof Node) || !host.contains(e.target)) disarm();
  };

  const noDrag = (e: Event) => e.preventDefault();

  host.addEventListener("pointermove", move);
  host.addEventListener("pointerdown", pointerdown);
  // A press anywhere off the unit puts a woken display back to sleep.
  addEventListener("pointerdown", away, true);
  // On the window, so a press released off the unit still ends its gesture.
  addEventListener("pointerup", pointerup);
  addEventListener("pointercancel", pointerup);
  host.addEventListener("pointerleave", leave);
  host.addEventListener("wheel", wheelOn, { passive: false });
  host.addEventListener("dragstart", noDrag);
  host.style.userSelect = "none";
  return () => {
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerdown", pointerdown);
    removeEventListener("pointerup", pointerup);
    removeEventListener("pointercancel", pointerup);
    removeEventListener("pointerdown", away, true);
    host.removeEventListener("pointerleave", leave);
    host.removeEventListener("wheel", wheelOn);
    host.removeEventListener("dragstart", noDrag);
    host.style.userSelect = "";
    spin = null;
    orbit.dragging = false;
    orbit.landed = null;
    clearTimeout(homeTimer);
    if (unitStore.getState().pressed) release();
    leave();
    // After the leave, which restores the resting cursor: the poster that
    // takes over cannot be turned, so it must not offer a grab.
    host.style.cursor = "";
  };
}
