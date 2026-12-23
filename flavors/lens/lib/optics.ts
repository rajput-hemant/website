import type { Experience, Project, ProjectStatus } from "@/lib/data/types";
import { monthIndex, type DateInput } from "@/lib/format";

/**
 * The optics this edition borrows, kept honest: every glass is a real
 * catalogue glass with its real indices, every form comes from a project's
 * own slug, and every element in the prescription is a role's real dates.
 */

export const pad2 = (n: number) => String(Math.max(0, n)).padStart(2, "0");

/** An optical glass: refractive index at the C (656nm), d (588nm) and F (486nm) lines. */
export type Glass = {
  name: string;
  /** What the glass is, in a word or two. */
  family: string;
  nC: number;
  nd: number;
  nF: number;
};

/** The Abbe number: how little a glass disperses. Lower means more colour. */
export const abbe = (glass: Glass) => (glass.nd - 1) / (glass.nF - glass.nC);

/**
 * Each project is cut from the glass that suits its state: the work in
 * service from the dense flints, which throw the most colour; the work in
 * progress from a plain crown; the retired from fused silica, nearly clear.
 */
export const glasses: Record<ProjectStatus, Glass> = {
  active: {
    name: "N-SF11",
    family: "Dense flint",
    nC: 1.77599,
    nd: 1.78472,
    nF: 1.80645,
  },
  maintained: {
    name: "F2",
    family: "Flint",
    nC: 1.61503,
    nd: 1.62004,
    nF: 1.63208,
  },
  wip: {
    name: "N-BK7",
    family: "Borosilicate crown",
    nC: 1.51432,
    nd: 1.5168,
    nF: 1.52238,
  },
  archived: {
    name: "Fused silica",
    family: "Silica",
    nC: 1.45637,
    nd: 1.4585,
    nF: 1.46313,
  },
};

/** The index plate's glass, when no project is selected. */
export const indexGlass: Glass = glasses.maintained;

/** "n 1.785 · V 25.8": the readout under a plate. */
export function glassReadout(glass: Glass): string {
  return `n ${glass.nd.toFixed(3)} · V ${abbe(glass).toFixed(1)}`;
}

/**
 * The cut of a lens, all in unit terms: `sides` 0 is round, 3 or more a
 * polygon; `round` softens its corners (0 sharp, 1 a circle); `depth` is the
 * centre thickness against the radius; `crown` how domed the faces are (0
 * flat as a prism, 1 a full lens); `twist` turns the back face against the
 * front, in radians.
 */
export type Form = {
  sides: number;
  round: number;
  depth: number;
  crown: number;
  twist: number;
};

/** The index plate's form: a softly faceted hexagonal lens. */
export const indexForm: Form = {
  sides: 6,
  round: 0.2,
  depth: 0.56,
  crown: 0.38,
  twist: 0.16,
};

/** FNV-1a, 32 bit: a stable hash for a slug. */
export function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const SIDES = [0, 3, 4, 5, 6, 7, 8];

/** A project's own form, cut from its slug: the same project always gets the same lens. */
export function formFor(slug: string): Form {
  const h = hash(slug);
  const unit = (shift: number) => ((h >>> shift) & 0xff) / 255;
  return {
    sides: SIDES[h % SIDES.length] ?? 6,
    round: 0.12 + unit(8) * 0.4,
    depth: 0.42 + unit(16) * 0.36,
    crown: 0.22 + unit(24) * 0.46,
    twist: (unit(4) - 0.5) * 0.7,
  };
}

/** "Hexagon", "Round": a form's name, for the readout. */
export function formName(form: Form): string {
  const names: Record<number, string> = {
    0: "Round",
    3: "Prism",
    4: "Square",
    5: "Pentagon",
    6: "Hexagon",
    7: "Heptagon",
    8: "Octagon",
  };
  return names[form.sides] ?? `${form.sides} sided`;
}

/**
 * The kind of optic a project is ground as, read from its own record and
 * nothing else: retired work is a Fresnel lens (flattened into rings, the
 * way old lighthouse optics were), work in progress a meniscus (one face
 * still hollow), featured work in service a cemented doublet (two glasses
 * made one, a crown core in a flint ring), and the rest a plain singlet.
 */
export type OpticKind = "singlet" | "doublet" | "fresnel" | "meniscus";

