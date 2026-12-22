/**
 * The fan deck's geometry, shared by its CSS (`showcase.css`, `.eb-blade`)
 * and the hand that works it. Angles are degrees clockwise from straight
 * up, about the rivet.
 */

/** The first blade's angle. */
export const FAN_START = -12;
/** The whole sweep of a fully spread fan. */
export const FAN_RANGE = 96;
/** The least and most the fan can be spread (a closed fan still shows its edges). */
export const SPREAD_MIN = 0.12;
export const SPREAD_MAX = 1;

/** Degrees between neighbouring blades at `spread`. */
export function fanStep(spread: number, count: number): number {
  return (spread * FAN_RANGE) / Math.max(1, count - 1);
}

/** Blade `index`'s angle at `spread`. */
export function bladeAngle(index: number, spread: number, count: number) {
  return FAN_START + index * fanStep(spread, count);
}

/**
 * The blade under a point `dx`, `dy` px from the rivet (y down, as the
 * screen has it), or -1 when the point is off the fan: nearer the rivet
 * than a fifth of a blade, beyond its tip, or more than half a gap (at
 * least four degrees) past the first or last blade.
 */
export function bladeAt(
  dx: number,
  dy: number,
  spread: number,
  count: number,
  length: number
): number {
  if (count < 1 || length <= 0) return -1;
  const r = Math.hypot(dx, dy);
  if (r < length * 0.2 || r > length * 1.04) return -1;
  const angle = (Math.atan2(dx, -dy) * 180) / Math.PI;
  const step = fanStep(spread, count);
  const slack = Math.max(4, step / 2);
  const last = bladeAngle(count - 1, spread, count);
  if (angle < FAN_START - slack || angle > last + slack) return -1;
  if (step <= 0) return count - 1;
  const index = Math.round((angle - FAN_START) / step);
  return Math.min(count - 1, Math.max(0, index));
}

/** The next blade for a key, or null for a key the fan does not take. */
export function bladeForKey(
  key: string,
  index: number,
  count: number
): number | null {
  if (count < 1) return null;
  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
      return Math.min(count - 1, index + 1);
    case "ArrowLeft":
    case "ArrowUp":
      return Math.max(0, index - 1);
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
}
