import { FRAMES } from "@/flavors/ringdown/lib/harmonograph/instrument";

import { createSessionScene } from "@/lib/scene/session";

import { bindProbe } from "./pointer";
import { World } from "./world";

/**
 * The lazy scene chunk: one instrument for the session, its canvas lent to
 * whichever stage is on the page and sized to it. The stage's own pointer
 * input pushes the pendulums.
 */
export const { mountScene, enableTilt } = createSessionScene({
  world: () => <World />,
  camera: {
    fov: FRAMES.wide.fov,
    position: [FRAMES.wide.eye[0], FRAMES.wide.eye[1], FRAMES.wide.eye[2]],
  },
  antialias: "always",
  bindInput: bindProbe,
});
