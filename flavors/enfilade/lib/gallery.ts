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

/** Every form a work can take, in plan-code order. */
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

/**
 * What kind of thing a project is, read from its own stack (never from its
 * name or prose): a tool the hang recognises decides it, in this order. A
 * stack with nothing recognisable is just "a work".
 */
export type Kind =
  | "command-line tool"
  | "mobile app"
  | "3D piece"
  | "docs site"
  | "web app"
  | "API"
  | "website"
  | "work";

const TOOLS = {
  cli: ["cli"],
  mobile: [
    "flutter",
    "dart",
    "react native",
    "expo",
    "swift",
    "swiftui",
    "kotlin",
    "android",
    "ios",
  ],
  three: ["three.js", "react three fiber", "webgl", "babylon.js", "drei"],
  docs: ["vitepress", "docusaurus", "nextra", "mkdocs", "starlight"],
  ui: [
    "next.js",
    "react",
    "qwik",
    "qwikcity",
    "vue",
    "nuxt",
    "svelte",
    "sveltekit",
    "astro",
    "remix",
    "solid",
    "angular",
    "vite",
  ],
  server: [
    "hono",
    "axum",
    "actix",
    "express",
    "fastify",
    "nestjs",
    "koa",
    "gin",
    "django",
    "flask",
    "fastapi",
  ],
  data: [
    "supabase",
    "drizzle",
    "postgresql",
    "postgres",
    "prisma",
    "mongodb",
    "mysql",
    "sqlite",
    "firebase",
    "redis",
  ],
} satisfies Record<string, readonly string[]>;

export function kindOf(stack: readonly string[]): Kind {
  const tools = new Set(stack.map((tool) => tool.trim().toLowerCase()));
  const has = (names: readonly string[]) => names.some((n) => tools.has(n));
  if (has(TOOLS.cli)) return "command-line tool";
  if (has(TOOLS.mobile)) return "mobile app";
  if (has(TOOLS.three)) return "3D piece";
  if (has(TOOLS.docs)) return "docs site";
  const ui = has(TOOLS.ui);
  if (ui && has(TOOLS.data)) return "web app";
  if (has(TOOLS.server) && !ui) return "API";
  if (ui) return "website";
  return "work";
}

/**
 * The form a kind of project takes, so like stands with like: a web app is
 * a stack (an interface on its data), a website an arch (a door to walk
 * through), a docs site a fold (a page), an API a colonnade (calls standing
 * in a row), a 3D piece an orb, a mobile app a slab (a held pane), a
 * command-line tool a monolith (one block, the terminal), anything else a
 * ring.
 */
export const FORM_OF: Record<Kind, Form> = {
  "web app": "stack",
  website: "arch",
  "docs site": "fold",
  API: "colonnade",
  "3D piece": "orb",
  "mobile app": "slab",
  "command-line tool": "monolith",
  work: "ring",
};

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
  kind: Kind;
  form: Form;
  material: Material;
  side: Side;
  /** The work's height digit, 4 to 9, spread across the hang's shortest to longest stack. */
  height: number;
  /** One notch on the plinth per tool in the stack (at most 9 are cut). */
  tools: number;
  /** Weathering from the project's year, 0 (the newest in the hang, or undated) to 9 (the oldest). */
  patina: number;
};

export const pad2 = (n: number) => String(n).padStart(2, "0");

/** "No. 03". */
export const catalogueNumber = (n: number) => `No. ${pad2(n)}`;

export const sideOf = (n: number): Side => (n % 2 === 1 ? -1 : 1);

/** The most notches a plinth carries; a longer stack still gets this many. */
export const MAX_NOTCHES = 9;

/**
 * A work's height digit: the hang's shortest stack stands 4, its longest 9,
 * the rest in proportion between, so the eye can rank the works by size.
 * A hang whose stacks are all one length stands them all at the middle.
 */
export function heightFor(
  stack: number,
  range: { min: number; max: number }
): number {
  if (range.max <= range.min) return 6;
  const t = (stack - range.min) / (range.max - range.min);
  return Math.round(4 + 5 * Math.max(0, Math.min(1, t)));
}

