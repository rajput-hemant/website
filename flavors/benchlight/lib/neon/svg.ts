import type { Pt } from "./path";
import { endsOf, type Fill, type Sign } from "./sign";

/** Drawing units to the x-height: a pattern drawn at 100 to the x-height. */
export const UNIT = 100;
/** Room around the sign on its pattern, in x-heights. */
const MARGIN = 0.9;

const n = (v: number) => {
  const r = Math.round(v * UNIT * 10) / 10;
  return Object.is(r, -0) ? "0" : String(r);
};

/** Points as an SVG path (y down). */
export function pathOf(points: readonly Pt[]): string {
  let d = "";
  points.forEach((p, i) => {
    d += `${i === 0 ? "M" : "L"}${n(p.x)} ${n(-p.y)}`;
  });
  return d;
}

export type UnitDrawing = {
  fill: Fill;
  /** The lit runs, and the painted (blockout) runs behind. */
  lit: string;
  back: string;
  /** Electrode positions, drawing units. */
  electrodes: { x: number; y: number }[];
};

export type SignDrawing = {
  viewBox: string;
  width: number;
  height: number;
  /** The tube's width, drawing units. */
  tube: number;
  units: UnitDrawing[];
};

/** A sign as paths for a drawing: the same geometry the live bench bends. */
export function drawingOf(sign: Sign, margin = MARGIN): SignDrawing {
  const { box } = sign;
  const x = (box.x0 - margin) * UNIT;
  const y = -(box.y1 + margin) * UNIT;
  const width = (box.x1 - box.x0 + margin * 2) * UNIT;
  const height = (box.y1 - box.y0 + margin * 2) * UNIT;
  const units = sign.units.map((unit): UnitDrawing => {
    const ends = endsOf(unit);
    return {
      fill: unit.fill,
      lit: unit.runs
        .filter((r) => r.lit)
        .map((r) => pathOf(r.points))
        .join(""),
      back: unit.runs
        .filter((r) => !r.lit)
        .map((r) => pathOf(r.points))
        .join(""),
      electrodes: ends
        ? [ends.start, ends.end].map((p) => ({
            x: Math.round(p.x * UNIT),
            y: Math.round(-p.y * UNIT),
          }))
        : [],
    };
  });
  return {
    viewBox: `${Math.round(x)} ${Math.round(y)} ${Math.round(width)} ${Math.round(height)}`,
    width,
    height,
    tube: sign.radius * 2 * UNIT,
    units,
  };
}
