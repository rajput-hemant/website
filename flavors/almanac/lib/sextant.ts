/**
 * The abstract's sextant: every dated line of the resume taken as a sight
 * on one arc, from the first year the sheet records to today. A role is
 * sighted the month it began, schooling the year it was completed, a
 * featured piece of work the year it was made (a year with no month is
 * set at its middle, and only the year is printed). The limb spans the
 * sextant's sixty degrees, which read as a hundred and twenty, so the
 * index arm swings from one end to the other across the whole span. Pure.
 */

import type { Education, Experience, Project } from "@/lib/data/types";
import { formatMonthYear, monthIndex } from "@/lib/format";

export type SightKind = "role" | "school" | "work";

export type Sight = {
  id: string;
  kind: SightKind;
  /** Decimal year, for its place on the arc. */
  when: number;
  /** "Jun 2024" or "2023": as precisely as the sheet dates it. */
  date: string;
  title: string;
  detail: string;
};

/** Half the limb either side of plumb, degrees: the frame's sixty. */
export const LIMB_HALF = 30;

const order: Record<SightKind, number> = { school: 0, role: 1, work: 2 };

/** Every dated line of the resume as a sight, earliest first. */
export function sightsFor({
  experience,
  education,
  projects,
}: {
  experience: readonly Experience[];
  education: readonly Education[];
  projects: readonly Project[];
}): Sight[] {
  const sights: Sight[] = [];
  for (const r of experience) {
    const m = monthIndex(r.startDate);
    if (!Number.isFinite(m)) continue;
    sights.push({
      id: `role:${r.id}`,
      kind: "role",
      when: m / 12,
      date: formatMonthYear(r.startDate),
      title: r.company,
      detail: r.title,
    });
  }
  for (const e of education) {
    if (!Number.isFinite(e.endYear)) continue;
    sights.push({
      id: `school:${e.id}`,
      kind: "school",
      when: e.endYear + 0.5,
      date: String(e.endYear),
      title: e.degree,
      detail: e.score ? `${e.institution}, ${e.score}` : e.institution,
    });
  }
  for (const p of projects) {
    if (p.year === null || !Number.isFinite(p.year)) continue;
    sights.push({
      id: `work:${p.id}`,
      kind: "work",
      when: p.year + 0.5,
      date: String(p.year),
      title: p.name,
      detail: p.tagline,
    });
  }
  return sights.sort(
    (a, b) =>
      a.when - b.when ||
      order[a.kind] - order[b.kind] ||
      a.title.localeCompare(b.title)
  );
}

/** The arc's span in decimal years: the first sight's year to `now`. */
export function arcSpan(
  sights: readonly Sight[],
  now: number
): { from: number; to: number } {
  const first = sights[0];
  const from = first ? Math.floor(first.when) : Math.floor(now);
  const last = sights.at(-1)?.when ?? now;
  const to = Math.max(now, last, from + 1);
  return { from, to };
}

/** A moment's angle on the limb from plumb, degrees: earliest at the left. */
export function limbAngle(
  when: number,
  span: { from: number; to: number }
): number {
  const u = (when - span.from) / Math.max(1e-6, span.to - span.from);
  return -LIMB_HALF + 2 * LIMB_HALF * Math.min(1, Math.max(0, u));
}

/** The sextant's reading for a limb angle: double the arc, 0 to 120. */
export function reading(angle: number): number {
  return 2 * (angle + LIMB_HALF);
}

/** "87° 30′": a reading to the nearest ten minutes, as a vernier gives it. */
export function readingText(deg: number): string {
  const tenths = Math.round(deg * 6);
  const d = Math.floor(tenths / 6);
  const m = (tenths % 6) * 10;
  return `${d}\u00b0 ${String(m).padStart(2, "0")}\u2032`;
}

/** The sight nearest a limb angle, or -1 with none. */
export function nearestSight(
  sights: readonly Sight[],
  span: { from: number; to: number },
  angle: number
): number {
  let best = -1;
  let gap = Infinity;
  sights.forEach((s, i) => {
    const d = Math.abs(limbAngle(s.when, span) - angle);
    if (d < gap) {
      gap = d;
      best = i;
    }
  });
  return best;
}

/** The whole years the limb is divided into, first to last. */
export function yearMarks(span: { from: number; to: number }): number[] {
  const out: number[] = [];
  for (let y = Math.ceil(span.from); y <= Math.floor(span.to); y++) out.push(y);
  return out;
}

/** What the sight records: "Took up", "Completed", "Made". */
export const kindVerb: Record<SightKind, string> = {
  role: "Took up",
  school: "Completed",
  work: "Made",
};
