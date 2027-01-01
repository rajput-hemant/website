/**
 * The stone plan drawn: the live plan's own picture, from the same stones,
 * the same raked rows and rings and the same eye, so the drawn plan and the
 * live one are one object and the hand-over between them changes texture,
 * nothing else. It is the plan's poster, its still under reduced motion and
 * without WebGL, and the picture it falls back to when the scene steps down.
 */

import { drawGarden, focusRing, type Drawing } from "./drawing";
import { lightAt } from "./light";
import { planFrame, planLight, planStones } from "./plan";
import type { StoneSource } from "./stones";

/** Drawing units to a screen pixel: the plan is shown some 340 to 640px across. */
const PLAN_PX = 2;

export type PlanDrawing = {
  /** The turn it is drawn from, degrees. */
  turn: number;
  /** The plan with no stone ringed. */
  drawing: Drawing;
  /** The accent ring round each stone, in the drawing's units, by stone. */
  rings: string[];
};

/** The afternoon the drawn garden is lit by, as the garden's poster is. */
const AFTERNOON = lightAt(15.5, false).dir;

export function planDrawing(
  sources: readonly StoneSource[],
  turn: number
): PlanDrawing {
  const frame = planFrame(turn);
  const stones = planStones(sources);
  const drawing = drawGarden(
    {
      frame,
      stones,
      pattern: "rows",
      light: planLight(AFTERNOON, turn, [0, 0, 0]),
    },
    -1,
    PLAN_PX,
    // Shown turned while the next turn is drawn, so kept whole.
    false
  );
  return {
    turn,
    drawing,
    rings: stones.map((s) =>
      focusRing(s, frame, drawing.width, drawing.height)
    ),
  };
}
