"use client";

import * as React from "react";
import { voices } from "@/flavors/runout/lib/sound/voices";

import { isSoundOn, playVoice } from "@/lib/sound";

/**
 * The jukebox's buttons. Each title strip's code is a button: pressing it
 * makes that strip the selection and lights it, and the mechanism plays
 * it: its 45 leaves the magazine, drops from where it stood onto the
 * deck, the arm swings over and the record turns twice and stops. All of
 * that is CSS keyed to marks set here (`data-playing`, the slot that is
 * out, where it stood as `--from-x` and `--from-y`), so nothing runs at
 * rest, and with motion off the record is simply on the deck. The display
 * above names what is playing; pressing the playing code again lifts the
 * arm and puts the record back. Before this loads the codes are plain
 * labels and the display keeps its place, empty.
 */
export function JukeboxSelect() {
  React.useEffect(() => {
    const box = document.querySelector<HTMLElement>(".jukebox");
    const strips = box?.querySelector<HTMLElement>(".strips");
    const display = box?.querySelector<HTMLElement>("[data-display]");
    const mech = box?.querySelector<HTMLElement>(".jukebox-mech");
    const deck = box?.querySelector<HTMLElement>(".jukebox-45");
    const platter = box?.querySelector<HTMLElement>(".mech-platter");
    const slots = Array.from(
      box?.querySelectorAll<HTMLElement>(".mech-slot[data-slot]") ?? []
    );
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
      for (const slot of slots) slot.removeAttribute("data-out");
      if (playing) {
        box.removeAttribute("data-playing");
        mech?.removeAttribute("data-playing");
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
      // The 45 drops from where it stood in the magazine.
      const index = Array.from(
        strips.querySelectorAll<HTMLElement>(".strip")
      ).indexOf(strip);
      const slot = slots[index];
      if (mech && platter && slot) {
        const from = slot.getBoundingClientRect();
        const to = platter.getBoundingClientRect();
        mech.style.setProperty(
          "--from-x",
          `${Math.round(from.left + from.width / 2 - (to.left + to.width / 2))}px`
        );
        mech.style.setProperty(
          "--from-y",
          `${Math.round(from.top + from.height / 2 - (to.top + to.height / 2))}px`
        );
        slot.setAttribute("data-out", "");
        // A new selection drops anew, even over one still settling.
        mech.removeAttribute("data-playing");
        void mech.offsetWidth;
        mech.setAttribute("data-playing", "");
      }
      turns += 1;
      deck?.style.setProperty("--turns", String(turns));
      if (isSoundOn()) playVoice(voices.needle);
    };
    // A record's code on the machine presses its strip's button.
    const onMech = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const slot = event.target.closest<HTMLElement>(".mech-slot[data-slot]");
      const index = slots.indexOf(slot ?? document.createElement("span"));
      strips.querySelectorAll<HTMLElement>("[data-cue]")[index]?.click();
    };
    strips.addEventListener("click", onClick);
    mech?.addEventListener("click", onMech);
    box.toggleAttribute("data-selectable", true);
    return () => {
      strips.removeEventListener("click", onClick);
      mech?.removeEventListener("click", onMech);
      box.removeAttribute("data-selectable");
    };
  }, []);
  return null;
}
