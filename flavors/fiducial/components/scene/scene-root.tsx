import { FRAMES } from "@/flavors/fiducial/lib/chamber/frame";

import { createSessionScene } from "@/lib/scene/session";

import { bindProbe } from "./pointer";
import { World } from "./world";

/**
 * The lazy scene chunk: one chamber for the session, its canvas lent to
 * whichever plate is on the page and sized to it. The plate's own pointer
 * input bends the field.
 */
export const { mountScene, enableTilt } = createSessionScene({
  world: () => <World />,
  camera: {
    fov: FRAMES.wide.fov,
    position: [0, 0, FRAMES.wide.distance],
  },
  antialias: "wide",
  // An idle page runs no frame callback at all: the probe, scroll, plate
  // hover, store and theme changes all wake the clock.
  sleepWhenIdle: true,
  bindInput: bindProbe,
});
