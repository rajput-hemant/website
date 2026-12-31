"use client";

import * as React from "react";
import {
  onScreen,
  plainClickWithMotion,
  RETURN_KEY,
} from "@/flavors/runout/lib/carry";

/**
 * The release's own way back carries its sleeve home to the crate. On a
 * plain click of the back link (with motion on) the sleeve that goes is the
 * stage's own, if it is mostly on screen, or else the little sleeve in the
 * link itself; either takes `ro-stage` alone, and the slug is left for the
 * crate (`crate-return.tsx`) to name the sleeve's place there. The browser's
 * Back stays a plain page change.
 */
export function CarryBack({ slug }: { slug: string }) {
  React.useEffect(() => {
    const link =
      document.querySelector<HTMLAnchorElement>("a[data-carry-back]");
    if (!link) return;
    const onClick = (event: MouseEvent) => {
      if (!plainClickWithMotion(event)) return;
      const stage = document.querySelector<HTMLElement>("[data-stage-sleeve]");
      const own = link.querySelector<HTMLElement>("[data-carry-sleeve]");
      const going = stage && onScreen(stage) ? stage : own;
      if (!going) return;
      for (const el of [stage, own]) {
        if (el) el.style.viewTransitionName = el === going ? "ro-stage" : "";
      }
      try {
        sessionStorage.setItem(RETURN_KEY, slug);
      } catch {
        // No session storage: the sleeve fades out with the page instead.
      }
    };
    link.addEventListener("click", onClick);
    return () => link.removeEventListener("click", onClick);
  }, [slug]);
  return null;
}
