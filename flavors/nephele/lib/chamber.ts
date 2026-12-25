/**
 * The cloud chamber (Lab): C. T. R. Wilson's expansion chamber, the jar
 * in which he made clouds to order. Drawing the piston down expands the
 * damp air and cools it; past an expansion of about 1.25 the vapour is
 * supersaturated and condenses on the ions a particle leaves behind, so
 * its path shows as a line of droplets, lit from the side over black.
 *
 * Here every study in the lab leaves its track from the source at the
 * rim. The kind of track follows the study's state, as the kinds of
 * radiation differ in the chamber: a live study is a short, straight,
 * dense track (an alpha), one in progress curls and thins (a beta in the
 * field), an archived one is faint and spread, as an old track diffuses.
 * Each of its tags strikes a short branch off the track (a delta ray),
 * named. Where a track runs and how it wanders comes from the slug, so a
 * study's track is always the same. Pure, so the server draws the
 * chamber and the page's binder works the piston by the same numbers.
 */
import { hashString, sequence } from "./atlas/hash";

/** The chamber's own units: a square viewBox with the jar's floor in a circle. */
export const CH_SIZE = 600;
export const CH_C = 300;
export const CH_R = 262;

/** The expansion ratio, in hundredths, the piston runs over. */
export const EXP_MIN = 100;
export const EXP_MAX = 130;
/** Wilson's threshold for condensing on ions, about 1.25. */
export const EXP_THRESHOLD = 125;
/** Where the piston stands at rest: just past the threshold, the tracks shown. */
export const EXP_REST = 127;

export type TrackKind = "alpha" | "beta" | "faint";

export const kindOf = (status: string): TrackKind =>
  status === "live" ? "alpha" : status === "in-progress" ? "beta" : "faint";

export const KIND_NAMES: Record<TrackKind, string> = {
  alpha: "Straight and dense: a live study",
  beta: "Curled and thin: a study in progress",
  faint: "Faint and spread: an archived study",
};

export type End = "start" | "end";

export type Drop = { x: number; y: number; r: number; d: number };

export type Track = {
  slug: string;
  kind: TrackKind;
  drops: Drop[];
  /** One branch for each tag: its droplets and where its name is set. */
  rays: { tag: string; drops: Drop[]; x: number; y: number; end: End }[];
  /** Where the study's name is set, by the track's far end. */
  label: { x: number; y: number; end: End };
};

/** The source: a needle through the rim on the lamp's side. */
export const SOURCE = { x: CH_C - CH_R + 18, y: CH_C + 34 };

const SPEC: Record<
  TrackKind,
  { length: number; step: number; r: number; spread: number; curl: number }
> = {
  alpha: { length: 280, step: 4.2, r: 2.4, spread: 1.6, curl: 0 },
  beta: { length: 400, step: 9, r: 1.5, spread: 1.2, curl: 1 / 190 },
  faint: { length: 270, step: 7, r: 3.6, spread: 5, curl: 0 },
};

const round = (n: number) => Math.round(n * 10) / 10;

/** Whether a point lies on the jar's floor, with a margin. */
const inside = (x: number, y: number, margin = 8) =>
  Math.hypot(x - CH_C, y - CH_C) <= CH_R - margin;

/**
 * Lays droplets along a path from (x, y) heading `angle` (radians),
 * turning by `curl` a unit of length, for `length` units. `d` is each
 * droplet's order along the path, for the binder's condensing wave.
 */
function walk(
  rand: () => number,
  x0: number,
  y0: number,
  angle0: number,
  length: number,
  step: number,
  r: number,
  spread: number,
  curl: number,
  d0 = 0
): { drops: Drop[]; x: number; y: number; angle: number } {
  const drops: Drop[] = [];
  let x = x0;
  let y = y0;
  let angle = angle0;
  for (let s = 0, k = 0; s < length; s += step, k++) {
    angle += curl * step;
    x += Math.cos(angle) * step;
    y += Math.sin(angle) * step;
    if (!inside(x, y)) break;
    const off = (rand() - 0.5) * 2 * spread;
    drops.push({
      x: round(x - Math.sin(angle) * off),
      y: round(y + Math.cos(angle) * off),
      r: round(r * (0.7 + rand() * 0.6)),
      d: d0 + k,
    });
  }
  return { drops, x, y, angle };
}

/**
 * The tracks of the lab's studies, newest first as given. They fan out
 * from the source across the floor, each turned a little by its slug.
 */
