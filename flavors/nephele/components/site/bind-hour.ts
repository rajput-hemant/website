import {
  observation,
  observerSnapshot,
  subscribeObserver,
} from "@/flavors/nephele/lib/atlas/observer";
import { hourOf } from "@/flavors/nephele/lib/hour";

/**
 * Binds the station's hour: from the visitor's clock and the theme (day
 * or night) it sets how warm the low sun is on the root, which the
 * instruments' lamps, beams and paper take, and fills each instrument's
 * "read at" note. Paper always carries the day (print resolves to the
 * day's colours), so the printed note is the day's at the same hour. It
 * sets where the light stands (`--nf-hour-bearing`, `--nf-hour-day`) and
 * whether it is the sun or the moon (`data-nf-hour`), and writes the clock
 * on each instrument's face (`data-hour-clock`). It
 * follows the minute and the theme through the observer's store, which
 * keeps no frame loop. Returns the clean-up.
 */
export function bindHour(root: HTMLElement): () => void {
  const write = () => {
    const snap = observerSnapshot();
    const seen = observation(snap);
    const now = hourOf(seen.clock, seen.night);
    const day = hourOf(seen.clock, false);
    root.style.setProperty("--nf-hour-warm", String(now.warm));
    // Where the light stands, for the board's sun and the chamber's lamp.
    root.style.setProperty("--nf-hour-bearing", `${now.bearing}deg`);
    // Today's hours of light gone by, from the clock (the sunshine card's day).
    root.style.setProperty("--nf-hour-day", String(day.day));
    root.setAttribute("data-nf-hour", seen.night ? "night" : "day");
    for (const clock of document.querySelectorAll("[data-hour-clock]"))
      clock.textContent = seen.clock;
    for (const note of document.querySelectorAll<HTMLElement>(
      "[data-hour-note]"
    )) {
      const screen = note.querySelector<HTMLElement>("[data-hour-screen]");
      const paper = note.querySelector<HTMLElement>("[data-hour-paper]");
      if (screen) screen.textContent = now.line;
      if (paper) paper.textContent = day.line;
    }
  };
  write();
  const off = subscribeObserver(write);
  return () => {
    off();
    root.style.removeProperty("--nf-hour-warm");
    root.style.removeProperty("--nf-hour-bearing");
    root.style.removeProperty("--nf-hour-day");
    root.removeAttribute("data-nf-hour");
  };
}
