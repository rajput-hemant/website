import { createSessionScene } from "@/lib/scene/session";

import { bindPointer } from "./pointer";
import { World } from "./world";

/**
 * The lazy scene chunk: one mobile for the session, drawn as view 0 of the
 * shared fixed viewport canvas over whichever frame is on the page. z-10
 * keeps it over the wall and under the labels (z-20) and the header.
 * Pointer input is hover and click only, so the frame never holds a scroll.
 */
export const { mountScene, enableTilt } = createSessionScene({
  world: () => <World />,
  camera: { fov: 24, position: [0, 0, 20] },
  antialias: "always",
  // An idle page runs no frame callback at all: pointer, scroll, store and
  // theme changes and the page's push all wake the clock.
  sleepWhenIdle: true,
  bindInput: bindPointer,
  viewport: { zIndex: 10, transitionName: "eq-canvas" },
});
