import { hashString, sequence } from "./hash";

/**
 * Stepping stones (tobi-ishi) for the nav: one per page, each cut and set
 * by hand, so no two are alike and the gaps between them vary as a path's
 * do. Read from the page's address, so a stone never changes.
 */
export type SteppingStone = {
  /** Plan outline in a 48 by 32 box, a closed path. */
  d: string;
  /** Sideways set, rem, from the path's line. */
  shift: number;
  /** Space before this stone, rem. */
  gap: number;
  /** Turn on the ground, degrees. */
  turn: number;
};

const r1 = (n: number) => Math.round(n * 10) / 10;

export function steppingStone(key: string, index: number): SteppingStone {
  const next = sequence(hashString(`${key}#step`));
  const rx = 16 + next() * 6;
  const ry = 9 + next() * 4;
  const lumps = [next(), next(), next(), next(), next()];
  let d = "";
  const n = 28;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    let wobble = 1;
    lumps.forEach((l, i) => {
      wobble += 0.045 * Math.sin(a * (i + 2) + l * Math.PI * 2);
    });
    const x = 24 + Math.cos(a) * rx * wobble;
    const y = 16 + Math.sin(a) * ry * wobble;
    d += `${k === 0 ? "M" : "L"}${r1(x)} ${r1(y)}`;
  }
  // The path walks the left edge: a stone sits to one side or the other.
  const side = index % 2 === 0 ? -1 : 1;
  return {
    d: `${d}Z`,
    shift: r1(side * (0.25 + next() * 0.9)),
    gap: index === 0 ? 0 : r1(0.35 + next() * 1.25),
    turn: Math.round((next() - 0.5) * 36),
  };
}
