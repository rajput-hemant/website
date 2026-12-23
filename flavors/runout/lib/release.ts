import type { Experience, Project } from "@/lib/data/types";

/**
 * The catalogue model: every project is a release with a catalogue number,
 * two sides of bands cut from its stack, a matrix number per side and a
 * pressing state. Pure and deterministic, so the server's SVG sleeve, the
 * picker specimen and the live record are drawn from the same numbers.
 */

/** FNV-1a over UTF-16 code units: stable across server and client. */
export function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: a small seeded generator, 0..1. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** User-perceived characters, so a flag or an accented letter counts once. */
export function graphemes(text: string): string[] {
  return Array.from(segmenter.segment(text), (s) => s.segment);
}

export type Side = "A" | "B";

export type Pressing = {
  /** The label word: "In print", "Test pressing". */
  word: string;
  /** Plain meaning, for the title attribute and screen readers. */
  meaning: string;
  /** Whether the release is still being worked on or played. */
  live: boolean;
};

const PRESSINGS: Record<string, Pressing> = {
  active: { word: "In print", meaning: "Active", live: true },
  maintained: {
    word: "Kept in print",
    meaning: "Maintained",
    live: true,
  },
  wip: { word: "Test pressing", meaning: "In progress", live: true },
  archived: { word: "Out of print", meaning: "Archived", live: false },
};

const UNLISTED: Pressing = {
  word: "Unlisted",
  meaning: "Status unknown",
  live: false,
};

/** The pressing state for any status, known or not. */
export function pressing(status: unknown): Pressing {
  return typeof status === "string" && Object.hasOwn(PRESSINGS, status)
    ? (PRESSINGS[status] ?? UNLISTED)
    : UNLISTED;
}

/** The pressing states in catalogue order, for the legend. */
export const pressingOrder = ["active", "maintained", "wip", "archived"];

/** A year that can be printed, or null: rejects NaN, strings and 0. */
export function cleanYear(year: unknown): number | null {
  const n = typeof year === "string" ? Number(year.trim()) : year;
  return typeof n === "number" && Number.isInteger(n) && n > 0 && n < 10000
    ? n
    : null;
}

export const yearLabel = (year: number | null) =>
  year === null ? "Undated" : String(year);

/** The imprint's letters: the owner's initials, or "RO" when there are none. */
export function imprint(initials: string): string {
  const letters = graphemes(initials.trim())
    .filter((g) => /[\p{L}\p{N}]/u.test(g))
    .join("")
    .toLocaleUpperCase();
  return letters || "RO";
}

/** The label's name, from the owner's initials: "HR Records". */
export const labelName = (initials: string) => `${imprint(initials)} Records`;

export type Track = {
  /** "A1", "B3". */
  code: string;
  side: Side;
  name: string;
};

/** A band of grooves on one side, as fractions of the record's radius. */
export type Band = {
  inner: number;
  outer: number;
  /** 0..1: how loud the band is cut, which changes its sheen. */
  level: number;
  /** Per-band phase for the angular variation. */
  phase: number;
  /** Index into the side's tracks; several merge into the last band past the cap. */
  track: number;
};

/** The geometry of a record face, as fractions of the outer radius. */
export const RECORD = {
  /** Paper label. */
  label: 0.34,
  /** Where the run-out area starts, outside the label. */
  runout: 0.43,
  /** Program area: from the run-out to the lead-in. */
  programInner: 0.445,
  programOuter: 0.962,
  /** Smooth land between bands. */
  land: 0.011,
  /** Bands per side the shader carries. */
  maxBands: 12,
};

/**
 * Where on a band's width the stylus sits for `at` (0..1 into the band):
 * a fraction from its outer edge, kept clear of the land either side.
 */
export function stylusDepth(at: number): number {
  const a = Number.isFinite(at) ? Math.min(1, Math.max(0, at)) : 0;
  return 0.08 + 0.84 * a;
}

