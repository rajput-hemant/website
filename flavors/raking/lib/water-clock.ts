/**
 * Two garden objects on the inner pages, as plain numbers: the bamboo
 * water clock on Experience (shishi-odoshi: it fills a month at a time
 * and tips once for every year on the record) and the stone plan on the
 * resume (one stone per skill group, as large as the group, set in a
 * fixed asymmetric arrangement). Nothing here touches the page.
 */

import { hashString } from "@/flavors/raking/lib/garden/hash";

export type ClockRole = {
  company: string;
  /** Month index (year * 12 + month - 1) the role began. */
  start: number;
  /** Month index it ended, or the current month while it runs. */
  end: number;
};

/** The clock at a month `m` months after the first role began. */
export function clockAt(m: number): { years: number; fill: number } {
  const months = Math.max(0, Math.floor(m));
  return { years: Math.floor(months / 12), fill: (months % 12) / 12 };
}

/**
 * The bamboo's tilt in degrees, clockwise: empty, its closed end rests on
 * the stone and the open end points up at the spout (22); as the open
 * chamber fills it comes round toward level (4 when full).
 */
export const tiltFor = (fill: number) =>
  22 - 18 * Math.max(0, Math.min(1, fill));

/** Every role running in a month, in the order given. */
export function runningAt(
  roles: readonly ClockRole[],
  month: number
): string[] {
  return roles
    .filter((r) => r.start <= month && month <= r.end)
    .map((r) => r.company);
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "May 2025" for a month index. */
export function monthName(index: number): string {
  const year = Math.floor(index / 12);
  return `${MONTHS[((index % 12) + 12) % 12] ?? ""} ${year}`;
}

/** Whether moving from month `a` to month `b` crosses a year on the clock (it tips). */
export const tips = (a: number, b: number) =>
  clockAt(a).years !== clockAt(b).years;

/** Where the stones sit on the plan, in percent of the sheet: an asymmetric scatter, read left to right. */
export const SEATS: readonly (readonly [number, number])[] = [
  [20, 30],
  [47, 22],
  [76, 36],
  [32, 70],
  [64, 72],
  [86, 70],
  [52, 47],
  [12, 82],
];

export type PlanStone = {
  x: number;
  y: number;
  /** Radius, in percent of the sheet. */
  r: number;
  /** The stone's outline, an SVG path in the sheet's 0 to 100 units. */
  d: string;
};

const round = (v: number) => Math.round(v * 10) / 10;

/**
 * A stone for a group: in its seat, its radius growing with the root of
 * the group's size (so area reads as size), its outline an irregular
 * seven-sided pebble that is the same for the same group every visit.
 */
export function planStone(id: string, items: number, seat: number): PlanStone {
  const [x, y] = SEATS[seat % SEATS.length] ?? [50, 50];
  const r = 4 + 2.4 * Math.sqrt(Math.max(1, items));
  const seed = Math.abs(hashString(id));
  const sides = 7;
  const points = Array.from({ length: sides }, (_, k) => {
    const jitter = 0.78 + (((seed >> (k * 3)) & 7) / 7) * 0.3;
    const a = (k / sides) * Math.PI * 2 + (seed % 10) / 10;
    return `${round(x + Math.cos(a) * r * jitter)} ${round(y + Math.sin(a) * r * jitter * 0.82)}`;
  });
  return { x, y, r, d: `M${points.join(" L")} Z` };
}

/** Which side of the garden a turn faces you from. */
export function facing(angle: number): string {
  const a = ((Math.round(angle) % 360) + 360) % 360;
  if (a < 45 || a >= 315) return "from the veranda";
  // Turned clockwise, the plan's right edge comes round to the near side.
  if (a < 135) return "from the east side";
  if (a < 225) return "from the far wall";
  return "from the west side";
}
