import { lightAt } from "./light";

/**
 * The hour the garden is lit at. By default it is the visitor's own; the
 * light dial can hold another one for the visit (it is not stored), and
 * every lit thing (the live scene, the shadows on the drawn band, the paper
 * of the screens) reads it from here.
 */
let held: number | null = null;
const listeners = new Set<() => void>();

/** The first and last hours the dial offers: the sun's day. */
export const DIAL_FIRST = 6;
export const DIAL_LAST = 18;

export const localHour = (date = new Date()) =>
  date.getHours() + date.getMinutes() / 60;

/** The hour the dial holds, or null for the visitor's own. */
export const heldHour = () => held;

/** The hour to light by now. */
export const currentHour = () => held ?? localHour();

export function holdHour(hour: number | null) {
  const next =
    hour === null || !Number.isFinite(hour)
      ? null
      : Math.min(24, Math.max(0, hour));
  if (next === held) return;
  held = next;
  for (const listener of listeners) listener();
}

export function subscribeHour(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** "07:30" for 7.5; minutes rounded to the quarter hour. */
export function formatHour(hour: number): string {
  const quarters = Math.round(((hour % 24) + 24) * 4) % 96;
  const h = Math.floor(quarters / 4);
  const m = (quarters % 4) * 15;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export type Cast = {
  /** Shadow offset on the ground per metre of height: x right, y toward the viewer. */
  x: number;
  y: number;
  /** Share of full sunlight, for how dark the shadow reads (0..1). */
  strength: number;
};

/**
 * Where a shadow falls, seen from above, for an hour: away from the light,
 * long when it is low. The longest is held to three heights, so a stone at
 * first light still reads as a stone.
 */
export function castAt(hour: number, dark: boolean): Cast {
  const light = lightAt(hour, dark);
  const [lx, ly, lz] = light.dir;
  const across = Math.hypot(lx, lz) || 1;
  const reach = Math.min(3, across / Math.max(0.05, ly));
  return {
    x: (-lx / across) * reach,
    y: (-lz / across) * reach,
    strength: dark ? 0.55 : Math.min(1, 0.55 + light.intensity * 0.4),
  };
}