export function tracksOf(
  studies: readonly {
    slug: string;
    status: string;
    tags: readonly string[];
    title?: string;
  }[]
): Track[] {
  const n = studies.length;
  return studies.map((study, i) => {
    const kind = kindOf(study.status);
    const spec = SPEC[kind];
    const rand = sequence(hashString(study.slug));
    // Into the chamber, the fan opening wider the more studies there are.
    const fan = n > 1 ? (i / (n - 1) - 0.5) * Math.min(1.5, 0.42 * n) : 0;
    const angle = -0.12 + fan + (rand() - 0.5) * 0.14;
    const sign = rand() < 0.5 ? -1 : 1;
    const main = walk(
      rand,
      SOURCE.x,
      SOURCE.y,
      angle,
      spec.length,
      spec.step,
      spec.r,
      spec.spread,
      spec.curl * sign
    );
    const k = study.tags.length;
    const rays = study.tags.map((tag, t) => {
      const at =
        main.drops[Math.floor(((t + 1) / (k + 1)) * main.drops.length)];
      const side = t % 2 === 0 ? -1 : 1;
      const heading =
        angle +
        side * (1.05 + rand() * 0.35) +
        (kind === "beta" ? sign * 0.4 : 0);
      const ray = walk(
        rand,
        at?.x ?? SOURCE.x,
        at?.y ?? SOURCE.y,
        heading,
        40 + rand() * 14,
        5,
        1.2,
        0.8,
        side * 0.022,
        at?.d ?? 0
      );
      const lx = ray.x + Math.cos(ray.angle) * 8;
      const ly = ray.y + Math.sin(ray.angle) * 8 + 4;
      const end: End = Math.cos(ray.angle) < 0 ? "end" : "start";
      return { tag, drops: ray.drops, x: round(lx), y: round(ly), end };
    });
    // The name runs on from the track's far end when the floor has room
    // for it (about 8.4 units a letter and the year), else it is set over the end,
    // reading back along the track.
    const last = main.drops[main.drops.length - 1];
    const ex = last?.x ?? CH_C;
    const ey = last?.y ?? CH_C;
    const ux = Math.cos(main.angle);
    const uy = Math.sin(main.angle);
    const width = (study.title?.length ?? 12) * 8.4 + 44;
    const right = ux >= 0;
    const ahead = { x: ex + (right ? 12 : -12), y: ey + 5 };
    const room = inside(ahead.x + (right ? width : -width), ahead.y, 4);
    const up = right ? 1 : -1;
    const label = room
      ? { ...ahead, end: right ? "start" : "end" }
      : {
          x: ex + uy * 18 * up,
          y: ey - ux * 18 * up,
          end: right ? "end" : "start",
        };
    return {
      slug: study.slug,
      kind,
      drops: main.drops,
      rays,
      label: {
        x: round(label.x),
        y: round(label.y),
        end: label.end === "end" ? "end" : "start",
      },
    };
  });
}

/**
 * The chamber's own fog: the few droplets that form on dust anywhere in
 * the jar once it is expanded. Fixed, so the chamber is drawn the same.
 */
export function fogOf(count = 44): Drop[] {
  const rand = sequence(hashString("wilson"));
  const drops: Drop[] = [];
  while (drops.length < count) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * (CH_R - 16);
    drops.push({
      x: round(CH_C + Math.cos(a) * r),
      y: round(CH_C + Math.sin(a) * r),
      r: round(0.7 + rand() * 0.9),
      d: Math.floor(rand() * 40),
    });
  }
  return drops;
}

/**
 * How far the vapour has condensed, 0 to 1, at an expansion (hundredths):
 * nothing below the threshold, then the droplets grow over the next few.
 */
export const condensed = (exp: number) =>
  Math.min(1, Math.max(0, (exp - EXP_THRESHOLD + 1) / 3));

/** The expansion as the chamber's gauge reads it, "1.27". */
export const ratioOf = (exp: number) => (exp / 100).toFixed(2);

/** What the chamber shows at an expansion, in words for the slider. */
export function stateOf(exp: number): string {
  if (exp < EXP_THRESHOLD - 3) return "the air holds its vapour";
  if (exp < EXP_THRESHOLD) return "near saturation, nothing condenses yet";
  return "supersaturated, the tracks condense";
}

