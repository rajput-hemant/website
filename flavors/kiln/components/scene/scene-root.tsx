import { createSessionScene } from "@/lib/scene/session";

import { bindTurn } from "./turn";
import { World } from "./world";

/**
 * The lazy scene chunk: one studio for the whole session, drawn as view 0
 * of the fixed viewport canvas over whichever stage is on the page. z-10
 * keeps it over the wall and below the header (z-20) and overlays. Input
 * is a sideways drag to turn the pot; the page always scrolls.
 */
export const { mountScene, enableTilt } = createSessionScene({
  world: () => <World />,
  camera: { fov: 10, position: [0, 0.6, 24] },
  antialias: "always",
  // An idle page runs no frame callback at all, scrolled away included.
  sleepWhenIdle: true,
  bindInput: bindTurn,
  viewport: { zIndex: 10, transitionName: "scene" },
});
