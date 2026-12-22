import type { Experience, Project, ProjectStatus } from "@/lib/data/types";
import { monthIndex } from "@/lib/format";

/**
 * The survey sheet (docs/flavors/survey.md). Eastings are calendar years; north of
 * the boundary is employment, south is own work; east of today is sea. Each
 * role is a hill whose height is its months in the role. Everything is laid
 * out in sheet units, the same numbers the SVG, the poster and the relief
 * mesh use, so DOM labels sit exactly on the summits.
 */
export const SHEET = {
  /** The SVG viewBox. */
  W: 1030,
  H: 560,
  /** West and east neat lines. */
  X0: 40,
  X1: 990,
  /** Top of the map face on screen. */
  Y0: 70,
  /** Northing depth of the face. */
  P: 460,
  /** Oblique: screen y = Y0 + YS * p - LIFT * h. */
  YS: 0.9,
  LIFT: 3.4,
  /** North to south spread of a hill. */
  SPREAD: 30,
  /** A contour every 2 months in a role; every 8th month is an index contour. */
  INTERVAL: 2,
  INDEX: 8,
  /** Ten northing rows of 46 units; rows 05 to 09 are employment. */
  ROW: 46,
  BOUNDARY: 230,
};

/** Relative spread of a hill east to west, as a share of its time span. */
const EAST_SPREAD = 0.375;
export const LANE_TOP = 36;
export const LANE_BOTTOM = 212;
const SITE_TOP = 262;
const SITE_BOTTOM = 436;

const MONTHS: readonly string[] = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

export type Summit = {
  id: string;
  company: string;
  title: string;
  /** Months since year 0, the first month of the role. */
  start: number;
  /** First month after the role (the month after today for the current role); `end - 1` is its last month. */
  end: number;
  current: boolean;
  /** Months in the role, counted as the resume counts them (Jan to Mar is 3): the height of the hill. */
  h: number;
  x: number;
  p: number;
  /** East to west spread. */
  sx: number;
  /**
   * Where the name (with its spot height on the same baseline) is lettered,
   * as the offset of its baseline centre from the summit's dot. Above it by
   * default; anywhere farther than `LEADER` away is joined by a leader.
   */
  label: { dx: number; dy: number };
};

export type Site = {
  id: string;
  slug: string;
  name: string;
  year: number;
  status: ProjectStatus;
  featured: boolean;
  x: number;
  p: number;
  /** "225 021": a six-figure grid ref, unique on the sheet. */
  ref: string;
  /** Which side of its symbol the name is lettered, clear of every other name. */
  side: LabelSide;
};

/**
 * Something standing on a page's grid square: a site's marker, a stone of
 * the notebook's cairn, a trial's stake, base camp's tent, the 404's buoy
 * and lighthouse, a sight line (`ray`, to `to`) or an unmarked point the
 * scene can aim at (`aim`), and home's theodolite at the coast, which
 * sights the loupe (`to` is where it points with motion off). The relief
 * mesh draws them in 3D; the flat sheet draws their twins. `lift` stacks one on another, in sheet units.
 */
export type PropKind =
  | "pillar"
  | "antiquity"
  | "works"
  | "stone"
  | "stake"
  | "tent"
  | "buoy"
  | "light"
  | "theodolite"
  | "ray"
  | "aim";

export type Prop = {
  kind: PropKind;
  x: number;
  p: number;
  /** The `data-scene-item` that lights it. */
  id?: string;
  /** Lit from the start: this page's own site, stake or entry. */
  hot?: boolean;
  lift?: number;
  /** Scale, 1 by default. */
  size?: number;
  /** Where a ray ends. */
  to?: [number, number];
};

export type Relief = {
  /** The first surveyed year: the west neat line. */
  from: number;
  /** The year after the last: the east neat line. */
  to: number;
  /** Today, in months since year 0. */
  today: number;
  /** Sheet units per year. */
  yearW: number;
  /** The coast: where today falls. */
  coast: number;
  summits: Summit[];
  sites: Site[];
  /** The most roles running at once, and the first month it happened. */
  peak: { count: number; month: number };
  /** What stands on this page's square; set per page by `withProps`. */
  props?: readonly Prop[];
};

/**
 * Kept here rather than imported from `lib/scene/math` (and the grid refs
 * below pad in place rather than import `lib/pad2`): this module ships in
 * every Survey page's first chunks, twice on home, where each shared
 * module costs more than the line it saves (measured with `bun run budget`).
 */