/** The stack as clean, distinct names: empty or blank items are dropped. */
export function cleanStack(stack: unknown): string[] {
  if (!Array.isArray(stack)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of stack) {
    if (typeof item !== "string") continue;
    const name = item.trim();
    const key = name.toLocaleLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return out;
}

/** Side A takes the first half of the stack (rounded up), side B the rest. */
export function tracksOf(stack: readonly string[]): Record<Side, Track[]> {
  const split = Math.ceil(stack.length / 2);
  const make = (side: Side, names: readonly string[]) =>
    names.map((name, i) => ({ code: `${side}${i + 1}`, side, name }));
  return {
    A: make("A", stack.slice(0, split)),
    B: make("B", stack.slice(split)),
  };
}

/**
 * Cuts a side's tracks into bands across the program area. A band's width
 * follows the length of its name (a longer credit, a longer cut), clamped,
 * so no band is a sliver. A side with no tracks is one smooth band at level
 * 0: a blank side still has a groove.
 */
export function bandsFor(tracks: readonly Track[], seed: number): Band[] {
  const { programInner, programOuter, land, maxBands } = RECORD;
  const rand = seeded(seed);
  if (tracks.length === 0) {
    return [
      {
        inner: programInner,
        outer: programOuter,
        level: 0,
        phase: rand() * 6.283,
        track: -1,
      },
    ];
  }
  const shown = tracks.slice(0, maxBands);
  const weights = shown.map((track, i) => {
    // Past the cap, the last band carries every remaining track.
    const names =
      i === maxBands - 1 ? tracks.slice(i).map((t) => t.name) : [track.name];
    const length = names.reduce((sum, n) => sum + graphemes(n).length, 0);
    return Math.min(16, Math.max(4, length));
  });
  const total = weights.reduce((sum, w) => sum + w, 0);
  const span = programOuter - programInner - land * (shown.length - 1);
  // Side A plays from the outside in, so band 1 is outermost.
  let outer = programOuter;
  return shown.map((_, i) => {
    const width = (span * (weights[i] ?? 0)) / total;
    const band: Band = {
      inner: outer - width,
      outer,
      level: 0.35 + rand() * 0.65,
      phase: rand() * 6.283,
      track: i,
    };
    outer -= width + land;
    return band;
  });
}

export type Release = {
  /** 1-based position in the catalogue (year, then name). */
  n: number;
  /** "HR 1003". */
  catalogue: string;
  /** "r1003": a stable, ASCII id for the DOM and view-transition names. */
  key: string;
  slug: string;
  title: string;
  tagline: string;
  year: number | null;
  pressing: Pressing;
  status: string;
  tracks: Record<Side, Track[]>;
  /** The matrix number scratched into each side's run-out. */
  matrix: Record<Side, string>;
  seed: number;
  featured: boolean;
};

/** The pressing number: 1001 for the first release in the catalogue. */
export const releaseNumber = (n: number) => 1000 + n;

/**
 * Every project as a release, in the order given (pass the catalogue order).
 * Catalogue numbers count from 1001. A missing slug or name still gets a
 * stable seed from its position.
 */
export function releasesOf(
  projects: readonly Project[],
  initials: string
): Release[] {
  const prefix = imprint(initials);
  return projects.map((project, i) => {
    const n = i + 1;
    const number = releaseNumber(n);
    const catalogue = `${prefix} ${number}`;
    const title = project.name.trim() || "Untitled";
    const seed = hash(`${project.slug}|${title}|${n}`);
    const cut = (seed % 1296).toString(36).toUpperCase().padStart(2, "0");
    return {
      n,
      catalogue,
      key: `r${number}`,
      slug: project.slug,
      title,
      tagline: project.tagline,
      year: cleanYear(project.year),
      pressing: pressing(project.status),
      status: typeof project.status === "string" ? project.status : "",
      tracks: tracksOf(cleanStack(project.stack)),
      matrix: { A: `${catalogue} A ${cut}`, B: `${catalogue} B ${cut}` },
      seed,
      featured: project.featured,
    };
  });
}

/** The release a project page shows, by slug, or null. */
export function releaseBySlug(releases: readonly Release[], slug: string) {
  return releases.find((r) => r.slug === slug) ?? null;
}

/** "2021 to 2023", "2024 to now", or one year. */
export function yearsSpan(start: number, end: number | null): string {
  if (end === null) return `${start} to now`;
  return start === end ? String(start) : `${start} to ${end}`;
}

/** A role's calendar years, one band each on its disc. Unparsable dates give one. */
export function roleYears(
  role: Pick<Experience, "startDate" | "endDate">,
  today: Date
): { from: number; to: number; current: boolean } {
  const from = cleanYear(Number.parseInt(role.startDate.slice(0, 4), 10));
  const current = !role.endDate;
  const to = current
    ? today.getFullYear()
    : cleanYear(Number.parseInt((role.endDate ?? "").slice(0, 4), 10));
  const start = from ?? to ?? today.getFullYear();
  const end = Math.max(start, to ?? start);
  return { from: start, to: end, current };
}

/** "Side A", spelled for the label and for screen readers. */
export const sideName = (side: Side) => `Side ${side}`;

/** The other side. */
export const flip = (side: Side): Side => (side === "A" ? "B" : "A");

/** Every track on both sides, A first. */
export const allTracks = (release: Pick<Release, "tracks">) => [
  ...release.tracks.A,
  ...release.tracks.B,
];

/**
 * The site's host for print ("example.com"), or null when it is not a
 * public one (localhost, a bare IP, a .local or .test name), which is never
 * printed.
 */
export function publicHost(url: string): string | null {
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return null;
  }
  const local =
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".test") ||
    host.endsWith(".internal") ||
    /^[\d.]+$/.test(host) ||
    host.includes(":");
  return local || !host.includes(".") ? null : host.replace(/^www\./, "");
}
