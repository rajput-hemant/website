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

/** Half the view's width as a tangent, as the plate's slice cover sets it. */
const halfWidth = (fov: number, aspect: number) => {
  const ty = Math.tan((fov * RAD) / 2);
  return aspect >= PLATE_ASPECT ? ty * PLATE_ASPECT : ty * aspect;
};

/** The azimuth seen at `x` (0 to 1 across) for a view facing `facing`. */
export function azimuthAt(
  x: number,
  facing: number,
  fov: number,
  aspect: number = PLATE_ASPECT
): number {
  const d = Math.atan((x - 0.5) * 2 * halfWidth(fov, aspect)) / RAD;
  return (((facing + d) % 360) + 360) % 360;
}

/**
 * The land's height on the horizon at an azimuth, 0 (the horizon line) to
 * 1 (the band's top): low rolling ground, the same all the way round, so
 * turning the dome turns the land with it. An ornament, not a survey.
 */
export function landHeight(az: number): number {
  const a = az * RAD;
  const h =
    0.34 +
    0.16 * Math.sin(a * 2 + 1.3) +
    0.1 * Math.sin(a * 5 + 0.4) +
    0.05 * Math.sin(a * 13 + 2.1) +
    0.025 * Math.sin(a * 31 + 0.7);
  return Math.min(0.85, Math.max(0.08, h));
}

/** The land's profile across a view, `samples` points left to right. */
export function skyline(
  facing: number,
  fov: number,
  aspect: number = PLATE_ASPECT,
  samples = 96
): { x: number; h: number }[] {
  return Array.from({ length: samples + 1 }, (_, i) => {
    const x = i / samples;
    return { x, h: landHeight(azimuthAt(x, facing, fov, aspect)) };
  });
}

export type LandmarkKind = "dome" | "tree" | "house" | "pole";

/**
 * What stands on the land round the observer: the observatory's dome to
 * the south-south-west, so it is in view as the reader steps out facing
 * south, a farmhouse, trees and a line of poles. Ornament, at fixed
 * azimuths.
 */
const LANDMARKS: readonly { az: number; kind: LandmarkKind }[] = [
  { az: 196, kind: "dome" },
  { az: 168, kind: "tree" },
  { az: 172, kind: "tree" },
  { az: 214, kind: "tree" },
  { az: 128, kind: "house" },
  { az: 122, kind: "tree" },
  { az: 236, kind: "pole" },
  { az: 248, kind: "pole" },
  { az: 260, kind: "pole" },
  { az: 290, kind: "tree" },
  { az: 330, kind: "house" },
  { az: 20, kind: "tree" },
  { az: 26, kind: "tree" },
  { az: 64, kind: "pole" },
  { az: 76, kind: "pole" },
  { az: 96, kind: "tree" },
];

/** The landmarks in view, placed across it (0 to 1) on the land's height. */
export function landmarksInView(
  facing: number,
  fov: number,
  aspect: number = PLATE_ASPECT
): { az: number; kind: LandmarkKind; x: number; h: number }[] {
  const tx = halfWidth(fov, aspect);
  return LANDMARKS.flatMap((m) => {
    const d = delta(facing, m.az);
    if (Math.abs(d) >= 89) return [];
    const x = 0.5 + Math.tan(d * RAD) / (2 * tx);
    if (x < -0.05 || x > 1.05) return [];
    return [{ ...m, x, h: landHeight(m.az) }];
  });
}
