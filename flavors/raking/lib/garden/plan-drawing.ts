/**
 * The stone plan drawn: the live plan's own picture, from the same stones,
 * the same raked rows and rings and the same eye, so the drawn plan and the
 * live one are one object and the hand-over between them changes texture,
 * nothing else. It is the plan's poster, its still under reduced motion and
 * without WebGL, and the picture it falls back to when the scene steps down.
 */

import { drawGarden, focusRing, type Drawing } from "./drawing";
import { lightAt } from "./light";
import { planFrame, planLight, planLightKey, planStones } from "./plan";
import type { StoneSource } from "./stones";

/** Drawing units to a screen pixel: the plan is shown some 340 to 640px across. */
const PLAN_PX = 2;

/** The light a plan is drawn under: an hour, by day or by moonlight. */
export type PlanLight = { hour: number; dark: boolean };

/**
 * The afternoon the server draws the first poster under, before the
 * visitor's own hour is known (the garden's poster is lit the same way).
 */
export const POSTER_LIGHT: PlanLight = { hour: 15.5, dark: false };

export type PlanDrawing = {
  /** The turn it is drawn from, degrees. */
  turn: number;
  /** The light it is drawn under, as `planLightKey` names it. */
  lit: string;
  /** The plan with no stone ringed. */
  drawing: Drawing;
  /** The accent ring round each stone, in the drawing's units, by stone. */
  rings: string[];
};

/**
 * The plan drawn from a turn under an hour's light: the live plan's own
 * light (the sun or the moon, turned with the plan), so the stones' shadows
 * fall as long and as far round in the drawing as they do live.
 */
export function planDrawing(
  sources: readonly StoneSource[],
  turn: number,
  lit: PlanLight = POSTER_LIGHT
): PlanDrawing {
  const frame = planFrame(turn);
  const stones = planStones(sources);
  const drawing = drawGarden(
    {
      frame,
      stones,
      pattern: "rows",
      light: planLight(lightAt(lit.hour, lit.dark).dir, turn, [0, 0, 0]),
    },
    -1,
    PLAN_PX,
    // Shown turned while the next turn is drawn, so kept whole.
    false
  );
  return {
    turn,
    lit: planLightKey(lit),
    drawing,
    rings: stones.map((s) =>
      focusRing(s, frame, drawing.width, drawing.height)
    ),
  };
}