export const clamp = (v: number, a: number, b: number) =>
  Math.min(b, Math.max(a, v));

/** Sheet x for a month count. */
export const eastingOf = (relief: Pick<Relief, "from" | "yearW">, m: number) =>
  SHEET.X0 + (m / 12 - relief.from) * relief.yearW;

/** Months since year 0 at a sheet x. */
export const monthAt = (relief: Pick<Relief, "from" | "yearW">, x: number) =>
  ((x - SHEET.X0) / relief.yearW + relief.from) * 12;

/**
 * "247 064": a six-figure grid ref, as surveyors give one. Easting is the
 * year and its tenth, northing the row and its tenth; two points share a
 * ref only when they stand within a tenth of a square of each other.
 */
export function gridRef(
  relief: Pick<Relief, "from" | "yearW">,
  x: number,
  p: number
): string {
  const e = Math.floor((monthAt(relief, x) / 12) * 10);
  const n = Math.floor(clamp(100 - (p / SHEET.ROW) * 10, 0, 99.9));
  return `${String(e % 1000).padStart(3, "0")} ${String(n).padStart(3, "0")}`;
}

/** Screen y on the sheet for a ground point at height `h`. */
export const screenY = (p: number, h = 0) =>
  SHEET.Y0 + SHEET.YS * p - SHEET.LIFT * h;

/**
 * Assigns each role a northing lane. Roles are placed in start order; each
 * takes the free lane farthest from every role it overlaps in time, so a
 * massif of concurrent roles spreads north to south instead of stacking.
 */
function assignLanes(roles: { start: number; end: number }[]): number[] {
  const n = roles.length;
  const lanes = Array.from({ length: n }, (_, i) =>
    n === 1
      ? (LANE_TOP + LANE_BOTTOM) / 2
      : LANE_TOP + ((LANE_BOTTOM - LANE_TOP) * i) / (n - 1)
  );
  const order = roles
    .map((role, i) => ({ ...role, i }))
    .sort((a, b) => a.start - b.start || b.end - a.end);
  const taken = new Map<number, number>();
  const placed: { start: number; end: number; p: number }[] = [];
  for (const role of order) {
    let best = -1;
    let bestScore = -Infinity;
    lanes.forEach((p, li) => {
      if ([...taken.values()].includes(li)) return;
      const overlapping = placed.filter(
        (o) => o.start < role.end && role.start < o.end
      );
      const score = overlapping.length
        ? Math.min(...overlapping.map((o) => Math.abs(o.p - p)))
        : 1000 - Math.abs(p - (LANE_TOP + LANE_BOTTOM) / 2);
      if (score > bestScore) {
        bestScore = score;
        best = li;
      }
    });
    taken.set(role.i, best);
    placed.push({ start: role.start, end: role.end, p: lanes[best] ?? 0 });
  }
  return roles.map((_, i) => lanes[taken.get(i) ?? 0] ?? 0);
}

/** Calendar years that may set the west neat line; drops unset Sanity years (`0`). */
function surveyedYears(
  experience: Experience[],
  projects: Project[]
): number[] {
  return [
    ...experience.map((role) => Math.floor(monthIndex(role.startDate) / 12)),
    ...projects
      .map((project) => project.year)
      .filter((year): year is number => year != null),
  ];
}

/**
 * Lays out the sheet from the real data. `today` sets the coast; a current
 * role rises to today's month.
 */
