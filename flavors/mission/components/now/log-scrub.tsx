"use client";

import * as React from "react";
import { setScrub } from "@/flavors/mission/lib/scrub";

/**
 * Pointing at a log entry, or focusing its link, turns the globe to that
 * month: mission time goes to the entry's `data-log-t`, and the orbits in
 * phase then light. Leaving the log rests it on today. Renders nothing.
 */
export function LogScrub({ target }: { target: string }) {
  React.useEffect(() => {
    const log = document.getElementById(target);
    if (!log) return;
    const at = (e: Event) => {
      const entry =
        e.target instanceof Element
          ? e.target.closest<HTMLElement>("[data-log-t]")
          : null;
      const t = entry ? Number(entry.dataset.logT) : NaN;
      if (Number.isFinite(t)) setScrub(t);
    };
    const rest = (e: Event) => {
      const next =
        e instanceof FocusEvent || e instanceof PointerEvent
          ? e.relatedTarget
          : null;
      if (next instanceof Node && log.contains(next)) return;
      setScrub(null);
    };
    log.addEventListener("pointerover", at);
    log.addEventListener("focusin", at);
    log.addEventListener("pointerleave", rest);
    log.addEventListener("focusout", rest);
    return () => {
      log.removeEventListener("pointerover", at);
      log.removeEventListener("focusin", at);
      log.removeEventListener("pointerleave", rest);
      log.removeEventListener("focusout", rest);
      setScrub(null);
    };
  }, [target]);
  return null;
}
