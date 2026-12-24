/**
 * The horizon under the plate when the reader steps outside: a compass
 * tape for the way the reader faces. The plate's figure is read as it
 * transits, due south; turning the dome east or west turns the reader the
 * same way along the horizon. Marks are set by the chart's own gnomonic
 * projection, so a mark stands under the sky it names. Pure.
 */

import { PLATE_ASPECT } from "./plate";

export type CompassMark = {
  /** Azimuth, degrees from north through east. */
  az: number;
  /** Across the tape, 0 (left edge) to 1 (right edge). */
  x: number;
  /** The point's letters on the eight principal points, else empty. */
  label: string;
};

const POINTS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const RAD = Math.PI / 180;

/** The azimuth the reader faces for a dome turned `lookRa` degrees east. */
export const facingFor = (lookRa: number) =>
  (((180 - lookRa) % 360) + 360) % 360;

/** Degrees from `a` to `b` the short way, -180 to 180. */
const delta = (a: number, b: number) => ((((b - a) % 360) + 540) % 360) - 180;

/**
 * The marks every `step` degrees that fall on a tape as wide as a view of
 * vertical field `fov` and `aspect`, facing `facing`.
 */
export function compassMarks(
  facing: number,
  fov: number,
  aspect: number = PLATE_ASPECT,
  step = 15
): CompassMark[] {
  // Half the view's width as a tangent, as the plate's slice cover sets it.
  const ty = Math.tan((fov * RAD) / 2);
  const tx = aspect >= PLATE_ASPECT ? ty * PLATE_ASPECT : ty * aspect;
  const marks: CompassMark[] = [];
  for (let az = 0; az < 360; az += step) {
    const d = delta(facing, az);
    if (Math.abs(d) >= 89) continue;
    const x = 0.5 + Math.tan(d * RAD) / (2 * tx);
    if (x < 0 || x > 1) continue;
    marks.push({ az, x, label: az % 45 === 0 ? (POINTS[az / 45] ?? "") : "" });
  }
  return marks.sort((a, b) => a.x - b.x);
}

/** The nearest of the eight principal points, in words. */
export function facingName(facing: number): string {
  const names = [
    "north",
    "north-east",
    "east",
    "south-east",
    "south",
    "south-west",
    "west",
    "north-west",
  ];
  return names[Math.round(facing / 45) % 8] ?? "south";
}