export function buildRelief(
  experience: Experience[],
  projects: Project[],
  today: Date = new Date()
): Relief {
  const now = monthIndex(today);
  const surveyed = projects.filter(
    (project): project is Project & { year: number } => project.year != null
  );
  const starts = surveyedYears(experience, projects);
  const from = starts.length ? Math.min(...starts) : today.getFullYear();

  // A role's last month counts, as the resume counts it: Jan to Mar is 3 months.
  const spans = experience.map((role) => {
    const start = monthIndex(role.startDate);
    const last = role.endDate ? monthIndex(role.endDate) : now;
    return { start, end: Math.max(last, start) + 1 };
  });
  // The east neat line is the end of this year, or of next year in its last
  // two months, so at least two months of sea always lie past the coast.
  const to = Math.max(
    Math.floor((now + 2) / 12) + 1,
    ...spans.map((span) => Math.floor((span.end - 1) / 12) + 1),
    ...surveyed.map((project) => project.year + 1)
  );
  const yearW = (SHEET.X1 - SHEET.X0) / Math.max(1, to - from);
  const frame = { from, yearW };
  const lanes = assignLanes(spans);
  const summits: Summit[] = experience.map((role, i) => {
    const { start, end } = spans[i] ?? { start: now, end: now + 1 };
    return {
      id: role.id,
      company: role.company,
      title: role.title,
      start,
      end,
      current: !role.endDate,
      h: end - start,
      x: eastingOf(frame, (start + end) / 2),
      p: lanes[i] ?? 0,
      sx: ((end - start) / 12) * yearW * EAST_SPREAD,
      label: { dx: 0, dy: -11 },
    };
  });

  const byYear = new Map<number, Project[]>();
  for (const project of [...surveyed].sort((a, b) =>
    a.name.localeCompare(b.name)
  )) {
    byYear.set(project.year, [...(byYear.get(project.year) ?? []), project]);
  }
  const sites: Site[] = [];
  for (const [year, group] of byYear) {
    group.forEach((project, i) => {
      const n = group.length;
      const x = eastingOf(frame, (year + (i + 0.5) / n) * 12);
      // Golden-ratio steps keep neighbours in a year far apart north to south.
      const p =
        SITE_TOP + (SITE_BOTTOM - SITE_TOP) * ((i * 0.618 + year * 0.31) % 1);
      sites.push({
        id: project.id,
        slug: project.slug,
        name: project.name,
        year,
        status: project.status,
        featured: project.featured,
        x,
        p,
        ref: gridRef(frame, x, p),
        side: "r",
      });
    });
  }
  // Grid order: the printed ref, easting then northing.
  sites.sort((a, b) => a.ref.localeCompare(b.ref));
  placeLabels(summits, sites);

  let peak = { count: 0, month: now };
  for (let m = from * 12; m <= now; m++) {
    const count = summits.filter((s) => s.start <= m && m < s.end).length;
    if (count > peak.count) peak = { count, month: m };
  }

  return {
    from,
    to,
    today: now,
    yearW,
    coast: clamp(eastingOf(frame, now + 1), SHEET.X0, SHEET.X1),
    summits,
    sites,
    peak,
  };
}

/** A summit's label farther than this from its dot is joined to it by a leader. */
export const LEADER = 24;

/** Width of a summit's name and spot height, lettered at about 10 units a character. */
const labelWidth = (s: Pick<Summit, "company" | "h">) =>
  s.company.length * 10 + 8 + String(s.h).length * 7;

/** Screen box of a summit's name and spot height (and "still rising"). */
export function labelBox(s: Summit, at: Summit["label"] = s.label) {
  const half = labelWidth(s) / 2;
  const x = s.x + at.dx;
  const y = screenY(s.p, s.h) + at.dy;
  return {
    x0: x - half,
    x1: x + half,
    y0: y - 11,
    y1: y + (s.current ? 18 : 3),
  };
}

/** Screen box of a summit's dot. */
export function markBox(s: Summit) {
  const y = screenY(s.p, s.h);
  return { x0: s.x - 5, x1: s.x + 5, y0: y - 5, y1: y + 5 };
}

export type Box = { x0: number; x1: number; y0: number; y1: number };
export type LabelSide = "r" | "l" | "a" | "b";

const overlaps = (a: Box, b: Box) =>
  a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** Screen box of a site's name (and its status line), lettered on `side` of its symbol. */
export function siteLabelBox(
  site: Pick<Site, "x" | "p" | "name" | "status">,
  side: LabelSide
): Box {
  const w = site.name.length * (site.status === "archived" ? 7.4 : 6.6) + 4;
  const tall = site.status === "archived" || site.status === "wip" ? 32 : 18;
  const y = screenY(site.p);
  if (side === "a" || side === "b") {
    const y0 = side === "a" ? y - 12 - tall : y + 10;
    return { x0: site.x - w / 2, x1: site.x + w / 2, y0, y1: y0 + tall };
  }
  const x0 = side === "r" ? site.x + 9 : site.x - 9 - w;
  return { x0, x1: x0 + w, y0: y - 10, y1: y - 10 + tall };
}

