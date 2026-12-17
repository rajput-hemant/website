import { hashString, sequence } from "./hash";

/** What a stone is read from: one project, as the catalogue lists it. */
export type StoneSource = {
  slug: string;
  name: string;
  status: string;
  year: number | null;
  /** How many technologies the project names. */
  stack: number;
  featured: boolean;
};

/**
 * The four set-stone forms a garden maker sorts stones into: a standing
 * stone, an arching one, a flat table stone and a low reclining one.
 */
export type StoneForm = "standing" | "arching" | "flat" | "reclining";

export type Stone = {
  index: number;
  slug: string;
  name: string;
  status: string;
  year: number | null;
  form: StoneForm;
  /** Footprint half-axes on the gravel, before turning, in metres. */
  rx: number;
  rz: number;
  /** Height above the gravel. */
  height: number;
  /** Turn of the footprint about the vertical, radians. */
  angle: number;
  /** Seeds the stone's own lumps, so it is always cut the same. */
  seed: number;
  featured: boolean;
};

const FORM_BY_STATUS: Record<string, StoneForm> = {
  active: "standing",
  wip: "arching",
  maintained: "flat",
  archived: "reclining",
};

export const FORM_NAME: Record<StoneForm, string> = {
  standing: "standing stone",
  arching: "arching stone",
  flat: "table stone",
  reclining: "reclining stone",
};

export const STATUS_NAME: Record<string, string> = {
  active: "Active",
  wip: "In progress",
  maintained: "Maintained",
  archived: "Archived",
};

/** Height for each form, as a share of the footprint's mean radius. */
const HEIGHT: Record<StoneForm, number> = {
  standing: 1.55,
  arching: 1.05,
  flat: 0.5,
  reclining: 0.42,
};

/** Footprint stretch for each form: reclining stones lie long. */
const STRETCH: Record<StoneForm, [number, number]> = {
  standing: [0.05, 0.18],
  arching: [0.1, 0.25],
  flat: [0.12, 0.3],
  reclining: [0.3, 0.45],
};

/**
 * Form follows status; a featured project stands up out of its kind, as
 * a garden's principal stones do: a kept one stands, a retired one arches.
 */
export function formOf(status: string, featured = false): StoneForm {
  const form = FORM_BY_STATUS[status] ?? "flat";
  if (!featured) return form;
  if (form === "flat") return "standing";
  if (form === "reclining") return "arching";
  return form;
}

/** "an arching stone", "a table stone". */
export const withArticle = (noun: string) =>
  `${/^[aeiou]/i.test(noun) ? "an" : "a"} ${noun}`;

/** A year only when it reads as one. */
export function plausibleYear(year: unknown): number | null {
  return typeof year === "number" &&
    Number.isInteger(year) &&
    year >= 1970 &&
    year <= 2200
    ? year
    : null;
}

/**
 * One stone per project, in catalogue order. Size grows with the stack it
 * names and a featured project is set larger; form follows status; the
 * stretch, turn and lumps come from the slug, so a stone never changes
 * unless its project does.
 */
export function gardenStones(sources: readonly StoneSource[]): Stone[] {
  return sources.map((source, index) => {
    const form = formOf(source.status, source.featured);
    const next = sequence(hashString(`${source.slug}#stone`));
    const stack = Math.max(0, Math.min(7, Math.floor(source.stack)));
    const mean = 0.12 + 0.017 * stack + (source.featured ? 0.05 : 0);
    const [lo, hi] = STRETCH[form];
    const stretch = lo + (hi - lo) * next();
    return {
      index,
      slug: source.slug,
      name: source.name,
      status: source.status,
      year: plausibleYear(source.year),
      form,
      rx: mean * (1 + stretch),
      rz: mean * (1 - stretch * 0.55),
      height: mean * HEIGHT[form] * (0.9 + 0.2 * next()),
      angle: (next() - 0.5) * Math.PI * 0.9,
      seed: Math.floor(next() * 1e6),
      featured: source.featured,
    };
  });
}

/** The radius a stone reads as from above: the mean of its half-axes. */
export const meanRadius = (stone: Pick<Stone, "rx" | "rz">) =>
  (stone.rx + stone.rz) / 2;