/*
 * The register's works cross the jar too. A cloud chamber is never empty:
 * rays from outside cross it on every expansion, from anywhere on its
 * wall. Here those rays are the register's works, a few to an expansion,
 * so expanding again catches the next few, until every work has crossed
 * and the round begins again. Each comes in through the wall and runs
 * across the floor; how it looks follows its state as the studies' tracks
 * do (a running work dense and straight, one in progress curled, an
 * archived one faint), and where it enters comes from its slug, so a
 * work's ray is always drawn the same.
 */

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Works caught on one expansion. */
export const PER_EXPANSION = 3;

export type Crossing = {
  slug: string;
  kind: TrackKind;
  /** Which expansion of the round catches it, from 0. */
  round: number;
  drops: Drop[];
  label: { x: number; y: number; end: End };
};

export const workKind = (status: string): TrackKind =>
  status === "active" || status === "maintained"
    ? "alpha"
    : status === "wip"
      ? "beta"
      : "faint";

const CROSS: Record<
  TrackKind,
  { step: number; r: number; spread: number; curl: number }
> = {
  alpha: { step: 5, r: 1.9, spread: 1.2, curl: 0 },
  beta: { step: 9, r: 1.4, spread: 1, curl: 1 / 300 },
  faint: { step: 8, r: 3, spread: 4, curl: 0 },
};

/** How many expansions a round takes to catch every work. */
export const roundsOf = (works: number, per = PER_EXPANSION) =>
  Math.max(1, Math.ceil(works / Math.max(1, per)));

/**
 * Where a crossing's name goes: inside the floor, back from where the ray
 * leaves, set 14 units off the ray along its normal (the upper side) and
 * reading away from it, so its own ray never runs through the letters.
 */
function labelOf(drops: readonly Drop[], width: number): Crossing["label"] {
  const n = drops.length;
  const spots = [n - 12, n - 18, n - 24, Math.floor(n / 2)];
  let spare: Crossing["label"] | null = null;
  for (const spot of spots) {
    const k = Math.max(0, Math.min(n - 5, spot));
    const a = drops[k];
    const b = drops[k + 4];
    if (!a || !b) continue;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    let nx = (b.y - a.y) / len;
    let ny = -(b.x - a.x) / len;
    if (ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    const right = Math.abs(nx) > 0.25 ? nx > 0 : a.x < CH_C;
    const x = a.x + nx * 14;
    const y = a.y + ny * 14 + (Math.abs(nx) > 0.7 ? 5 : 0);
    const label: Crossing["label"] = {
      x: round1(x),
      y: round1(y),
      end: right ? "start" : "end",
    };
    if (inside(x + (right ? width : -width), y - 8, 4) && inside(x, y - 8, 4))
      return label;
    // No room there: the best so far is centred over the ray's far half.
    spare ??= {
      ...label,
      x: round1(CH_C + (right ? -width / 2 : width / 2)),
    };
  }
  return spare ?? { x: CH_C, y: CH_C, end: "start" };
}

/**
 * The works' rays, in the order given, `per` to an expansion. Each enters
 * at a point on the wall and crosses on a chord, the works of one
 * expansion spread round the wall so their rays do not lie on each other.
 */
export function crossingsOf(
  works: readonly { slug: string; status: string; name: string }[],
  per = PER_EXPANSION
): Crossing[] {
  return works.map((work, i) => {
    const round = Math.floor(i / Math.max(1, per));
    const place = i % Math.max(1, per);
    const kind = workKind(work.status);
    const spec = CROSS[kind];
    const rand = sequence(hashString(`ray-${work.slug}`));
    // Spread round the wall: a third of the turn apart, then turned by the slug.
    const enter = ((place + rand() * 0.6) / per) * Math.PI * 2 + round * 0.9;
    const x0 = CH_C + Math.cos(enter) * (CH_R - 10);
    const y0 = CH_C + Math.sin(enter) * (CH_R - 10);
    // Across the floor, on a chord that misses the centre a little.
    const angle = enter + Math.PI + (rand() - 0.5) * 0.9;
    const sign = rand() < 0.5 ? -1 : 1;
    const path = walk(
      rand,
      x0,
      y0,
      angle,
      CH_R * 2,
      spec.step,
      spec.r,
      spec.spread,
      spec.curl * sign
    );
    const label = labelOf(path.drops, work.name.length * 8.4 + 44);
    return { slug: work.slug, kind, round, drops: path.drops, label };
  });
}