/** Every box on the sheet that a loose label must stay off. */
export function sheetBoxes(relief: Pick<Relief, "summits" | "sites">): Box[] {
  return [
    ...relief.summits.flatMap((s) => [markBox(s), labelBox(s)]),
    ...relief.sites.flatMap((s) => [
      { x0: s.x - 8, x1: s.x + 8, y0: screenY(s.p) - 8, y1: screenY(s.p) + 8 },
      siteLabelBox(s, s.side),
    ]),
  ];
}

/**
 * Letters the tallest summits first: above the summit, else below, else
 * beside or farther off on a leader, keeping the first spot inside the neat
 * line that touches nothing already placed. Then each site's name tries the right of
 * its symbol, then the left, above and below, and keeps the first side that
 * touches nothing (or the least crowded one).
 */
function placeLabels(summits: Summit[], sites: Site[]) {
  const placed: Box[] = summits.map(markBox);
  const count = (b: Box) => placed.filter((o) => overlaps(b, o)).length;
  // Inside the neat line, west of the sea's lettering.
  const off = (b: Box) =>
    b.y0 < SHEET.Y0 + 2 || b.x0 < SHEET.X0 + 2 || b.x1 > SHEET.X1 - 30;
  for (const s of [...summits].sort((a, b) => b.h - a.h)) {
    const side = labelWidth(s) / 2 + 12;
    const spots: Summit["label"][] = [
      { dx: 0, dy: -11 },
      { dx: 0, dy: 19 },
      { dx: side, dy: -14 },
      { dx: -side, dy: -14 },
      { dx: side, dy: 22 },
      { dx: -side, dy: 22 },
      { dx: 0, dy: -36 },
      { dx: 0, dy: 44 },
      { dx: side, dy: -40 },
      { dx: -side, dy: -40 },
      { dx: side, dy: 48 },
      { dx: -side, dy: 48 },
    ];
    const scored = spots.map((at, k) => ({
      at,
      n:
        count(labelBox(s, at)) * 10 +
        (off(labelBox(s, at)) ? 100 : 0) +
        k / 100,
    }));
    s.label = scored.reduce((a, b) => (b.n < a.n ? b : a)).at;
    placed.push(labelBox(s));
  }
  for (const site of sites) {
    const y = screenY(site.p);
    placed.push({ x0: site.x - 8, x1: site.x + 8, y0: y - 8, y1: y + 8 });
  }
  for (const site of sites) {
    const sides: LabelSide[] = ["r", "l", "a", "b"];
    let best = sides.map((side) => ({
      side,
      n:
        count(siteLabelBox(site, side)) +
        (siteLabelBox(site, side).x1 > SHEET.X1 ? 9 : 0),
    }));
    best = best.filter((c) => c.n === Math.min(...best.map((o) => o.n)));
    site.side = best[0]?.side ?? "r";
    placed.push(siteLabelBox(site, site.side));
  }
}

type Hill = Pick<Summit, "x" | "p" | "sx" | "h">;

/** Ground height at a point: the highest hill there, in months. */
export function heightAt(hills: readonly Hill[], x: number, p: number) {
  let m = 0;
  for (const hill of hills) {
    const a = (x - hill.x) / hill.sx;
    const b = (p - hill.p) / SHEET.SPREAD;
    const v = hill.h * Math.exp(-(a * a + b * b) / 2);
    if (v > m) m = v;
  }
  return m;
}

/** "NOV 2024" for a month count. */
export const monthLabel = (m: number) =>
  `${MONTHS[((Math.floor(m) % 12) + 12) % 12]} ${Math.floor(m / 12)}`;

/** A month count as `YYYY-MM-01`, for the shared date formatters. */
export const isoMonth = (m: number) =>
  `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}-01`;

/** Roles running during month `m`. */
export const rolesRunning = (relief: Relief, m: number) =>
  relief.summits.filter((s) => s.start <= m && m < s.end);

/**
 * What the loupe reads at a point: the month and grid square, then how many
 * roles were running, or the site or summit under it.
 */
export function readout(relief: Relief, x: number, p: number) {
  const m = Math.floor(monthAt(relief, x));
  if (x >= relief.coast) {
    return {
      where: `BEYOND ${monthLabel(relief.today)}`,
      what: "Not yet surveyed",
    };
  }
  const where = `${monthLabel(m)} · GRID ${gridRef(relief, x, p)}`;
  const near = (s: { x: number; p: number }) =>
    Math.hypot(s.x - x, (s.p - p) * SHEET.YS) < 14;
  const site = relief.sites.find(near);
  if (site) return { where, what: site.name };
  const summit = relief.summits.find(near);
  if (summit) {
    return {
      where,
      what: `${summit.company}, ${summit.h} months${summit.current ? " and rising" : ""}`,
    };
  }
  const n = rolesRunning(relief, m).length;
  return {
    where,
    what: n ? `${n} role${n > 1 ? "s" : ""} running` : "Own work only",
  };
}

