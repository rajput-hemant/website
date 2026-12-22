import type { Side } from "./gallery";
import { clampAngle, ORBIT } from "./scene/hall";

/**
 * One room, read from the floor: the guide stops around a work and the
 * small plan of them that the visitor carries. Pure, so the server draws
 * the plan and the client only moves the marker.
 */

/** The plan's frame: the wall along the top, the work against it, the walkable arc below. */
export const MAP = { width: 240, height: 176, cx: 120, cy: 46, r: 92 };

/**
 * Where an angle on the orbit lands on the plan, in its units. Facing the
 * work, the door is on the visitor's left for a work on the left wall and
 * on the right for one on the right wall, so the plan turns with the side.
 */
export function mapPoint(angle: number, side: Side): { x: number; y: number } {
  const a = clampAngle(angle);
  return {
    x: MAP.cx + side * MAP.r * Math.sin(a),
    y: MAP.cy + MAP.r * Math.cos(a),
  };
}

/** The walkable arc on the plan as an SVG path, from the door side round to the far side. */
export function arcPath(side: Side, steps = 24): string {
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const a = ORBIT.max + ((ORBIT.min - ORBIT.max) * i) / steps;
    const { x, y } = mapPoint(a, side);
    d += `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

/** The stop nearest an angle. */
export function nearestStop(angles: readonly number[], angle: number): number {
  let best = 0;
  let gap = Infinity;
  angles.forEach((a, i) => {
    const d = Math.abs(a - angle);
    if (d < gap) {
      gap = d;
      best = i;
    }
  });
  return best;
}

/**
 * The walk-around control's 0 to 100 against the orbit: 0 at the first
 * stop's side (the door), 100 at the far side, so moving right walks on.
 */
export const angleAt = (fraction: number) =>
  ORBIT.max +
  ((ORBIT.min - ORBIT.max) * Math.min(100, Math.max(0, fraction))) / 100;

export const fractionAt = (angle: number) =>
  Math.round(((clampAngle(angle) - ORBIT.max) / (ORBIT.min - ORBIT.max)) * 100);
