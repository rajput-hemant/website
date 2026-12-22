import {
  eastingOf,
  heightAt,
  monthAt,
  type Relief,
  type Summit,
} from "./relief";

/** A role's hill as the section reads it: where it stands and who it was. */
export type CutHill = Pick<Summit, "x" | "p" | "sx" | "h" | "company">;

export type Cut = {
  /** The ground along the line, as an SVG path in the section's box. */
  line: string;
  /** The same, closed to the datum, for the fill. */
  fill: string;
  /** Each hill the line crosses above one contour: its name, where its crest is on the line, and the height there. */
  crests: { company: string; at: number; h: number }[];
};

export const CUT_W = 1000;
export const CUT_H = 120;
const BASE = 108;

/**
 * A section along a west to east cutting line at northing `p`, from `x0` to
 * `x1`: the ground's height in months, scaled so the sheet's highest hill
 * stands `top` tall. Reads the same hills the relief is built from, so the
 * section is the relief, not a drawing of it.
 */
export function cut(
  hills: readonly CutHill[],
  p: number,
  x0: number,
  x1: number,
  top: number,
  samples = 120
): Cut {
  const y = (h: number) => BASE - (h / Math.max(1, top)) * (BASE - 14);
  let line = "";
  for (let i = 0; i <= samples; i++) {
    const x = x0 + ((x1 - x0) * i) / samples;
    const h = heightAt(hills, x, p);
    line += `${i ? "L" : "M"}${((i / samples) * CUT_W).toFixed(1)} ${y(h).toFixed(1)}`;
  }
  const crests = hills
    .map((hill) => ({
      company: hill.company,
      at: (hill.x - x0) / (x1 - x0),
      h: heightAt([hill], hill.x, p),
    }))
    .filter((c) => c.h >= 2 && c.at >= 0 && c.at <= 1)
    .map((c) => ({ ...c, h: Math.round(c.h) }));
  return { line, fill: `${line}L${CUT_W} ${BASE}L0 ${BASE}Z`, crests };
}

/** Crest label position in the section box. */
export const crestY = (h: number, top: number) =>
  BASE - (h / Math.max(1, top)) * (BASE - 14);

/** Year ticks between two eastings, for the section's foot. */
export function yearTicks(
  relief: Pick<Relief, "from" | "yearW">,
  x0: number,
  x1: number
) {
  const first = Math.ceil(monthAt(relief, x0) / 12);
  const last = Math.floor(monthAt(relief, x1) / 12);
  const out: { at: number; label: string }[] = [];
  for (let year = first; year <= last; year++) {
    const x = eastingOf(relief, year * 12);
    out.push({ at: (x - x0) / (x1 - x0), label: String(year) });
  }
  return out;
}
