import { LAYOUT } from "@/flavors/calibre/lib/scene/poses";

/** The going train, barrel to escape wheel, in the order the scene builds it. */
export type WheelName = "barrel" | "centre" | "third" | "fourth" | "escape";
export const WHEEL_ORDER: WheelName[] = [
  "barrel",
  "centre",
  "third",
  "fourth",
  "escape",
];

type Point = { x: number; y: number };

/** The three bridges over the train: from, to and half-width, plate units. */
export const BRIDGE_BARS: [Point, Point, number][] = [
  [{ x: -0.82, y: 0.06 }, { x: 0.26, y: 0.7 }, 0.1],
  [{ x: 0.02, y: 0.86 }, { x: 0.58, y: -0.5 }, 0.09],
  [{ x: -0.86, y: -0.46 }, { x: -0.12, y: -0.06 }, 0.07],
];

/**
 * The wheels a bridge from `a` to `b` covers: those whose arbor lies within
 * the bridge's width plus most of the wheel's radius of its line. A bridge
 * that covers none still reveals the nearest one.
 */
export function coveredWheels(
  a: { x: number; y: number },
  b: { x: number; y: number },
  w: number
): number[] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1;
  const gaps = WHEEL_ORDER.map((name) => {
    const at = LAYOUT[name];
    const t = Math.max(
      0,
      Math.min(1, ((at.x - a.x) * dx + (at.y - a.y) * dy) / len2)
    );
    const d = Math.hypot(at.x - (a.x + t * dx), at.y - (a.y + t * dy));
    return d - at.r * 0.7 - w;
  });
  const under = gaps.flatMap((gap, i) => (gap <= 0 ? [i] : []));
  if (under.length) return under;
  let best = 0;
  for (let i = 1; i < gaps.length; i++) {
    if ((gaps[i] ?? Infinity) < (gaps[best] ?? Infinity)) best = i;
  }
  return [best];
}
