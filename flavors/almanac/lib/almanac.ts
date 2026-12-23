import { orderProjectsForCatalog } from "@/lib/data/project-order";
import type { Experience, Project } from "@/lib/data/types";
import { formatMonthYear, monthIndex } from "@/lib/format";

import { statusOf, type SkyProject, type SkyStatus } from "./sky";

/**
 * The almanac's tables, computed from the data (docs/flavors/almanac.md):
 * the catalogue order, the words for each status, and the ephemeris of
 * roles. Pure; every figure on the page is counted here, never typed in.
 */

/** What the generator needs from each project, in catalogue order. */
export function catalogue(projects: readonly Project[]): SkyProject[] {
  return orderProjectsForCatalog(projects).map((p) => ({
    slug: p.slug,
    name: p.name,
    stack: p.stack,
    status: p.status,
    year: p.year,
  }));
}

/** How the almanac speaks of each status, and why. */
export const STATES: Record<SkyStatus, { word: string; note: string }> = {
  active: { word: "Rising", note: "in active work, high in the north" },
  maintained: { word: "Fixed", note: "kept in good order, a steady light" },
  wip: { word: "Nova", note: "new, still brightening near the equator" },
  archived: { word: "Set", note: "archived, below the equator" },
  unknown: { word: "Uncharted", note: "no status recorded" },
};

export const stateOf = (status: unknown) => STATES[statusOf(status)];

const ROMAN: [number, string][] = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/** Roman numerals for plate numbers; 0 and below read as a dash. */
export function roman(n: number): string {
  if (!Number.isFinite(n) || n < 1) return "\u2013";
  let rest = Math.floor(n);
  let out = "";
  for (const [value, glyph] of ROMAN) {
    while (rest >= value) {
      out += glyph;
      rest -= value;
    }
  }
  return out;
}

export const pad2 = (n: number) => String(n).padStart(2, "0");

/** A month index for an ISO date, or null when the date cannot be read. */
export function safeMonth(date: string | undefined | null): number | null {
  if (!date) return null;
  try {
    const m = monthIndex(date);
    return Number.isFinite(m) ? m : null;
  } catch {
    return null;
  }
}

/** "Jan 2026", or the raw text when it is not a date. */
export function safeMonthYear(date: string | undefined | null): string {
  if (!date) return "";
  try {
    return formatMonthYear(date);
  } catch {
    return date;
  }
}

export type EphemerisRow = {
  role: Experience;
  /** Month indices; `setting` is null while the role runs. */
  rising: number | null;
  setting: number | null;
  /** Whole months above the horizon, at least 0. */
  months: number;
  current: boolean;
};

/** One row per role, newest first, with its months above the horizon. */
export function ephemeris(
  roles: readonly Experience[],
  today: Date
): EphemerisRow[] {
  const now = today.getFullYear() * 12 + today.getMonth();
  return (
    [...roles]
      .map((role) => {
        const rising = safeMonth(role.startDate);
        const setting = role.endDate ? safeMonth(role.endDate) : null;
        const end = setting ?? now;
        const months = rising === null ? 0 : Math.max(0, end - rising + 1);
        return { role, rising, setting, months, current: !role.endDate };
      })
      // Undated roles last; a comparator never returns NaN (-Infinity minus itself).
      .sort((a, b) =>
        a.rising === b.rising
          ? 0
          : a.rising === null
            ? 1
            : b.rising === null
              ? -1
              : b.rising - a.rising
      )
  );
}

/** "3 yr 4 mo", "7 mo", or "under a month". */
export function transit(months: number): string {
  if (!Number.isFinite(months) || months <= 0) return "under a month";
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y ? `${y} yr` : "", m ? `${m} mo` : ""].filter(Boolean).join(" ");
}

export type Visibility = {
  /** First and last whole year on the chart. */
  from: number;
  to: number;
  rows: { id: string; start: number; end: number; current: boolean }[];
};

/**
 * The visibility chart (the almanac's diagram of when each body is up):
 * each role as a band across the years it was above the horizon, as
 * fractions of the chart from January of the first year to December of
 * this one. Roles with unreadable dates are left out of the chart only.
 */
export function visibility(
  rows: readonly EphemerisRow[],
  today: Date
): Visibility | null {
  const dated = rows.filter((r) => r.rising !== null);
  if (!dated.length) return null;
  const now = today.getFullYear() * 12 + today.getMonth();
  const first = Math.min(...dated.map((r) => r.rising ?? now));
  const last = Math.max(now, ...dated.map((r) => r.setting ?? now));
  const from = Math.floor(first / 12);
  const to = Math.floor(last / 12);
  const span = (to - from + 1) * 12;
  return {
    from,
    to,
    rows: dated.map((r) => {
      const start = ((r.rising ?? 0) - from * 12) / span;
      const end = ((r.setting ?? now) - from * 12 + 1) / span;
      return {
        id: r.role.id,
        start: Math.max(0, Math.min(1, start)),
        end: Math.max(0, Math.min(1, Math.max(end, start + 1 / span))),
        current: r.current,
      };
    }),
  };
}

/** Counts in words for the almanac's prose: "nine", else digits. */
export function spell(n: number): string {
  const words = [
    "no",
    "one",
    "two",
    "three",
    "four",
    "five",
    "six",
    "seven",
    "eight",
    "nine",
    "ten",
    "eleven",
    "twelve",
  ];
  return words[n] ?? String(n);
}

export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** A month index (year * 12 + month) as "Mar 2025". */
export const monthLabel = (m: number) =>
  `${MONTHS[((m % 12) + 12) % 12] ?? ""} ${Math.floor(m / 12)}`;

/**
 * The roles above the horizon in month `m` (year * 12 + month): risen by
 * then and not yet set. Undated roles are never up.
 */
export function upAt(
  rows: readonly EphemerisRow[],
  m: number,
  today: Date
): EphemerisRow[] {
  const now = today.getFullYear() * 12 + today.getMonth();
  return rows.filter(
    (r) => r.rising !== null && r.rising <= m && m <= (r.setting ?? now)
  );
}
