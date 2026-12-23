import { blockText } from "@/lib/data/sections";
import type {
  Experience,
  Project,
  ProjectSection,
  ProjectStatus,
} from "@/lib/data/types";

/**
 * The exhibition model: every project is a work hung in its own bay, with a
 * catalogue number, a form and a material. Pure, so the pages, the drawn
 * plates and the 3D rooms all read the same numbers.
 */

/** A sculptural form a work can take. */
export type Form =
  | "monolith"
  | "ring"
  | "stack"
  | "arch"
  | "orb"
  | "fold"
  | "colonnade"
  | "lintel"
  | "slab";

/** The forms, assigned in catalogue order. */
export const FORMS: readonly Form[] = [
  "monolith",
  "ring",
  "stack",
  "arch",
  "orb",
  "fold",
  "colonnade",
  "lintel",
  "slab",
];

/** What a work is cast in; it follows the project's status. */
export type Material = "bronze" | "plaster" | "frame" | "basalt";

export type Collection = {
  /** The wall label's word for the status. */
  word: string;
  /** The plain meaning, for the abbr title and screen readers. */
  meaning: string;
  material: Material;
};

export const collections: Record<ProjectStatus, Collection> = {
  active: {
    word: "On view",
    meaning: "In active development",
    material: "bronze",
  },
  maintained: {
    word: "Permanent collection",
    meaning: "Finished and maintained",
    material: "plaster",
  },
  wip: {
    word: "Work in progress",
    meaning: "Still being built",
    material: "frame",
  },
  archived: {
    word: "In storage",
    meaning: "Archived, no longer maintained",
    material: "basalt",
  },
};

/** The order the legend lists the collections in. */
export const COLLECTION_ORDER: readonly ProjectStatus[] = [
  "active",
  "maintained",
  "wip",
  "archived",
];

/** Which wall of its bay a work stands against: -1 left, 1 right. */
export type Side = -1 | 1;

export type Exhibit = {
  project: Project;
  /** Catalogue number, from 1. */
  n: number;
  form: Form;
  material: Material;
  side: Side;
  /** The work's height in tenths of a metre, 4 to 9: more materials, taller. */
  height: number;
};

export const pad2 = (n: number) => String(n).padStart(2, "0");

/** "No. 03". */
export const catalogueNumber = (n: number) => `No. ${pad2(n)}`;

export const sideOf = (n: number): Side => (n % 2 === 1 ? -1 : 1);

export const heightFor = (stack: number) => Math.max(4, Math.min(9, 3 + stack));

/** Every project as a work, in the order given (the catalogue order). */
export function exhibits(projects: readonly Project[]): Exhibit[] {
  return projects.map((project, i) => ({
    project,
    n: i + 1,
    form: FORMS[i % FORMS.length] ?? "monolith",
    material: collections[project.status].material,
    side: sideOf(i + 1),
    height: heightFor(project.stack.length),
  }));
}

const articled = (word: string) =>
  `${/^[aeiou]/.test(word) ? "an" : "a"} ${word}`;

/** "a ring in plaster", "a fold, an open frame": the work as a visitor sees it. */
export function workName(exhibit: Pick<Exhibit, "form" | "material">): string {
  return exhibit.material === "frame"
    ? `${articled(exhibit.form)}, an open frame`
    : `${articled(exhibit.form)} in ${exhibit.material}`;
}

/**
 * What the work standing for a project encodes, in the wall text's words:
 * its cast is the project's status, its height the length of its stack,
 * and its form only its place in the hang. Nothing else is read into it.
 */
export function workEncoding(exhibit: Exhibit): string {
  const tools = exhibit.project.stack.length;
  const meaning = collections[exhibit.project.status].meaning.toLowerCase();
  const cast =
    exhibit.material === "frame" ? "An open frame" : capital(exhibit.material);
  const stack =
    tools === 0
      ? "no stack listed"
      : `a stack of ${spell(tools)} ${tools === 1 ? "tool" : "tools"}`;
  return `${capital(workName(exhibit))}. ${cast}, because it is ${meaning}; this tall for ${stack}; ${articled(exhibit.form)} for its place in the hang, ${catalogueNumber(exhibit.n)}.`;
}

/** A catalogue's medium line: "TypeScript, Next.js and Tailwind CSS". */
export function medium(stack: readonly string[]): string {
  if (stack.length === 0) return "Mixed media";
  if (stack.length === 1) return stack[0] ?? "";
  return `${stack.slice(0, -1).join(", ")} and ${stack.at(-1) ?? ""}`;
}

