import { createSessionScene } from "@/lib/scene/session";
import { input } from "@/lib/scene/store";

import { World } from "./world";

/**
 * Pointer over the plate, for the parallax only: no drag, no capture and no
 * touch handling, so the page always scrolls under a finger.
 */
function bindParallax(host: HTMLElement) {
  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const r = host.getBoundingClientRect();
    input.px = Math.max(
      -1,
      Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)
    );
    input.py = Math.max(
      -1,
      Math.min(1, -(((e.clientY - r.top) / r.height) * 2 - 1))
    );
    input.inside = true;
    input.movedAt = performance.now();
  };
  const leave = () => {
    input.inside = false;
    input.movedAt = performance.now();
  };
  host.addEventListener("pointermove", move, { passive: true });
  host.addEventListener("pointerleave", leave);
  return () => {
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerleave", leave);
    leave();
  };
}

/**
 * The lazy scene chunk: one sky for the whole session, view 0 of the fixed
 * viewport canvas, drawn over whichever plate is on the page. z-10 keeps it
 * over the page and under the header (z-20) and overlays.
 */
export const { mountScene, enableTilt } = createSessionScene({
  world: () => <World />,
  camera: { fov: 46, position: [0, 0, 0] },
  bindInput: bindParallax,
  // At rest the sky draws nothing, so the clock leaves the ticker too.
  sleepWhenIdle: true,
  viewport: { zIndex: 10, transitionName: "almanac-sky-canvas" },
});
