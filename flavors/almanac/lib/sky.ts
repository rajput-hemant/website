/**
 * The Almanac's sky, generated from the data (docs/flavors/almanac.md). One
 * deterministic generator feeds the live sphere, the static SVG plate, the
 * print and the picker's specimen, so every view of the sky is the same sky.
 *
 * - Each project is a constellation: one star per stack item, the first item
 *   brightest (alpha), brightness from the project's status.
 * - Right ascension comes from the project's year: the epoch's years share
 *   the 24 hours in order, undated projects take the last slot.
 * - Declination is the status, as a metaphor: what is active rides high in
 *   the north, what is archived has set below the equator.
 * - The field stars are seeded from a constant, so the night is the same for
 *   every visitor and every build.
 *
 * No three.js and no DOM: pure numbers, safe on the server.
 */

/** What the generator reads from a project; anything else is ignored. */
export type SkyProject = {
  slug: string;
  name: string;
  stack: readonly string[];
  status: string;
  year: unknown;
};

export type Vec3 = { x: number; y: number; z: number };

export type ConstellationStar = Vec3 & {
  /** The stack item this star stands for. */
  name: string;
  /** Bayer letter, by brightness: alpha first. */
  bayer: string;
  /** Visual magnitude: smaller is brighter. */
  mag: number;
  ra: number;
  dec: number;
};

export type Constellation = {
  /** Position in the catalogue, from 0. */
  index: number;
  slug: string;
  name: string;
  /** Three capitals, unique in the catalogue: `INF`. */
  abbr: string;
  /** Catalogue designation: `C 03`. */
  designation: string;
  status: SkyStatus;
  /** Right ascension of the figure's centre, in hours. */
  ra: number;
  /** Declination of the figure's centre, in degrees. */
  dec: number;
  centre: Vec3;
  stars: ConstellationStar[];
  /** The figure's lines, as pairs of indices into `stars`; a tree. */
  edges: [number, number][];
  /** Its brightest star's magnitude. */
  mag: number;
  /** The year it stands at, or null when undated. */
  year: number | null;
};

export type FieldStar = Vec3 & {
  mag: number;
  /** Distance from the observer, for the live sky's parallax. */
  depth: number;
};

export type Sky = {
  constellations: Constellation[];
  field: FieldStar[];
  /** First and last dated year, or null when nothing is dated. */
  span: { from: number; to: number } | null;
};

export type SkyStatus =
  "active" | "maintained" | "wip" | "archived" | "unknown";

/** Radius of the celestial sphere the live scene draws on. */
export const SPHERE = 50;
/** How many field stars the full sky holds; tiers draw a prefix of them. */
export const FIELD_STARS = 3600;
/** The faintest magnitude drawn. */
export const MAG_LIMIT = 6.5;

const DEG = Math.PI / 180;
const GREEK = [..."αβγδεζηθικλμνξοπρστυφχψω"];

export const statusOf = (status: unknown): SkyStatus =>
  status === "active" ||
  status === "maintained" ||
  status === "wip" ||
  status === "archived"
    ? status
    : "unknown";

/** Declination band per status: rising things ride high. */
const BAND: Record<SkyStatus, number> = {
  active: 42,
  maintained: 20,
  wip: 2,
  archived: -24,
  unknown: -8,
};

/** The alpha star's magnitude per status. */
const BRIGHTEST: Record<SkyStatus, number> = {
  active: 0.4,
  maintained: 0.9,
  wip: 1.6,
  archived: 2.3,
  unknown: 2.8,
};

/** FNV-1a over UTF-16 code units: stable for any string, unicode included. */
export function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: a small, fast, seeded PRNG in [0, 1). */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** A finite year, or null for anything else (strings, NaN, fractions). */
export function yearOf(value: unknown): number | null {
  const n = typeof value === "string" ? Number(value.trim()) : value;
  return typeof n === "number" && Number.isInteger(n) && n > 0 && n < 10000
    ? n
    : null;
}

