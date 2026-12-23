import { createSessionScene } from "@/lib/scene/session";

import { World } from "./world";

/**
 * The lazy scene chunk: one sheet for the whole session, drawn as view 0 of
 * the fixed viewport canvas over whichever slot is on the page. z-10 keeps it
 * over the page's text and below the header (z-30), the trim marks and the
 * cursor. Pointer input is hover only: the sheet leans toward it.
 */
export const { mountScene, enableTilt } = createSessionScene({
  world: () => <World />,
  camera: { fov: 30, position: [0, 0, 4.4] },
  drag: { x: [0, 0], y: [0, 0] },
  // An idle page runs no frame callback at all: scroll, hover, the
  // travelling plate's drift, fonts, store and theme changes wake the clock.
  sleepWhenIdle: true,
  viewport: { zIndex: 10, transitionName: "scene-canvas" },
});