export function kindFor(project: {
  status: ProjectStatus;
  featured: boolean;
}): OpticKind {
  if (project.status === "archived") return "fresnel";
  if (project.status === "wip") return "meniscus";
  return project.featured ? "doublet" : "singlet";
}

export const kindNames: Record<OpticKind, string> = {
  singlet: "Singlet",
  doublet: "Doublet",
  fresnel: "Fresnel",
  meniscus: "Meniscus",
};

/** How the scene and the drawing tell the kinds apart. */
export const kindIndex: Record<OpticKind, number> = {
  singlet: 0,
  doublet: 1,
  fresnel: 2,
  meniscus: 3,
};

/** A kind from its index, a singlet for anything unknown. */
export function kindAt(index: number): OpticKind {
  if (index === 1) return "doublet";
  if (index === 2) return "fresnel";
  if (index === 3) return "meniscus";
  return "singlet";
}

/** One project as a plate: its number, title and what the glass reads. */
export type Plate = {
  id: string;
  slug: string;
  n: number;
  title: string;
  year: number | null;
  status: ProjectStatus;
  glass: Glass;
  form: Form;
  kind: OpticKind;
  /** The project's stack, as listed: its spectrum's lines (`spectrumLines`). */
  stack: readonly string[];
  /** Where the work lives, as the project gives it: its live site and its source. */
  live?: string | undefined;
  github?: string | undefined;
};

/** Every project as a numbered plate, in the order given. */
export function platesOf(projects: readonly Project[]): Plate[] {
  return projects.map((project, i) => ({
    id: project.id,
    slug: project.slug,
    n: i + 1,
    title: project.name,
    year: project.year,
    status: project.status,
    glass: glasses[project.status],
    form: formFor(project.slug),
    kind: kindFor(project),
    stack: project.stack,
    live: project.live,
    github: project.github,
  }));
}

/** The scene item id for a project plate. */
export const plateItem = (slug: string) => `plate:${slug}`;

/**
 * One role as an element in the prescription. Light travels left to right,
 * oldest role first: `start` and `months` sit on a month axis from the first
 * role's start, and `lane` stacks roles that ran at the same time, the way a
 * cemented doublet stacks two glasses.
 */
export type Element = {
  role: Experience;
  /** 1 is the oldest. */
  n: number;
  start: number;
  months: number;
  lane: number;
  current: boolean;
};

export type Prescription = {
  elements: Element[];
  /** Months from the first start to `today`. */
  span: number;
  lanes: number;
  /** The month index the axis starts from (see `monthIndex`). */
  origin: number;
  /** The first and last calendar years on the axis. */
  from: number;
  to: number;
};

/** The roles as elements along the optical path, oldest first. */
export function prescription(
  roles: readonly Experience[],
  today: DateInput
): Prescription {
  const now = monthIndex(today);
  const sorted = [...roles].sort(
    (a, b) => monthIndex(a.startDate) - monthIndex(b.startDate)
  );
  const first = sorted[0];
  const origin = first ? monthIndex(first.startDate) : now;
  const laneEnds: number[] = [];
  const elements = sorted.map((role, i): Element => {
    const start = monthIndex(role.startDate) - origin;
    const end = (role.endDate ? monthIndex(role.endDate) : now) - origin;
    const months = Math.max(1, end - start);
    let lane = laneEnds.findIndex((until) => until <= start);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = start + months;
    return {
      role,
      n: i + 1,
      start,
      months,
      lane,
      current: role.endDate === undefined,
    };
  });
  const span = Math.max(
    1,
    now - origin,
    ...elements.map((e) => e.start + e.months)
  );
  return {
    elements,
    span,
    lanes: Math.max(1, laneEnds.length),
    origin,
    from: Math.floor(origin / 12),
    to: Math.floor((origin + span) / 12),
  };
}

/** How long the path is, in whole years, at least one. */
export function yearsOn(p: Prescription): number {
  return Math.max(1, Math.round(p.span / 12));
}

/**
 * A link as it is engraved on a plate: host and path, no scheme, no
 * `www.`, no trailing slash (`https://github.com/a/b/` → `github.com/a/b`).
 * Undefined when the link is not an http(s) URL.
 */
export function addressOf(href: string | undefined): string | undefined {
  if (!href) return undefined;
  try {
    const url = new URL(href);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    const host = url.hostname.replace(/^www\./, "");
    const path = url.pathname.replace(/\/+$/, "");
    return `${host}${path}`;
  } catch {
    return undefined;
  }
}
