/**
 * The light on the plate, from the visitor's own clock. By day the sun
 * rises on the left of the sky, stands highest at noon a little behind the
 * observer, and sets on the right; at night the moon does the same, lower
 * and colder. Outside the hours of light the sun is held low, at the edge
 * of the day, so a daylight plate is never lit from below.
 */
export type Light = {
  /** Unit vector towards the light: x right, y up, z towards the observer. */
  x: number;
  y: number;
  z: number;
  /** Degrees above the horizon. */
  elevation: number;
  /** -1 morning (left) to 1 evening (right). */
  side: number;
  /** Where its glow sits in the sky of the stage, as fractions. */
  glowU: number;
  glowV: number;
};

/** The plate's hour before the visitor's clock is known (the server's poster). */
export const DEFAULT_HOUR = 10.5;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** The light at a local hour (0..24), by day (the sun) or at night (the moon). */
export function lightAt(hour: number, night: boolean): Light {
  const h = Number.isFinite(hour) ? ((hour % 24) + 24) % 24 : DEFAULT_HOUR;
  // At night the moon keeps the sun's path, half a day apart.
  const local = night ? (h + 12) % 24 : h;
  const t = (clamp(local, 7, 17) - 6) / 12;
  const side = -Math.cos(Math.PI * t);
  const arc = Math.sin(Math.PI * t);
  const elevation = night ? 14 + 30 * arc : 14 + 44 * arc;
  const e = (elevation * Math.PI) / 180;
  let x = side * Math.cos(e) * 0.82;
  const y = Math.sin(e);
  let z = Math.cos(e) * 0.22;
  const len = Math.hypot(x, y, z) || 1;
  x /= len;
  z /= len;
  return {
    x,
    y: y / len,
    z,
    elevation,
    side,
    glowU: clamp(0.5 + side * 0.42, 0.06, 0.94),
    glowV: clamp(0.62 - arc * 0.5, 0.06, 0.6),
  };
}

/**
 * A storm is lit from across and from upwind, never from overhead or from
 * behind its anvil: whatever the hour, its light stands well off to the
 * left, the side the plate draws it lit from, so the tower's upwind flank
 * is brilliant and its lee is in shadow. (A light on the anvil's side would
 * put the whole tower in the anvil's shadow and light it flat.) The side
 * and the sky's glow move with it, so the storm's caption names the side
 * its light is drawn from.
 */
export function acrossLight(light: Light): Light {
  const x = -Math.max(Math.abs(light.x), 0.66);
  const len = Math.hypot(x, light.y, light.z) || 1;
  const side = -Math.max(Math.abs(light.side), 0.66);
  return {
    ...light,
    x: x / len,
    y: light.y / len,
    z: light.z / len,
    side,
    glowU: clamp(0.5 + side * 0.42, 0.06, 0.94),
  };
}

/** "10:42", from a Date, for the observer's note. */
export function clockText(date: Date): string {
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export const localHour = (date: Date) =>
  date.getHours() + date.getMinutes() / 60;
