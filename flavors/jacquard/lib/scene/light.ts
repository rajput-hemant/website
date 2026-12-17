/**
 * The scene's lights, shared by the live cloth and the poster that stands in
 * for it, so the night tint of one is derived from the other.
 */
export const LIGHT = {
  light: { sky: "#f4f2ec", floor: "#8d8d86", sun: "#fff6ea" },
  dark: { sky: "#95a4d6", floor: "#1a2140", sun: "#c9d4ff" },
};

/** Per-theme strength of the sky, floor and sun terms in the cloth shader. */
export const STRENGTH = {
  light: { k: 1.08, sky: 0.72, floor: 0.55, sun: 0.42 },
  dark: { k: 1.05, sky: 0.74, floor: 0.9, sun: 0.46 },
};

/** The sun's direction, as the shader and the directional light use it. */
type Rgb = readonly [number, number, number];

export const SUN_DIR: Rgb = [-3, 4, 6];

function toLinear(byte: number) {
  const c = byte / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** A hex colour as linear RGB, the space three's Color holds it in. */
export function linearRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [
    toLinear((n >> 16) & 255),
    toLinear((n >> 8) & 255),
    toLinear(n & 255),
  ];
}

/**
 * The linear light the cloth shader gives a surface facing the viewer
 * (normal along +z): the sky and floor blended at the horizon, plus the sun
 * at its angle to the view axis. This is what the flat poster multiplies by.
 */
export function facingLight(theme: keyof typeof LIGHT): Rgb {
  const set = LIGHT[theme];
  const s = STRENGTH[theme];
  const sky = linearRgb(set.sky);
  const floor = linearRgb(set.floor);
  const sun = linearRgb(set.sun);
  const [x, y, z] = SUN_DIR;
  const facing = Math.max(z / Math.hypot(x, y, z), 0);
  const at = (i: 0 | 1 | 2) =>
    (0.5 * floor[i] * s.floor +
      0.5 * sky[i] * s.sky +
      sun[i] * s.sun * facing) *
    s.k;
  return [at(0), at(1), at(2)];
}