/**
 * The direction of right ascension `ra` (hours) and declination `dec`
 * (degrees), with +y the celestial pole. RA runs to the left (east) as seen
 * from inside, as on the sky, and RA 0 sits straight ahead (-z).
 */
export function direction(ra: number, dec: number): Vec3 {
  const a = ra * 15 * DEG;
  const d = dec * DEG;
  return {
    x: -Math.cos(d) * Math.sin(a),
    y: Math.sin(d),
    z: -Math.cos(d) * Math.cos(a),
  };
}

/** Right ascension (hours, 0..24) and declination (degrees) of a direction. */
export function equatorial(v: Vec3): { ra: number; dec: number } {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  const dec = Math.asin(clamp(v.y / len, -1, 1)) / DEG;
  let ra = Math.atan2(-v.x, -v.z) / DEG / 15;
  if (ra < 0) ra += 24;
  return { ra, dec };
}

/** Three letters per figure, unique across the catalogue. */
export function abbreviations(names: readonly string[]): string[] {
  const used = new Set<string>();
  return names.map((name, i) => {
    const words = name
      .normalize("NFKD")
      .replace(/\p{M}+/gu, "")
      .toLocaleUpperCase("en")
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean);
    const letters = words.join("");
    const candidates: string[] = [];
    const glyphs = [...letters];
    if (glyphs.length >= 3) candidates.push(glyphs.slice(0, 3).join(""));
    if (words.length > 1) {
      const initials = words.map((w) => [...w][0] ?? "").join("");
      const last = [...(words.at(-1) ?? "")];
      candidates.push((initials + last.slice(1).join("")).slice(0, 3));
      candidates.push(
        [...(words[0] ?? "")].slice(0, 2).join("") +
          ([...initials].at(-1) ?? "")
      );
    }
    for (let j = 3; j < glyphs.length; j++) {
      candidates.push(`${glyphs[0] ?? ""}${glyphs[1] ?? ""}${glyphs[j] ?? ""}`);
    }
    const pick = candidates.find((c) => [...c].length === 3 && !used.has(c));
    const base = [...glyphs, "X", "X"].slice(0, 2).join("");
    let abbr = pick ?? "";
    for (let k = i; !abbr || used.has(abbr); k++) {
      abbr = `${base}${String.fromCharCode(65 + (k % 26))}`.slice(0, 3);
      if (k > i + 52) abbr = `C${String(i).padStart(2, "0")}`;
    }
    used.add(abbr);
    return abbr;
  });
}

/** Bayer letter `n` (from 0): Greek, then numbered past omega. */
export const bayer = (n: number) => GREEK[n] ?? String(n + 1);

/** A point `angle` degrees round and `dist` degrees out from (ra, dec). */
function offset(ra: number, dec: number, angle: number, dist: number) {
  const c = direction(ra, dec);
  // East and north unit vectors at the centre (east is +ra, to the left).
  const a = ra * 15 * DEG;
  const d = dec * DEG;
  const east = { x: -Math.cos(a), y: 0, z: Math.sin(a) };
  const north = {
    x: Math.sin(d) * Math.sin(a),
    y: Math.cos(d),
    z: Math.sin(d) * Math.cos(a),
  };
  const r = dist * DEG;
  const t = angle * DEG;
  const e = Math.sin(r) * Math.cos(t);
  const n = Math.sin(r) * Math.sin(t);
  const k = Math.cos(r);
  return equatorial({
    x: c.x * k + east.x * e + north.x * n,
    y: c.y * k + east.y * e + north.y * n,
    z: c.z * k + east.z * e + north.z * n,
  });
}

