import { createSessionScene } from "@/lib/scene/session";

import { bindWind } from "./pointer";
import { World } from "./world";

/**
 * The lazy scene chunk: one sky for the session, its canvas lent to
 * whichever stage is on the page and sized to it. The clouds are drawn in
 * the stage's own frame (no camera moves them), and the pointer over the
 * stage is the wind. Clouds are soft, so the canvas runs a little under
 * the screen's density.
 */
export const { mountScene, enableTilt } = createSessionScene({
  world: () => <World />,
  camera: { fov: 30, position: [0, 0, 5] },
  dpr: { 1: 0.8, 2: [1, 1.25] },
  // An idle page runs no frame callback at all: the wind, scroll and the
  // climb, gusts, hover, store and theme changes all wake the clock.
  sleepWhenIdle: true,
  bindInput: bindWind,
});
