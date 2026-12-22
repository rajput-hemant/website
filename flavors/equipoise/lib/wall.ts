import type { Paint } from "./mobile/elements";
import { hashString, sequence } from "./mobile/hash";

const PINS: readonly Paint[] = ["red", "blue", "yellow", "black"];

/**
 * How a sheet is pinned to the studio wall, from its id, so the server and
 * the browser agree and a sheet always hangs the same: a small tilt (under
 * two degrees either way), a nudge off the grid, and the pin's paint.
 */
export function pinning(id: string): {
  tilt: number;
  shift: number;
  pin: Paint;
} {
  const next = sequence(hashString(`wall:${id}`));
  const tilt = (next() - 0.5) * 3.2;
  const shift = (next() - 0.5) * 1.2;
  const pin = PINS[Math.floor(next() * PINS.length)] ?? "red";
  return {
    tilt: Math.round(tilt * 100) / 100,
    shift: Math.round(shift * 100) / 100,
    pin,
  };
}

/**
 * A pencil study of a small mobile with `count` pieces: an arm per pair,
 * each piece on its own drop, as x, drop and radius in a 0..100 box. The
 * sketch on a card says how many things the card holds.
 */
export function study(
  id: string,
  count: number
): { x: number; drop: number; r: number }[] {
  const next = sequence(hashString(`study:${id}`));
  const n = Math.max(0, Math.min(16, count));
  return Array.from({ length: n }, (_, i) => {
    const x = n === 1 ? 50 : 8 + (84 * i) / (n - 1);
    return {
      x: Math.round(x * 10) / 10,
      drop: Math.round((10 + next() * 16) * 10) / 10,
      r: Math.round((2.2 + next() * 2.6) * 10) / 10,
    };
  });
}
