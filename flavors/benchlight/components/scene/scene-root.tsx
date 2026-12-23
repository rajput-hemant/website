import { createSessionScene } from "@/lib/scene/session";

import { bindLamp } from "./pointer";
import { World } from "./world";

/**
 * The lazy scene chunk: one bench for the session, its canvas lent to
 * whichever stage is on the page and sized to it. The camera is fitted to
 * each sign by the world; the pointer over the stage is the hand lamp and
 * the switch. Glass edges want a little more density than the bench, so
 * the canvas keeps close to the screen's, capped for phones.
 */
export const { mountScene, enableTilt } = createSessionScene({
  world: () => <World />,
  camera: { fov: 28, position: [0, -4, 10] },
  dpr: { 1: 1, 2: [1, 1.75] },
  antialias: "wide",
  // An idle page runs no frame callback at all: the lamp, the switch,
  // scroll, hover, power, store and theme changes all wake the clock.
  sleepWhenIdle: true,
  bindInput: bindLamp,
});
