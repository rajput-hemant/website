import { bindDragInput, createSessionScene } from "@/lib/scene/session";

import { World } from "./world";

/**
 * The lazy scene chunk: one bell jar for the whole session, drawn as view 0
 * of the fixed viewport canvas over whichever sheet is on the page. z-10
 * keeps it over the paper and below the header (z-20) and overlays. Input is
 * hover only (no drag), so the page always scrolls.
 */
export const { mountScene, enableTilt } = createSessionScene({
  world: () => <World />,
  camera: { fov: 18, position: [0, 0, 14] },
  antialias: "always",
  bindInput: (host) => bindDragInput(host, { x: [0, 0], y: [0, 0] }),
  viewport: { zIndex: 10, transitionName: "scene" },
});
