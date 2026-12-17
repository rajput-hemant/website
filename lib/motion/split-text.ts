"use client";

import { SplitText } from "gsap/SplitText";

import { gsap } from "./gsap";

gsap.registerPlugin(SplitText);

/** gsap with SplitText registered, for the heading reveals that load it on demand. */
export { gsap, SplitText };
