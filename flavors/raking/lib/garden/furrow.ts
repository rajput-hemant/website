import { castAt } from "./hour";
import { lightAt } from "./light";

/**
 * How the rake's furrows are lit on the drawn plate: the light's heading
 * across the picture (a unit vector, x right and y down the plate, which
 * is toward the viewer on the ground) and how much relief it gives, more
 * for a low sun that rakes across the gravel than for a high one.
 */
export type FurrowLight = { x: number; y: number; relief: number };

export function furrowLight(
  hour: number,
  dark: boolean,
  out: FurrowLight = { x: 0, y: 0, relief: 0 }
): FurrowLight {
  const cast = castAt(hour, dark);
  // The light comes from opposite the shadows it casts.
  const len = Math.hypot(cast.x, cast.y);
  out.x = len > 1e-6 ? -cast.x / len : 0;
  out.y = len > 1e-6 ? -cast.y / len : -1;
  const { elevation } = lightAt(hour, dark);
  out.relief = Math.min(1, Math.max(0.3, 1.15 - elevation / 70));
  return out;
}

/**
 * Whether a stroke heading (`ax`, `ay`) that turns to (`bx`, `by`) has
 * reversed: turned back on itself by more than about 105 degrees. A rake
 * pulled back over its own work lifts and is set down again.
 */
export function reverses(ax: number, ay: number, bx: number, by: number) {
  const la = Math.hypot(ax, ay);
  const lb = Math.hypot(bx, by);
  if (la < 1e-6 || lb < 1e-6) return false;
  return (ax * bx + ay * by) / (la * lb) < -0.25;
}
