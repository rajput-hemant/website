import type { Constellation, Sky } from "./sky";

/**
 * The planisphere (docs/flavors/almanac.md): the star-finder disc the
 * projects index turns. The sky is drawn on a disc in a polar projection
 * about the north celestial pole; a fixed cover with an oval window (the
 * horizon of an observer at `LATITUDE`) shows what is up. Turning the date
 * ring turns the disc, and since a figure's right ascension comes from its
 * year, figures rise and set by their year. Pure; no DOM.
 */

/** The latitude the instrument is cut for, degrees north. */
export const LATITUDE = 40;
/** The disc's southern edge, degrees: anything further south sits on the rim. */
export const DEC_EDGE = -52;
/** The drawing's frame: a square of this many units, the pole at its centre. */
export const PLANI_SIZE = 1000;
/** The disc's radius, in drawing units; the date ring sits just outside it. */
export const DISC_R = 410;

const DEG = Math.PI / 180;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const wrap24 = (h: number) => ((h % 24) + 24) % 24;

/** Distance from the pole on the disc for a declination (equidistant). */
export const discRadius = (dec: number) =>
  (DISC_R * (90 - clamp(dec, DEC_EDGE, 90))) / (90 - DEC_EDGE);

/**
 * A point on the disc, relative to the pole, at sidereal time 0: the hour
 * angle is `-ra`, the meridian points down (south, as on a planisphere's
 * window) and east is to the left.
 */
export function discPoint(ra: number, dec: number) {
  const psi = -ra * 15 * DEG;
  const r = discRadius(dec);
  return { x: r * Math.sin(psi), y: r * Math.cos(psi) };
}

/** The disc's turn, in degrees (CSS and SVG rotate), for sidereal time `lst`. */
export const discTurn = (lst: number) => -wrap24(lst) * 15;

/** Altitude in degrees of (ra, dec) at sidereal time `lst` and latitude `lat`. */
export function altitude(ra: number, dec: number, lst: number, lat = LATITUDE) {
  const h = (lst - ra) * 15 * DEG;
  const s =
    Math.sin(lat * DEG) * Math.sin(dec * DEG) +
    Math.cos(lat * DEG) * Math.cos(dec * DEG) * Math.cos(h);
  return Math.asin(clamp(s, -1, 1)) / DEG;
}

/**
 * The window's edge on the fixed cover: the horizon, as SVG path data about
 * the drawing's centre. At each hour angle the horizon crosses declination
 * atan(-cos H / tan lat).
 */