/** Loupe ring radii, in sheet units. */
export const LOUPE = { RX: 84, RY: 76 };

export type ReadoutPlace = {
  x: number;
  anchor: "start" | "middle" | "end";
  lines: [number, number];
};

/**
 * Where the loupe's two readout lines go, relative to the lens centre. On
 * wide screens they sit beside the lens, on the side with room. On narrow
 * screens they sit under it, or over it when under would run off the foot
 * of the sheet.
 */
export function readoutPlacement(
  x: number,
  p: number,
  narrow: boolean,
  avoid: readonly Box[] = []
): ReadoutPlace {
  if (!narrow) {
    // Beside the lens, on the side and at the height with the fewest names
    // under it (level with the centre when that is clear).
    const y = screenY(p);
    const box = (right: boolean, dy: number): Box => ({
      x0: right ? x + LOUPE.RX + 8 : x - LOUPE.RX - 168,
      x1: right ? x + LOUPE.RX + 168 : x - LOUPE.RX - 8,
      y0: y + dy - 16,
      y1: y + dy + 20,
    });
    const crowd = (right: boolean, dy: number) => {
      const b = box(right, dy);
      return (
        avoid.filter((o) => overlaps(b, o)).length +
        (b.x1 > SHEET.W || b.x0 < 0 || b.y0 < 0 || b.y1 > SHEET.H ? 9 : 0)
      );
    };
    let best = { right: true, dy: 0, n: Infinity };
    for (const dy of [0, -26, 26, -52, 52]) {
      for (const right of [true, false]) {
        const n = crowd(right, dy);
        if (n < best.n) best = { right, dy, n };
      }
    }
    return {
      x: best.right ? LOUPE.RX + 8 : -(LOUPE.RX + 8),
      anchor: best.right ? "start" : "end",
      lines: [best.dy - 4, best.dy + 14],
    };
  }
  const below: [number, number] = [LOUPE.RY + 24, LOUPE.RY + 42];
  const fits = screenY(p) + below[1] + 6 <= SHEET.H;
  return {
    x: 0,
    anchor: "middle",
    lines: fits ? below : [-(LOUPE.RY + 30), -(LOUPE.RY + 12)],
  };
}

export type Ring = { points: [number, number][]; closed: boolean };

const STEP = 10;
/** Northing range the contours (and the relief mesh) cover, past the sheet both ways. */
export const P_MIN = -80;
export const P_MAX = 540;

/**
 * Contours of the relief at `level` months, traced with marching squares
 * into rings of [x, p] points. Rings that meet the sheet edge stay open.
 */
