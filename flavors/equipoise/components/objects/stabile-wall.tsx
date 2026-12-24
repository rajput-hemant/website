import { finPath, stabile } from "@/flavors/equipoise/lib/stabile";

import type { SkillGroup } from "@/lib/data/types";

import { Stabile, type FinDrawing } from "./stabile";

/** Px to a unit of fin. */
const UNIT = 30;

/**
 * The stabile of materials, its fins cut and measured here on the server;
 * the turning (`Stabile`) is the only script. No groups, no stabile.
 */
export function StabileWall({ groups }: { groups: readonly SkillGroup[] }) {
  const fins = stabile(groups);
  if (fins.length === 0) return null;
  const drawings: FinDrawing[] = fins.map((fin) => {
    const size = UNIT * Math.sqrt(fin.area);
    let minX = 0;
    let maxX = 0;
    let minY = 0;
    let maxY = 0;
    for (let k = 0; k < fin.outline.length; k += 2) {
      const x = (fin.outline[k] ?? 0) * size;
      const y = (fin.outline[k + 1] ?? 0) * size;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    const pad = 3;
    return {
      id: fin.id,
      title: fin.title,
      items: fin.items,
      angle: fin.angle,
      drop: fin.drop,
      reach: Math.round(28 + size * 0.55),
      path: finPath(fin.outline, size),
      x: Math.floor(minX - pad),
      y: Math.floor(minY - pad),
      w: Math.ceil(maxX - minX + 2 * pad),
      h: Math.ceil(maxY - minY + 2 * pad),
    };
  });
  return <Stabile fins={drawings} />;
}