export function horizonPath(lat = LATITUDE, steps = 144): string {
  const c = PLANI_SIZE / 2;
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const h = (i / steps) * 360 * DEG;
    const dec = Math.atan(-Math.cos(h) / Math.tan(lat * DEG)) / DEG;
    const r = discRadius(dec);
    const x = c + r * Math.sin(h);
    const y = c + r * Math.cos(h);
    d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d}Z`;
}

/** Where the horizon's four cardinal points fall on the cover, about the centre. */
export function cardinals(lat = LATITUDE) {
  const c = PLANI_SIZE / 2;
  // East and west: hour angle 6h either side, declination 0.
  const ew = discRadius(0);
  return {
    S: { x: c, y: c + discRadius(lat - 90) },
    N: { x: c, y: c - discRadius(90 - lat) },
    E: { x: c - ew, y: c },
    W: { x: c + ew, y: c },
  };
}

export type RingSlot = {
  /** The year, or null for the undated slot. */
  year: number | null;
  /** Right ascension (hours) where the slot starts and ends, and its middle. */
  from: number;
  to: number;
  mid: number;
};

/**
 * The date ring: one slot per year of the sky's span, in the order the
 * generator lays right ascension out, plus a last slot for undated figures.
 */
export function ringSlots(sky: Sky): RingSlot[] {
  const undated = sky.constellations.some((c) => c.year === null);
  const years = sky.span ? sky.span.to - sky.span.from + 1 : 0;
  const count = Math.max(1, years + (undated ? 1 : 0));
  const out: RingSlot[] = [];
  for (let s = 0; s < count; s++) {
    const from = (s / count) * 24;
    const to = ((s + 1) / count) * 24;
    out.push({
      year: sky.span && s < years ? sky.span.from + s : null,
      from,
      to,
      mid: (from + to) / 2,
    });
  }
  return out;
}

/** The ring's slot under sidereal time `lst`. */
export function slotAt(slots: readonly RingSlot[], lst: number) {
  const h = wrap24(lst);
  return slots.find((s) => h >= s.from && h < s.to) ?? slots.at(-1) ?? null;
}

/** "2023", "early 2023", "late 2023", or "the undated" for sidereal time `lst`. */
export function ringReading(slots: readonly RingSlot[], lst: number): string {
  const slot = slotAt(slots, lst);
  if (!slot) return "";
  if (slot.year === null) return "the undated";
  const t = (wrap24(lst) - slot.from) / (slot.to - slot.from || 1);
  const part = t < 0.34 ? "early " : t > 0.66 ? "late " : "";
  return `${part}${slot.year}`;
}

/** The sidereal time the index opens at: the middle of the latest dated year. */
export function defaultLst(sky: Sky): number {
  const slots = ringSlots(sky);
  const dated = slots.filter((s) => s.year !== null);
  return Math.round((dated.at(-1)?.mid ?? slots[0]?.mid ?? 0) * 10) / 10;
}

/** Catalogue indices of the figures above the horizon at `lst` (by their centre). */
export function figuresUp(sky: Sky, lst: number, lat = LATITUDE): number[] {
  return sky.constellations
    .filter((c) => altitude(c.ra, c.dec, lst, lat) > 0)
    .map((c) => c.index);
}

export type RiseSet =
  | { kind: "circumpolar"; transit: number }
  | { kind: "never"; transit: number }
  | { kind: "rises"; rise: number; transit: number; set: number };

/**
 * When a declination rises, transits and sets, as sidereal times: the hour
 * angle of the horizon is acos(-tan lat tan dec) either side of transit.
 */
export function riseSet(ra: number, dec: number, lat = LATITUDE): RiseSet {
  const x = -Math.tan(lat * DEG) * Math.tan(dec * DEG);
  const transit = wrap24(ra);
  if (x <= -1) return { kind: "circumpolar", transit };
  if (x >= 1) return { kind: "never", transit };
  const h0 = Math.acos(x) / DEG / 15;
  return {
    kind: "rises",
    rise: wrap24(ra - h0),
    transit,
    set: wrap24(ra + h0),
  };
}

/** Hours above the horizon per turn of the disc, from a rise and set. */
export function hoursUp(rs: RiseSet): number {
  if (rs.kind === "circumpolar") return 24;
  if (rs.kind === "never") return 0;
  return wrap24(rs.set - rs.rise);
}

/**
 * How much a figure is drawn larger than the sky about its centre: at the
 * disc's scale a figure would be a few pixels across, so the finder draws
 * each one as a chart symbol, in place and in shape, enlarged.
 */
export const FIGURE_SCALE = 2.2;

/** A constellation's lines on the disc, relative to the pole at sidereal time 0. */
export function discFigure(c: Constellation, scale = FIGURE_SCALE) {
  const centre = discPoint(c.ra, c.dec);
  const stars = c.stars.map((s) => {
    const p = discPoint(s.ra, s.dec);
    return {
      x: centre.x + (p.x - centre.x) * scale,
      y: centre.y + (p.y - centre.y) * scale,
      mag: s.mag,
    };
  });
  const lines = c.edges.flatMap(([a, z]) => {
    const p = stars[a];
    const q = stars[z];
    return p && q ? [{ x1: p.x, y1: p.y, x2: q.x, y2: q.y }] : [];
  });
  return { stars, lines, centre };
}