/** The RA (hours) each constellation centres on, from its year. */
function rightAscensions(years: readonly (number | null)[]) {
  const dated = years.filter((y): y is number => y !== null);
  const from = dated.length ? Math.min(...dated) : 0;
  const to = dated.length ? Math.max(...dated) : -1;
  const slots =
    Math.max(0, to - from + 1) + (dated.length < years.length ? 1 : 0);
  const slotOf = (y: number | null) => (y === null ? slots - 1 : y - from);
  const counts = new Map<number, number>();
  for (const y of years) {
    const s = slotOf(y);
    counts.set(s, (counts.get(s) ?? 0) + 1);
  }
  const seen = new Map<number, number>();
  const ras = years.map((y) => {
    const s = slotOf(y);
    const k = seen.get(s) ?? 0;
    seen.set(s, k + 1);
    const inSlot = (k + 0.5) / (counts.get(s) ?? 1);
    // Leave a margin at each slot's edges so neighbouring years never touch.
    return ((s + 0.12 + inSlot * 0.76) / Math.max(1, slots)) * 24;
  });
  return { ras, span: dated.length ? { from, to } : null };
}

function figure(
  project: SkyProject,
  index: number,
  abbr: string,
  ra: number
): Constellation {
  const status = statusOf(project.status);
  const seed = hash(`${project.slug}\u0000${project.name}\u0000${index}`);
  const rand = random(seed);
  const dec = clamp(BAND[status] + (rand() - 0.5) * 22, -62, 62);
  const items = project.stack.length ? project.stack : [project.name || abbr];
  // A tree grown outward: each star hangs off an earlier one, mostly the last.
  type Seat = { ra: number; dec: number; parent: number };
  const seats: Seat[] = [{ ra, dec, parent: -1 }];
  let heading = rand() * 360;
  for (let i = 1; i < items.length; i++) {
    const parent = i > 2 && rand() < 0.3 ? Math.floor(rand() * (i - 1)) : i - 1;
    const from = seats[parent] ?? seats[0] ?? { ra, dec, parent: -1 };
    heading += (rand() - 0.5) * 140;
    const step = 2.6 + rand() * 3.4;
    const at = offset(from.ra, from.dec, heading, step);
    seats.push({ ra: at.ra, dec: clamp(at.dec, -72, 72), parent });
  }
  // Centre the figure on its seat: the mean direction becomes the aim.
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const s of seats) {
    const v = direction(s.ra, s.dec);
    cx += v.x;
    cy += v.y;
    cz += v.z;
  }
  const centre = equatorial({ x: cx, y: cy, z: cz });
  const base = BRIGHTEST[status];
  const stars = items.map((name, i): ConstellationStar => {
    const s = seats[i] ?? seats[0] ?? { ra, dec, parent: -1 };
    const v = direction(s.ra, s.dec);
    return {
      ...v,
      name,
      bayer: bayer(i),
      mag:
        Math.round(clamp(base + i * 0.42 + rand() * 0.25, -1, 5.2) * 100) / 100,
      ra: s.ra,
      dec: s.dec,
    };
  });
  const edges: [number, number][] = [];
  seats.forEach((s, i) => {
    if (s.parent >= 0) edges.push([s.parent, i]);
  });
  return {
    index,
    slug: project.slug,
    name: project.name || abbr,
    abbr,
    designation: `C ${String(index + 1).padStart(2, "0")}`,
    status,
    ra: centre.ra,
    dec: centre.dec,
    centre: direction(centre.ra, centre.dec),
    stars,
    edges,
    mag: stars.reduce((m, s) => Math.min(m, s.mag), Number.POSITIVE_INFINITY),
    year: yearOf(project.year),
  };
}

/**
 * The field: a constant seed, so the same night for everyone. Two in five
 * stars crowd a tilted band (a galaxy's plane); magnitudes follow a steep
 * power law, so most are faint and a few are bright.
 */
