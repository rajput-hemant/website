import { createSessionScene } from "@/lib/scene/session";

import { bindStylus } from "./pointer";
import { World } from "./world";

/**
 * The lazy scene chunk: one bath for the session, its canvas lent to
 * whichever stage is on the page and sized to it. The bath is drawn in the
 * stage's own frame (no camera moves it), and the pointer over the stage
 * is the stylus. The dye is a flat field with fine veins, so the canvas
 * keeps close to the screen's density, capped for phones.
 */
export const { mountScene, enableTilt } = createSessionScene({
  world: () => <World />,
  camera: { fov: 30, position: [0, 0, 5] },
  // A phone's stage is small: at the screen's density up to 1.25 its
  // rings stay rings (at 0.85 they broke into blocks).
  dpr: { 1: [1, 1.25], 2: [1, 1.5] },
  // An idle page runs no frame callback at all: the stylus, scroll, the
  // rack, the fan, the recipe, store and theme changes all wake the clock.
  sleepWhenIdle: true,
  bindInput: bindStylus,
});
