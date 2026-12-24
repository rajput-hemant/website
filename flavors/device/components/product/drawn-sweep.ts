import type { Levels } from "@/flavors/device/lib/product";
import { faderTravel } from "@/flavors/device/lib/scene/drawing";
import {
  posterPoses,
  type PosterView,
} from "@/flavors/device/lib/scene/poster-views";

/** As the live unit's motor test: to the top stop, the bottom, then home. */
const SWEEP_MS = 520;

const isPosterView = (view: string | undefined): view is PosterView =>
  view === "front" || view === "board" || view === "underside";

/**
 * The drawn unit's motor test, for when the 3D unit is not live: each drawn
 * fader cap slides to its top stop, down to the bottom and back to the
 * program's level, by a web animation of its translate, so nothing runs
 * once it lands. With motion off each cap steps to each stop and holds
 * there, so the test still reads without movement. Returns false when no
 * drawing is in view (the live scene runs its own test).
 */
export function sweepDrawnFaders(
  stage: Element,
  levels: Levels,
  smooth: boolean
): boolean {
  if (stage.querySelector("[data-scene-live]")) return false;
  let ran = false;
  for (const svg of stage.querySelectorAll<SVGSVGElement>(
    "[data-scene-poster] > svg[data-poster-view]"
  )) {
    const view = svg.dataset.posterView;
    const group = svg.querySelector("[data-poster-faders]");
    if (!group || !isPosterView(view) || view === "underside") continue;
    const travel = faderTravel(posterPoses[view], levels);
    const easing = smooth ? "cubic-bezier(0.45, 0, 0.25, 1)" : "step-end";
    Array.from(group.children).forEach((cap, i) => {
      const t = travel[i];
      if (!t) return;
      const top = `${t.top.x}px ${t.top.y}px`;
      const bottom = `${t.bottom.x}px ${t.bottom.y}px`;
      for (const run of cap.getAnimations()) run.cancel();
      // Each leg eases on its own; with motion off each stop is a step.
      cap.animate(
        [
          { translate: "0px 0px", easing },
          { translate: top, offset: 0.25, easing },
          { translate: top, offset: 0.4, easing },
          { translate: bottom, offset: 0.65, easing },
          { translate: bottom, offset: 0.8, easing },
          { translate: "0px 0px" },
        ],
        { duration: SWEEP_MS * 3 }
      );
      ran = true;
    });
  }
  return ran;
}
