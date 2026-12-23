import { kick } from "@/lib/scene/clock";
import { bindDragInput, createSessionScene } from "@/lib/scene/session";

import { World } from "./world";

/**
 * Hover only, plus a kick when the pointer leaves the sheet: leaving the
 * window from it sends no pointermove to wake the sleeping clock, and the
 * plant has to stop following the pointer.
 */
function bindHover(host: HTMLElement) {
  const off = bindDragInput(host, { x: [0, 0], y: [0, 0] });
  const leave = () => kick();
  host.addEventListener("pointerleave", leave);
  return () => {
    host.removeEventListener("pointerleave", leave);
    off();
  };
}

/**
 * The lazy scene chunk: one bell jar for the whole session, drawn as view 0
 * of the fixed viewport canvas over whichever sheet is on the page. z-10
 * keeps it over the paper and below the header (z-20) and overlays. Input is
 * hover only (no drag), so the page always scrolls.
 */
export const { mountScene, enableTilt } = createSessionScene({
  world: () => <World />,
  camera: { fov: 18, position: [0, 0, 14] },
  antialias: "always",
  // An idle page runs no frame callback at all: hover, scroll, sowing, the
  // sheet's lens, the bed, store and theme changes all wake the clock.
  sleepWhenIdle: true,
  bindInput: bindHover,
  viewport: { zIndex: 10, transitionName: "scene" },
});
