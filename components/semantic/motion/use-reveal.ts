"use client";

import * as React from "react";

import {
  belowFold,
  motionOn,
  mountedByNavigation,
  observeOnce,
} from "@/lib/motion/entrance";

/** Every element child in an HTML or SVG tree carries inline style. */
const hasStyle = (el: Element): el is Element & ElementCSSInlineStyle =>
  "style" in el;

/**
 * Fades and rises an element (or, with `stagger`, its direct children) in on
 * scroll, once, when it starts below the fold. No-op otherwise. Attach `ref`.
 */
export function useReveal<T extends HTMLElement>({
  delay = 0,
  stagger,
  rise = 14,
}: {
  delay?: number | undefined;
  stagger?: number | undefined;
  /** Starting offset in px. */
  rise?: number | undefined;
} = {}) {
  const ref = React.useRef<T>(null);

  React.useLayoutEffect(() => {
    const el = ref.current;
    mountedByNavigation();
    if (!el || !motionOn() || !belowFold(el)) return;

    const targets = stagger ? Array.from(el.children).filter(hasStyle) : [el];
    for (const target of targets) {
      target.style.opacity = "0";
      target.style.translate = `0 ${rise}px`;
    }

    const clear = () => {
      for (const target of targets) {
        target.style.removeProperty("opacity");
        target.style.removeProperty("translate");
        target.style.removeProperty("transition");
      }
    };

    let timer = 0;
    const stop = observeOnce(el, () => {
      targets.forEach((target, i) => {
        const wait = delay + (stagger ?? 0) * i;
        target.style.transition = `opacity 600ms var(--ease-enter) ${wait}s, translate 600ms var(--ease-enter) ${wait}s`;
        target.style.opacity = "1";
        target.style.translate = "0 0";
      });
      const total = delay + (stagger ?? 0) * (targets.length - 1) + 0.6;
      timer = window.setTimeout(clear, total * 1000 + 50);
    });

    return () => {
      stop();
      window.clearTimeout(timer);
      clear();
    };
  }, [delay, stagger, rise]);

  return ref;
}
