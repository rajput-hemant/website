import { gsap } from "gsap";

import { kick } from "@/lib/scene/clock";
import {
  bindDragInput,
  createSessionScene,
  type DragBounds,
} from "@/lib/scene/session";

import { World } from "./world";

/*
 * The clock leaves GSAP's ticker as soon as nothing will draw, but the
 * ticker keeps requesting frames until its own idle check, every 120
 * frames by default: up to two seconds of empty frames after each settle.
 * It checks every few frames instead. It still never sleeps while a tween
 * runs or anything else (the sleeping smooth scroll) rides it.
 */
gsap.config({ autoSleep: 4 });

/** Hover only: the sheet leans toward the pointer and never drags. */
const HOVER: DragBounds = { x: [0, 0], y: [0, 0] };

/**
 * The shared hover input, plus a kick when the pointer leaves the slot:
 * leaving the window from the sheet sends no pointermove to wake the
 * sleeping clock, and the sheet has to settle back.
 */
function bindHover(host: HTMLElement) {
  const off = bindDragInput(host, HOVER);
  const leave = () => kick();
  host.addEventListener("pointerleave", leave);
  return () => {
    host.removeEventListener("pointerleave", leave);
    off();
  };
}

/**
 * The lazy scene chunk: one sheet for the whole session, drawn as view 0 of
 * the fixed viewport canvas over whichever slot is on the page. z-10 keeps it
 * over the page's text and below the header (z-30), the trim marks and the
 * cursor. Pointer input is hover only: the sheet leans toward it.
 */
export const { mountScene, enableTilt } = createSessionScene({
  world: () => <World />,
  camera: { fov: 30, position: [0, 0, 4.4] },
  bindInput: bindHover,
  // An idle page runs no frame callback at all: scroll, hover, the
  // travelling plate's drift, fonts, store and theme changes wake the clock.
  sleepWhenIdle: true,
  viewport: { zIndex: 10, transitionName: "scene-canvas" },
});
