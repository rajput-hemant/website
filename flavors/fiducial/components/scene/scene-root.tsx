import { FRAMES } from "@/flavors/fiducial/lib/chamber/frame";
import { gsap } from "gsap";

import { createSessionScene } from "@/lib/scene/session";

import { bindProbe } from "./pointer";
import { World } from "./world";

/*
 * The clock leaves GSAP's ticker as soon as nothing will draw, but the
 * ticker itself keeps requesting frames until its own idle check, every
 * 120 frames by default: up to two seconds of empty frames after each
 * relax or wake. In this edition nothing else rides the ticker (no
 * tweens, no smooth scroll), so it checks every few frames instead; it
 * still never sleeps while a tween or a listener is on it.
 */
gsap.config({ autoSleep: 4 });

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
