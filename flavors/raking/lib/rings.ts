/**
 * The alcove post on About, as plain numbers: the end of a cedar post
 * (tokobashira) cut across, one growth ring per year of the record, from
 * the first year the training or the work names to this one. Each ring
 * carries what began, ended or was under way that year, read from the
 * education and the roles and nothing else. Nothing here touches the page.
 */

import { hashString, sequence } from "@/flavors/raking/lib/garden/hash";

/** One schooling entry, as the post needs it. */
export type RingTraining = {
  degree: string;
  institution: string;
  startYear?: number | undefined;
  endYear: number;
  score?: string | undefined;
};

/** One role, as the post needs it. */
export type RingRole = {
  company: string;
  title: string;
  /** Calendar year it began. */
  startYear: number;
  /** Calendar year it ended; none while it runs. */
  endYear?: number | undefined;
};

/** One year's ring: what happened in it and what was under way. */
export type Ring = {
  year: number;
  /** Things that began or ended this year, in the order they are listed. */
  marks: string[];
  /** Things running through the year that neither began nor ended in it. */
  through: string[];
};

/**
 * Every year from the first one the record names to `thisYear`, each
 * with its marks. Empty when the record names no year at all.
 */
export function ringsOf(
  training: readonly RingTraining[],
  roles: readonly RingRole[],
  thisYear: number
): Ring[] {
  const starts = [
    ...training.map((t) => t.startYear ?? t.endYear),
    ...roles.map((r) => r.startYear),
  ].filter((y) => Number.isFinite(y));
  if (starts.length === 0) return [];
  const from = Math.min(...starts);
  const lastNamed = Math.max(
    ...training.map((t) => t.endYear),
    ...roles.map((r) => r.endYear ?? r.startYear)
  );
  const to = Math.max(thisYear, lastNamed);
  const rings: Ring[] = [];
  for (let year = from; year <= to; year++) {
    const marks: string[] = [];
    const through: string[] = [];
    for (const t of training) {
      if (t.startYear === year)
        marks.push(`Began the ${t.degree} at ${t.institution}`);
      if (t.endYear === year)
        marks.push(
          `Completed the ${t.degree}${t.score ? ` (${t.score})` : ""}`
        );
      if (t.startYear !== undefined && t.startYear < year && year < t.endYear)
        through.push(t.degree);
    }
    for (const r of roles) {
      if (r.startYear === year) marks.push(`Joined ${r.company} as ${r.title}`);
      if (r.endYear === year && r.endYear !== r.startYear)
        marks.push(`Left ${r.company}`);
      const end = r.endYear ?? to + 1;
      if (r.startYear < year && year < end) through.push(r.company);
    }
    rings.push({ year, marks, through });
  }
  return rings;
}

/** The end grain's shape: the pith, ring radii and the wander shared by every ring. */
export type Grain = {
  cx: number;
  cy: number;
  /** Outer radius of each ring, pith outward, in drawing units. */
  radii: number[];
  /** Phases and sizes of the two waves that make every ring a little uneven. */
  wave: { a1: number; p1: number; a2: number; p2: number };
};

/** The drawing's box: the post's end is drawn in a 360 unit square. */
export const POST_BOX = 360;
const BARK = 160;
const BARK_WIDTH = 9;

/**
 * The cut end of a post with `count` rings, grown from `seed`: the pith a
 * little off centre (as it is in real wood), ring widths that vary from
 * year to year, and one gentle wander that every ring follows, so the
 * rings nest and never cross.
 */
export function grainOf(count: number, seed: string): Grain {
  const rand = sequence(hashString(`post:${seed}`));
  const widths = Array.from(
    { length: Math.max(0, count) },
    () => 0.7 + rand() * 0.6
  );
  const total = widths.reduce((sum, w) => sum + w, 0);
  const inner = BARK - BARK_WIDTH;
  let at = 0;
  const radii = widths.map((w) => {
    at += w;
    return total > 0 ? (at / total) * inner : inner;
  });
  return {
    cx: POST_BOX / 2 + (rand() - 0.5) * 12,
    cy: POST_BOX / 2 + (rand() - 0.5) * 12,
    radii,
    wave: {
      a1: 0.03 + rand() * 0.02,
      p1: rand() * Math.PI * 2,
      a2: 0.015 + rand() * 0.015,
      p2: rand() * Math.PI * 2,
    },
  };
}

/** How far out a ring of nominal radius `r` reaches at angle `theta`. */
export function reachAt(grain: Grain, r: number, theta: number): number {
  const { a1, p1, a2, p2 } = grain.wave;
  return (
    r * (1 + a1 * Math.sin(2 * theta + p1) + a2 * Math.sin(3 * theta + p2))
  );
}

/** The bark's outer radius, before the wander. */
export const barkRadius = BARK;

/** A closed SVG path for a ring boundary of nominal radius `r`. */
export function ringPath(grain: Grain, r: number, steps = 72): string {
  const parts: string[] = [];
  for (let i = 0; i < steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    const reach = reachAt(grain, r, theta);
    const x = grain.cx + Math.cos(theta) * reach;
    const y = grain.cy + Math.sin(theta) * reach;
    parts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return `${parts.join("")}Z`;
}

/**
 * The ring under a point in drawing units: 0 at the pith, the last ring
 * at the bark, and the last ring too for a point outside the post (a
 * press on the bark or just past it means this year).
 */
export function ringAt(grain: Grain, x: number, y: number): number {
  const n = grain.radii.length;
  if (n === 0) return 0;
  const dx = x - grain.cx;
  const dy = y - grain.cy;
  const theta = Math.atan2(dy, dx);
  const d = Math.hypot(dx, dy);
  for (let i = 0; i < n; i++) {
    if (d <= reachAt(grain, grain.radii[i] ?? 0, theta)) return i;
  }
  return n - 1;
}

/** "Ring 3 of 9, 2020": the ring as a slider says it. */
export function sayRing(rings: readonly Ring[], index: number): string {
  const ring = rings[index];
  if (!ring) return "";
  const head = `${ring.year}, ring ${index + 1} of ${rings.length}`;
  if (ring.marks.length > 0) return `${head}: ${ring.marks.join("; ")}`;
  if (ring.through.length > 0)
    return `${head}: ${ring.through.join(", ")} under way`;
  return `${head}: a quiet year on the record`;
}