export function contour(hills: readonly Hill[], level: number): Ring[] {
  const cols = Math.ceil((SHEET.X1 - SHEET.X0) / STEP);
  const rows = Math.ceil((P_MAX - P_MIN) / STEP);
  const xs = (i: number) => SHEET.X0 + i * STEP;
  const ps = (j: number) => P_MIN + j * STEP;
  const v: number[][] = [];
  for (let j = 0; j <= rows; j++) {
    const row: number[] = [];
    for (let i = 0; i <= cols; i++) row.push(heightAt(hills, xs(i), ps(j)));
    v.push(row);
  }

  const g = (i: number, j: number) => v[j]?.[i] ?? 0;
  // Edge ids: horizontal edge (i, j) to (i+1, j) is "h i j"; vertical is "v i j".
  const at = (key: string): [number, number] => {
    const [kind, si, sj] = key.split(" ");
    const i = Number(si);
    const j = Number(sj);
    const a = g(i, j);
    const b = kind === "h" ? g(i + 1, j) : g(i, j + 1);
    const t = (level - a) / (b - a);
    return kind === "h" ? [xs(i) + STEP * t, ps(j)] : [xs(i), ps(j) + STEP * t];
  };

  const links = new Map<string, string[]>();
  const link = (a: string, b: string) => {
    links.set(a, [...(links.get(a) ?? []), b]);
    links.set(b, [...(links.get(b) ?? []), a]);
  };

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const tl = g(i, j) >= level;
      const tr = g(i + 1, j) >= level;
      const br = g(i + 1, j + 1) >= level;
      const bl = g(i, j + 1) >= level;
      const top = `h ${i} ${j}`;
      const bottom = `h ${i} ${j + 1}`;
      const left = `v ${i} ${j}`;
      const right = `v ${i + 1} ${j}`;
      const code = (tl ? 8 : 0) | (tr ? 4 : 0) | (br ? 2 : 0) | (bl ? 1 : 0);
      const mid =
        (g(i, j) + g(i + 1, j) + g(i + 1, j + 1) + g(i, j + 1)) / 4 >= level;
      switch (code) {
        case 1:
        case 14:
          link(left, bottom);
          break;
        case 2:
        case 13:
          link(bottom, right);
          break;
        case 3:
        case 12:
          link(left, right);
          break;
        case 4:
        case 11:
          link(top, right);
          break;
        case 6:
        case 9:
          link(top, bottom);
          break;
        case 7:
        case 8:
          link(left, top);
          break;
        case 5:
          if (mid) {
            link(left, top);
            link(bottom, right);
          } else {
            link(left, bottom);
            link(top, right);
          }
          break;
        case 10:
          if (mid) {
            link(left, bottom);
            link(top, right);
          } else {
            link(left, top);
            link(bottom, right);
          }
          break;
      }
    }
  }

  const rings: Ring[] = [];
  const seen = new Set<string>();
  const walk = (startKey: string) => {
    const keys = [startKey];
    seen.add(startKey);
    let current = startKey;
    for (;;) {
      const next = (links.get(current) ?? []).find((k) => !seen.has(k));
      if (!next) break;
      seen.add(next);
      keys.push(next);
      current = next;
    }
    return keys;
  };
  // Open chains start at an end (one link); then closed loops.
  for (const [key, ends] of links) {
    if (ends.length === 1 && !seen.has(key)) {
      rings.push({ points: walk(key).map(at), closed: false });
    }
  }
  for (const key of links.keys()) {
    if (!seen.has(key)) {
      rings.push({ points: walk(key).map(at), closed: true });
    }
  }
  return rings;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * A ring as SVG path data on the sheet, at ground level (lift it with a
 * transform). Marching squares gives a polygon on a 10-unit grid; it is
 * drawn through those points as a Catmull-Rom curve, so the flat poster's
 * contours are as smooth as the relief's.
 */
export function ringPath(rings: Ring[]): string {
  return rings
    .map(({ points, closed }) => {
      const n = points.length;
      const pt = (i: number): [number, number] => {
        const k = closed ? ((i % n) + n) % n : clamp(i, 0, n - 1);
        const q = points[k] ?? [0, 0];
        return [q[0], screenY(q[1])];
      };
      if (n < 3) {
        return `M${points.map(([x, p]) => `${r1(x)} ${r1(screenY(p))}`).join("L")}`;
      }
      const [sx, sy] = pt(0);
      let d = `M${r1(sx)} ${r1(sy)}`;
      for (let i = 0; i < (closed ? n : n - 1); i++) {
        const [ax, ay] = pt(i - 1);
        const [bx, by] = pt(i);
        const [cx, cy] = pt(i + 1);
        const [ex, ey] = pt(i + 2);
        d += `C${r1(bx + (cx - ax) / 6)} ${r1(by + (cy - ay) / 6)} ${r1(cx - (ex - bx) / 6)} ${r1(cy - (ey - by) / 6)} ${r1(cx)} ${r1(cy)}`;
      }
      return closed ? `${d}Z` : d;
    })
    .join("");
}

/** The contour levels on this sheet, lowest first. */
export function levels(relief: Relief): number[] {
  const top = Math.max(0, ...relief.summits.map((s) => s.h));
  const out: number[] = [];
  for (let l = SHEET.INTERVAL; l < top; l += SHEET.INTERVAL) out.push(l);
  return out;
}

/** Heights along the east to west line through northing `p`, for a transect. */
export function profile(
  hills: readonly Hill[],
  p: number,
  x0: number,
  x1: number,
  samples = 96
): [number, number][] {
  return Array.from({ length: samples + 1 }, (_, i) => {
    const x = x0 + ((x1 - x0) * i) / samples;
    return [x, heightAt(hills, x, p)];
  });
}