function field(count: number): FieldStar[] {
  const rand = random(hash("almanac field, epoch J2000"));
  const stars: FieldStar[] = [];
  const tilt = 62 * DEG;
  for (let i = 0; i < count; i++) {
    let x: number;
    let y: number;
    let z: number;
    if (rand() < 0.4) {
      // Gaussian latitude about the band (Box-Muller), uniform longitude.
      const g =
        Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
      const b = g * 11 * DEG;
      const l = rand() * Math.PI * 2;
      const bx = Math.cos(b) * Math.cos(l);
      const by = Math.sin(b);
      const bz = Math.cos(b) * Math.sin(l);
      x = bx;
      y = by * Math.cos(tilt) - bz * Math.sin(tilt);
      z = by * Math.sin(tilt) + bz * Math.cos(tilt);
    } else {
      y = rand() * 2 - 1;
      const phi = rand() * Math.PI * 2;
      const r = Math.sqrt(1 - y * y);
      x = r * Math.cos(phi);
      z = r * Math.sin(phi);
    }
    const mag = Math.round((MAG_LIMIT - 5.6 * Math.pow(rand(), 5)) * 100) / 100;
    const depth = Math.round(SPHERE * (0.74 + rand() * 0.6) * 100) / 100;
    stars.push({ x, y, z, mag, depth });
  }
  return stars;
}

/** Built once per process, brightest first (a tier draws a prefix): the field never depends on the data. */
let cachedField: FieldStar[] | null = null;

/** The whole sky for these projects, in catalogue order. Deterministic. */
export function generateSky(projects: readonly SkyProject[]): Sky {
  const years = projects.map((p) => yearOf(p.year));
  const { ras, span } = rightAscensions(years);
  const abbrs = abbreviations(projects.map((p) => p.name || p.slug));
  cachedField ??= field(FIELD_STARS).sort((a, b) => a.mag - b.mag);
  return {
    constellations: projects.map((p, i) =>
      figure(p, i, abbrs[i] ?? "UNK", ras[i] ?? 0)
    ),
    field: cachedField,
    span,
  };
}

/** The constellation a board names, by slug; null for none or unknown. */
export function findConstellation(sky: Sky, slug: string | null) {
  if (slug === null) return null;
  return sky.constellations.find((c) => c.slug === slug) ?? null;
}

/** A star's disc diameter in plate units (1200 across), from its magnitude. */
export function starSize(mag: number): number {
  return clamp(2.4 + (MAG_LIMIT - mag) * 1.9, 2.4, 16);
}

const pad = (n: number) => String(n).padStart(2, "0");

/** `04h 12m`, rounded to the minute, never broken across lines. */
export function formatRa(ra: number): string {
  const total = Math.round((((ra % 24) + 24) % 24) * 60) % (24 * 60);
  return `${pad(Math.floor(total / 60))}h\u00a0${pad(total % 60)}m`;
}

/**
 * `+32° 10′` with a true minus sign, never broken across lines; a value
 * that rounds to zero is `+00° 00′`, never a minus zero.
 */
export function formatDec(dec: number): string {
  const total = Math.round(Math.abs(dec) * 60);
  const sign = dec < 0 && total > 0 ? "\u2212" : "+";
  return `${sign}${pad(Math.floor(total / 60))}°\u00a0${pad(total % 60)}′`;
}

/** Spoken coordinates for a live region: `4 hours 12 minutes, plus 32 degrees`. */
export function speakCoordinates(ra: number, dec: number): string {
  const total = Math.round((((ra % 24) + 24) % 24) * 60) % (24 * 60);
  const degrees = Math.round(Math.abs(dec));
  const sign = degrees === 0 ? "" : dec < 0 ? "minus " : "plus ";
  return `right ascension ${Math.floor(total / 60)} hours ${total % 60} minutes, declination ${sign}${degrees} degrees`;
}

/** Magnitude to one decimal with a true minus sign. */
export const formatMag = (mag: number) =>
  `${mag < 0 ? "\u2212" : ""}${Math.abs(mag).toFixed(1)}`;

/** The epoch as a decimal Julian year, `J2026.96`. */
export function epoch(date: Date): string {
  const y = date.getUTCFullYear();
  const start = Date.UTC(y, 0, 1);
  const end = Date.UTC(y + 1, 0, 1);
  const frac = (date.getTime() - start) / (end - start);
  return `J${(y + frac).toFixed(2)}`;
}
