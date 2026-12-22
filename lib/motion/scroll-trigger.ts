"use client";

import { ScrollTrigger } from "gsap/ScrollTrigger";

import { gsap } from "./gsap";
import { onScrollRefresh, onSmoothScrollStep } from "./scroll";

/*
 * Opt-in: import ScrollTrigger from here, never from "gsap/ScrollTrigger".
 * Registering it starts a requestAnimationFrame loop of its own that runs
 * for as long as ScrollTrigger is enabled, idle or not, so nothing loads it
 * unless an edition's scroll-driven animation needs it. Importing this
 * module registers it and keeps it in step with the shared smooth scroll:
 * each Lenis step updates it, and a route change refreshes it.
 */
gsap.registerPlugin(ScrollTrigger);
onSmoothScrollStep(() => ScrollTrigger.update());
onScrollRefresh(() => ScrollTrigger.refresh());

export { ScrollTrigger };