/** A work's patina digit: the hang's newest year 0, its oldest 9; undated 0. */
export function patinaFor(
  year: number | null,
  span: { first: number; last: number } | null
): number {
  if (year === null || span === null || span.last <= span.first) return 0;
  const t = (span.last - year) / (span.last - span.first);
  return Math.round(9 * Math.max(0, Math.min(1, t)));
}

/** Every project as a work, in the order given (the catalogue order). */
export function exhibits(projects: readonly Project[]): Exhibit[] {
  const sizes = projects.map((project) => project.stack.length);
  const range = {
    min: sizes.length > 0 ? Math.min(...sizes) : 0,
    max: sizes.length > 0 ? Math.max(...sizes) : 0,
  };
  const span = yearSpan(projects);
  return projects.map((project, i) => {
    const kind = kindOf(project.stack);
    return {
      project,
      n: i + 1,
      kind,
      form: FORM_OF[kind],
      material: collections[project.status].material,
      side: sideOf(i + 1),
      height: heightFor(project.stack.length, range),
      tools: Math.min(MAX_NOTCHES, project.stack.length),
      patina: patinaFor(project.year, span),
    };
  });
}

const articled = (word: string) =>
  `${/^[aeiou]/i.test(word) ? "an" : "a"} ${word}`;

/** "a ring in plaster", "a fold, an open frame": the work as a visitor sees it. */
export function workName(exhibit: Pick<Exhibit, "form" | "material">): string {
  return exhibit.material === "frame"
    ? `${articled(exhibit.form)}, an open frame`
    : `${articled(exhibit.form)} in ${exhibit.material}`;
}

/** The card's count line: what a visitor can count on the work, per tool. */
export const toolMarks = (exhibit: Pick<Exhibit, "form">) =>
  exhibit.form === "stack"
    ? "a block and a notch for each tool"
    : "a notch for each tool";

/** "a colonnade, for an API": the form and what it stands for. */
export const formReason = (exhibit: Pick<Exhibit, "form" | "kind">) =>
  `${articled(exhibit.form)}, for ${articled(exhibit.kind)}`;

/**
 * What the work standing for a project encodes, in the wall text's words:
 * its form is the kind of thing the project is (read from its stack), its
 * cast its status, its height its stack against the rest of the hang, a
 * notch on the plinth for each tool, and its patina its year. Nothing else
 * is read into it.
 */
export function workEncoding(
  exhibit: Exhibit,
  all: readonly Exhibit[]
): string {
  const { project } = exhibit;
  const tools = project.stack.length;
  const meaning = collections[project.status].meaning.toLowerCase();
  const cast =
    exhibit.material === "frame" ? "An open frame" : capital(exhibit.material);
  const sizes = all.map((e) => e.project.stack.length);
  const most = Math.max(tools, ...sizes);
  const least = Math.min(tools, ...sizes);
  // "the most", or "among the most" when other works share it.
  const rank = (shared: number, word: string) =>
    shared > 1 ? `among the ${word}` : `the ${word}`;
  const sharing = (size: number) => sizes.filter((n) => n === size).length;
  const size =
    tools === 0
      ? "no stack listed, so the shortest in the hang"
      : `${spell(tools)} ${tools === 1 ? "tool" : "tools"}${
          most === least
            ? ""
            : tools === most
              ? `, ${rank(sharing(most), "most")} in the hang`
              : tools === least
                ? `, ${rank(sharing(least), "fewest")} in the hang`
                : `, against ${spell(least)} to ${spell(most)} across the hang`
        }, ${exhibit.form === "stack" ? "one block and one notch on the plinth each" : "one notch each on the plinth"}`;
  const span = yearSpan(all.map((e) => e.project));
  const dated = (year: number) =>
    all.filter((e) => e.project.year === year).length;
  const age =
    project.year === null
      ? "undated, so it carries no patina"
      : span === null || span.first === span.last
        ? `from ${project.year}`
        : project.year === span.first
          ? `from ${project.year}, ${rank(dated(span.first), "oldest")}, so the most weathered`
          : project.year === span.last
            ? `from ${project.year}, ${rank(dated(span.last), "newest")}, so the least weathered`
            : `from ${project.year}, weathered between the hang's ${span.first} and ${span.last}`;
  return `${capital(formReason(exhibit))}. ${cast}, because it is ${meaning}; this tall for ${size}; ${age}.`;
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
