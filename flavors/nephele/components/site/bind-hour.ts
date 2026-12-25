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
  };
}
