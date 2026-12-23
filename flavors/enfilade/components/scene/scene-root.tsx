import { kick } from "@/lib/scene/clock";
import { createSessionScene } from "@/lib/scene/session";
import { input } from "@/lib/scene/store";

import { World } from "./world";

/**
 * A fine pointer anywhere on the page leans the eye a hand's breadth: the
 * stage sits under the wall labels, so it listens on the window, not the host.
 */
function bindParallax() {
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const move = (e: PointerEvent) => {
    if (!fine.matches || e.pointerType !== "mouse") return;
    input.px = (e.clientX / innerWidth) * 2 - 1;
    input.py = -((e.clientY / innerHeight) * 2 - 1);
    input.inside = true;
    input.movedAt = performance.now();
  };
  const leave = () => {
    input.inside = false;
    input.movedAt = performance.now();
    // Leaving the window sends no pointermove, so wake the clock here: the
    // eye has to settle back to the middle.
    kick();
  };
  addEventListener("pointermove", move, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave);
  return () => {
    removeEventListener("pointermove", move);
    document.documentElement.removeEventListener("pointerleave", leave);
    leave();
  };
}

/** The lazy scene chunk: one hall for the whole session, lent to each stage. */
export const { mountScene, enableTilt } = createSessionScene({
  world: () => <World />,
  camera: { fov: 40, position: [0, 1.58, 5.2] },
  antialias: "wide",
  // An idle page runs no frame callback at all: the parallax, the walks
  // between stations, the orbit, scroll, store and theme changes wake it.
  sleepWhenIdle: true,
  bindInput: () => bindParallax(),
  // Under the page: wall labels and every section paint over the rooms.
  viewport: { zIndex: -1, transitionName: "gallery-canvas" },
});
