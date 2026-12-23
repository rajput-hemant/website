import { gsap } from "gsap";

import { bindDragInput, createSessionScene } from "@/lib/scene/session";

import { World } from "./world";

/*
 * The shared clock wakes on any pointer move and takes itself off the GSAP
 * ticker at once when there is nothing to draw (a demoted stage, a still),
 * but the ticker only checks whether it may sleep every `autoSleep` frames,
 * 120 by default: two seconds of empty frames after every wake. This
 * edition runs no GSAP tweens of its own, so it lets the ticker sleep on
 * the first idle frame.
 */
gsap.config({ autoSleep: 1 });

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
