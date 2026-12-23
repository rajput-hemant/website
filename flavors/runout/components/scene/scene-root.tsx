import { bindDragInput, createSessionScene } from "@/lib/scene/session";

import { World } from "./world";

/**
 * The lazy scene chunk: one turntable stage for the session, drawn as view
 * 0 of the fixed viewport canvas over whichever slot is on the page. The
 * pointer only leans the stage and wakes the slow turn; there is no drag,
 * so a swipe over the record always scrolls the page.
 */
export const { mountScene, enableTilt } = createSessionScene({
  world: () => <World />,
  camera: { fov: 14, position: [0, 8, 0] },
  bindInput: (host) => bindDragInput(host, { x: [0, 0], y: [0, 0] }),
  antialias: "wide",
  sleepWhenIdle: true,
  viewport: { zIndex: 10, transitionName: "ro-stage-canvas" },
});
