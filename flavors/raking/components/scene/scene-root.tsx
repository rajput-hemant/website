import { createSessionScene } from "@/lib/scene/session";

import { bindRake } from "./pointer";
import { World } from "./world";

/**
 * The lazy scene chunk: one garden for the session, its canvas lent to
 * whichever plate is on the page and sized to it. The plate's own pointer
 * input is the rake.
 */
export const { mountScene, enableTilt } = createSessionScene({
  world: () => <World />,
  camera: { fov: 19, position: [0, 1.32, 6.4] },
  antialias: "wide",
  // An idle page runs no frame callback at all: the rake, scroll, the key
  // rows' hover, the hour and the theme all wake the clock.
  sleepWhenIdle: true,
  bindInput: bindRake,
});
