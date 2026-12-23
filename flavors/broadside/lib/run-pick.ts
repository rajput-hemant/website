/**
 * The run's choice (About): which plate of the fan stands lifted. A row
 * pointed at or focused shows its plate while it is held there; a tap or
 * a click on the fan picks a plate by where it lands and holds it lifted
 * until the next tap (the same plate again lays it back). Pure.
 */
import { fanPick } from "./scene/fan";

export type RunChoice = { held: number | null; pointed: number | null };

/** The plate shown lifted: the row in hand, else the one held. */
export const shownOf = (c: RunChoice) => c.pointed ?? c.held;

/**
 * A tap at `x` across the fan's box (0 its left edge, 1 its right): picks
 * the plate there, or lays it back if it was the one held.
 */
export function tapAt(c: RunChoice, x: number, n: number): RunChoice {
  const pick = fanPick(x * 2 - 1, n, 1);
  if (pick === null) return c;
  return { ...c, held: pick === c.held ? null : pick };
}