/** The years a set of works spans, or null when none is dated. */
export function yearSpan(
  projects: readonly Project[]
): { first: number; last: number } | null {
  const years = projects
    .map((project) => project.year)
    .filter((year): year is number => year !== null);
  if (years.length === 0) return null;
  return { first: Math.min(...years), last: Math.max(...years) };
}

export const spanLabel = (span: { first: number; last: number } | null) =>
  span === null
    ? "Undated"
    : span.first === span.last
      ? String(span.first)
      : `${span.first} to ${span.last}`;

const WORDS = [
  "no",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
];

/** Small counts in words, as wall text sets them. */
export const spell = (n: number) => WORDS[n] ?? String(n);

export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const ROMAN: readonly (readonly [number, string])[] = [
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/** Gallery numerals, 1 to 39. */
export function roman(n: number): string {
  let rest = Math.max(0, Math.floor(n));
  let out = "";
  for (const [value, glyph] of ROMAN) {
    while (rest >= value) {
      out += glyph;
      rest -= value;
    }
  }
  return out;
}

/** The first year anyone paid for the work: the earliest role's start. */
export function practiceSince(
  experience: readonly Experience[]
): number | null {
  const starts = experience.map((role) => Number(role.startDate.slice(0, 4)));
  const valid = starts.filter((year) => Number.isFinite(year) && year > 0);
  return valid.length > 0 ? Math.min(...valid) : null;
}

export type HangRow = {
  role: Experience;
  /** Where the role starts and ends on the axis, 0 to 1. */
  from: number;
  to: number;
  current: boolean;
};

const monthOf = (iso: string) => {
  const [y = "0", m = "1"] = iso.split("-");
  return Number(y) * 12 + Number(m) - 1;
};

/**
 * The chronology as a hanging plan: every role laid on one month axis from
 * the first start to `today`, newest first, with each new year's tick.
 */
export function hangPlan(
  experience: readonly Experience[],
  today: Date
): { rows: HangRow[]; years: { year: number; at: number }[] } {
  const end = today.getFullYear() * 12 + today.getMonth();
  const start = Math.min(
    end,
    ...experience.map((role) => monthOf(role.startDate))
  );
  const length = Math.max(1, end + 1 - start);
  const at = (m: number) => Math.min(1, Math.max(0, (m - start) / length));
  const rows = [...experience]
    .sort((a, b) => monthOf(b.startDate) - monthOf(a.startDate))
    .map((role) => ({
      role,
      from: at(monthOf(role.startDate)),
      to: at((role.endDate ? monthOf(role.endDate) : end) + 1),
      current: role.endDate === undefined,
    }));
  const years: { year: number; at: number }[] = [];
  for (let y = Math.ceil(start / 12); y * 12 <= end; y++) {
    years.push({ year: y, at: at(y * 12) });
  }
  return { rows, years };
}

/** The most words a wall text's title takes from its text, and how many when it must cut. */
const TITLE_WORDS = 8;
const TITLE_CUT = 6;

/**
 * A wall text's title: its own heading when it has one; else its opening
 * phrase (up to the first comma or stop, when that comes within a few
 * words); else its first words, cut with an ellipsis. Never anything the
 * text does not say; a text with no words is "Wall text" and its numeral.
 */
export function wallTextTitle(section: ProjectSection, n: number): string {
  if (section.heading) return section.heading;
  const first = section.body.map(blockText).find((text) => text.trim());
  if (!first) return `Wall text ${roman(n)}`;
  const words = first.trim().split(/\s+/);
  const clause = words.findIndex((word) => /[,.;:!?]$/.test(word));
  const head =
    clause >= 0 && clause < TITLE_WORDS
      ? words.slice(0, clause + 1).join(" ")
      : words.length <= TITLE_WORDS
        ? words.join(" ")
        : `${trimTail(words.slice(0, TITLE_CUT)).join(" ")}…`;
  return head.replace(/[,.;:!?]+$/, "");
}

/** Words a cut title should not end on: it stops on the noun before them. */
const TAIL =
  /^(a|an|the|and|or|of|in|on|at|to|for|with|by|from|as|into|my|its|is)$/i;

function trimTail(words: string[]): string[] {
  let end = words.length;
  while (end > 1 && TAIL.test(words[end - 1] ?? "")) end--;
  return words.slice(0, end);
}
