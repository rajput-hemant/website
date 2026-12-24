"use client";

import * as React from "react";
import { voices } from "@/flavors/runout/lib/sound/voices";

import { isSoundOn, playVoice } from "@/lib/sound";

/**
 * Cuts a take on the lathe. A take's button puts its lacquer on (its
 * grooves and label become current), sets where the cut ends, and marks
 * the lathe `data-cutting`, which runs the CSS cut: the head rides in, the
 * blank shrinks behind it, the label turns, the head lifts back to its
 * rest. When the blank's animation ends the mark comes off, so nothing
 * runs at rest. With motion off there is no
 * animation: the take is cut at once. The buttons show once this loads.
 */
export function LatheCut() {
  React.useEffect(() => {
    const lathe = document.querySelector<HTMLElement>(".lathe");
    const status = lathe?.querySelector<HTMLElement>("[data-lathe-status]");
    if (!lathe || !status) return;
    const finish = () => {
      if (!lathe.hasAttribute("data-cutting")) return;
      lathe.removeAttribute("data-cutting");
      status.textContent = lathe.dataset.line ?? "";
    };
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>("[data-cut]");
      if (!button) return;
      const index = button.dataset.cut ?? "0";
      let take: HTMLElement | null = null;
      for (const group of lathe.querySelectorAll<HTMLElement>(
        ".lathe-take, .lathe-line"
      )) {
        const on = group.dataset.take === index;
        group.toggleAttribute("data-current", on);
        if (on && group.dataset.end) take = group;
      }
      if (take) {
        lathe.style.setProperty("--lathe-end", take.dataset.end ?? "1");
        lathe.style.setProperty("--lathe-run", `${take.dataset.run ?? 0}px`);
      }
      lathe.dataset.take = index;
      lathe.dataset.line = button.dataset.line ?? "";
      if (document.documentElement.dataset.motion !== "on") {
        lathe.removeAttribute("data-cutting");
        status.textContent = lathe.dataset.line;
        return;
      }
      // Start the cut over, even mid-cut: off, one layout, on again.
      lathe.removeAttribute("data-cutting");
      void lathe.offsetWidth;
      lathe.toggleAttribute("data-cutting", true);
      status.textContent = button.dataset.cuttingLine ?? "";
      if (isSoundOn()) playVoice(voices.needle);
    };
    const onEnd = (event: AnimationEvent) => {
      if (event.animationName === "lathe-blank") finish();
    };
    // A cut cancelled by a restart has a new one running; only motion
    // turned off mid-cut leaves the mark with nothing to end it.
    const onCancel = (event: AnimationEvent) => {
      if (
        event.animationName === "lathe-blank" &&
        document.documentElement.dataset.motion !== "on"
      ) {
        finish();
      }
    };
    lathe.addEventListener("click", onClick);
    lathe.addEventListener("animationend", onEnd);
    lathe.addEventListener("animationcancel", onCancel);
    lathe.toggleAttribute("data-ready", true);
    return () => {
      lathe.removeEventListener("click", onClick);
      lathe.removeEventListener("animationend", onEnd);
      lathe.removeEventListener("animationcancel", onCancel);
      lathe.removeAttribute("data-ready");
      lathe.removeAttribute("data-cutting");
    };
  }, []);
  return null;
}
