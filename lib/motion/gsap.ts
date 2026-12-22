"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";

/*
 * ScrollTrigger is opt-in, in `scroll-trigger.ts`: registered, it keeps a
 * requestAnimationFrame loop running on every page, idle or not.
 * SplitText is in `split-text.ts`: it builds an Intl.Segmenter at import, and
 * the page's first Intl object pays for ICU's locale data, which would land
 * in the idle-time task that loads Lenis and the pointer effects.
 */
gsap.registerPlugin(useGSAP, CustomEase);

/* The glide and enter curves every edition names in its --ease-* tokens. */
CustomEase.create("glide", "0.16, 1, 0.3, 1");
CustomEase.create("enter", "0.23, 1, 0.32, 1");

export { CustomEase, gsap, useGSAP };

/** Whether motion is on: the preference and the OS setting, resolved on <html>. */
export function motionOn(): boolean {
  return document.documentElement.dataset.motion === "on";
}
