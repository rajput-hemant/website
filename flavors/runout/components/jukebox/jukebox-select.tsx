"use client";

import * as React from "react";
import { voices } from "@/flavors/runout/lib/sound/voices";

import { isSoundOn, playVoice } from "@/lib/sound";

/**
 * The jukebox's buttons. Each title strip's code is a button: pressing it
 * makes that strip the selection, lights it, and drops the house record
 * on the crown's turntable, which turns twice and stops (a CSS transition,
 * so nothing runs at rest). The display above names what is playing;
 * pressing the playing code again stops it. Before this loads the codes
 * are plain labels and the display keeps its place, empty.
 */
export function JukeboxSelect() {
  React.useEffect(() => {
    const box = document.querySelector<HTMLElement>(".jukebox");
    const strips = box?.querySelector<HTMLElement>(".strips");
    const display = box?.querySelector<HTMLElement>("[data-display]");
    const deck = box?.querySelector<HTMLElement>(".jukebox-45");
    if (!box || !strips || !display) return;
    const idle = display.textContent ?? "";
    let turns = 0;
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>("[data-cue]");
      const strip = button?.closest<HTMLElement>(".strip");
      if (!button || !strip) return;
      const playing = strip.hasAttribute("data-playing");
      for (const other of strips.querySelectorAll<HTMLElement>(".strip")) {
        other.removeAttribute("data-playing");
        other
          .querySelector("[data-cue]")
          ?.setAttribute("aria-pressed", "false");
      }
      if (playing) {
        box.removeAttribute("data-playing");
        display.textContent = idle;
        return;
      }
      strip.setAttribute("data-playing", "");
      button.setAttribute("aria-pressed", "true");
      box.setAttribute("data-playing", "");
      const title = strip.querySelector(".strip-title")?.textContent?.trim();
      // The lit strip carries the sentence; the display shows the code, and
      // says the sentence to a screen reader only.
      display.textContent = `Playing ${button.dataset.cue ?? ""}`;
      if (title) {
        const said = document.createElement("span");
        said.className = "sr-only";
        said.textContent = `: ${title}`;
        display.append(said);
      }
      turns += 1;
      deck?.style.setProperty("--turns", String(turns));
      if (isSoundOn()) playVoice(voices.needle);
    };
    strips.addEventListener("click", onClick);
    box.toggleAttribute("data-selectable", true);
    return () => {
      strips.removeEventListener("click", onClick);
      box.removeAttribute("data-selectable");
    };
  }, []);
  return null;
}
