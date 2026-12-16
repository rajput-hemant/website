import type { Experience, Project, ProjectStatus } from "@/lib/data/types";

/**
 * The product's vocabulary, counted from the data. Every figure the pages
 * print (program numbers, revisions, levels) comes from here, never typed
 * in, so a new project or role renumbers the whole sheet.
 */

export const pad2 = (n: number) => String(Math.max(0, n)).padStart(2, "0");

/** The unit's designation: the owner's initials and the first run, "AB 1". */
export const designation = (initials: string) => `${initials} 1`;

/** A project's program number on the unit, from 1: "P03". */
export const programLabel = (n: number) => `P${pad2(n)}`;

/** Each project state as a production status, with its plain meaning. */
export const productionStates: Record<
  ProjectStatus,
  { word: string; meaning: string; level: number }
> = {
  active: { word: "In production", meaning: "Active", level: 1 },
  maintained: { word: "Supported", meaning: "Maintained", level: 0.72 },
  wip: { word: "Engineering sample", meaning: "In progress", level: 0.42 },
  archived: { word: "Discontinued", meaning: "Archived", level: 0.14 },
};

/** The order states are listed in, most alive first. */
export const stateOrder: readonly ProjectStatus[] = [
  "active",
  "maintained",
  "wip",
  "archived",
];

/** What a program carries onto the unit: enough for the display and the faders. */
export type Program = {
  slug: string;
  name: string;
  tagline: string;
  year: number | null;
  status: ProjectStatus;
  stack: number;
  featured: boolean;
};

export function programsOf(projects: readonly Project[]): Program[] {
  return projects.map((project) => ({
    slug: project.slug,
    name: project.name,
    tagline: project.tagline,
    year: project.year,
    status: project.status,
    stack: project.stack.length,
    featured: project.featured,
  }));
}

/**
 * The three motorised faders, each 0..1, for one program among the rest:
 * how recent it is in the span of years, how deep its stack runs against
 * the deepest, and how alive it is.
 */
export type Levels = readonly [year: number, stack: number, state: number];

export function levelsFor(
  program: Program | undefined,
  programs: readonly Program[]
): Levels {
  if (!program) return [0, 0, 0];
  const years = programs
    .map((entry) => entry.year)
    .filter((year): year is number => year !== null);
  const min = Math.min(...years);
  const max = Math.max(...years);
  const year =
    program.year === null || years.length === 0
      ? 0
      : max === min
        ? 1
        : (program.year - min) / (max - min);
  const deepest = Math.max(1, ...programs.map((entry) => entry.stack));
  return [
    year,
    program.stack / deepest,
    productionStates[program.status].level,
  ];
}

/** Steps a selection by `delta`, wrapping round like an endless encoder. */
export function stepIndex(index: number, delta: number, count: number) {
  if (count <= 0) return 0;
  return (((index + delta) % count) + count) % count;
}

/**
 * Hardware revisions, one per role, lettered from the first role: the
 * newest role is the current revision. `experience` is newest first.
 */
export function revisionLetter(i: number, count: number) {
  const n = count - 1 - i;
  // Past Z the letters double, as revision tables do: AA, AB.
  const letter = (k: number): string =>
    k < 26
      ? String.fromCharCode(65 + k)
      : letter(Math.floor(k / 26) - 1) + String.fromCharCode(65 + (k % 26));
  return letter(Math.max(0, n));
}

/** Whole months between two dates, at least one. */
export function monthsBetween(start: string, end: Date) {
  const from = new Date(start);
  const months =
    (end.getUTCFullYear() - from.getUTCFullYear()) * 12 +
    (end.getUTCMonth() - from.getUTCMonth());
  return Math.max(1, months);
}

export type Revision = {
  role: Experience;
  letter: string;
  months: number;
  current: boolean;
  /** Start and end as fractions of the whole span, oldest at 0. */
  from: number;
  to: number;
};

/** Every role as a revision, newest first, placed on the span they cover. */
export function revisions(
  experience: readonly Experience[],
  today: Date
): { revisions: Revision[]; start: Date; months: number } {
  const starts = experience.map((role) => new Date(role.startDate).getTime());
  const start = new Date(starts.length ? Math.min(...starts) : today.getTime());
  const total = monthsBetween(start.toISOString(), today);
  const at = (date: Date) =>
    Math.min(1, Math.max(0, monthsBetweenRaw(start, date) / total));
  return {
    start,
    months: total,
    revisions: experience.map((role, i) => {
      const end = role.endDate ? new Date(role.endDate) : today;
      return {
        role,
        letter: revisionLetter(i, experience.length),
        // Both end months count, as on the resume: Sep to May is 9 months.
        months: Math.max(
          1,
          monthsBetweenRaw(new Date(role.startDate), end) + 1
        ),
        current: !role.endDate,
        from: at(new Date(role.startDate)),
        to: at(end),
      };
    }),
  };
}

function monthsBetweenRaw(from: Date, to: Date) {
  return (
    (to.getUTCFullYear() - from.getUTCFullYear()) * 12 +
    (to.getUTCMonth() - from.getUTCMonth())
  );
}

/** "2 yr 4 mo", "8 mo": a tenure as a datasheet prints it. */
export function duration(months: number) {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) return `${rest} mo`;
  return rest === 0 ? `${years} yr` : `${years} yr ${rest} mo`;
}

/** Years from the first role to today, rounded down, at least one. */
export function yearsShipping(experience: readonly Experience[], today: Date) {
  const { months } = revisions(experience, today);
  return Math.max(1, Math.floor(months / 12));
}

/** The distinct technologies across every project. */
export function distinctStack(projects: readonly Project[]) {
  return new Set(projects.flatMap((project) => project.stack)).size;
}
