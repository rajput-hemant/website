import type { Experience, Project, ProjectStatus } from "@/lib/data/types";
import { formatTenure, monthIndex } from "@/lib/format";

/** Re-exported for this edition's `components/ui/page-header.tsx`, which is not edited. */
export { pad2 } from "@/lib/pad2";

/** Two plates in register: P1 pink is interface, P2 blue is systems. */
export type Plate = "p1" | "p2";

/** Where a technology prints: one plate, or both in register (fullstack). */
export type Ink = Plate | "both";

/**
 * Every technology the site names, by plate. Interface (P1) is what the
 * visitor sees and touches; systems (P2) is what runs behind it; the
 * languages and frameworks used on both sides print on both plates. Keys are
 * normalised by `inkKey`; the unit test fails on any skill or stack item in
 * the fallback content that is missing here.
 */
const INKS: Record<string, Ink> = {
  // Both sides of the wire.
  javascript: "both",
  typescript: "both",
  nextjs: "both",
  websockets: "both",
  // Interface.
  html: "p1",
  css: "p1",
  react: "p1",
  reactnative: "p1",
  expo: "p1",
  vue: "p1",
  svelte: "p1",
  sveltekit: "p1",
  qwik: "p1",
  qwikcity: "p1",
  astro: "p1",
  threejs: "p1",
  reactthreefiber: "p1",
  drei: "p1",
  reactquery: "p1",
  tanstackquery: "p1",
  swr: "p1",
  zustand: "p1",
  jotai: "p1",
  valtio: "p1",
  redux: "p1",
  tailwindcss: "p1",
  tailwind: "p1",
  shadcnui: "p1",
  radixui: "p1",
  framermotion: "p1",
  motion: "p1",
  pwa: "p1",
  markdown: "p1",
  vite: "p1",
  vitepress: "p1",
  figma: "p1",
  flutter: "p1",
  dart: "p1",
  seo: "p1",
  // Systems.
  rust: "p2",
  go: "p2",
  java: "p2",
  python: "p2",
  nodejs: "p2",
  bun: "p2",
  deno: "p2",
  hono: "p2",
  axum: "p2",
  express: "p2",
  mysql: "p2",
  postgresql: "p2",
  postgres: "p2",
  sqlite: "p2",
  redis: "p2",
  firebase: "p2",
  supabase: "p2",
  drizzle: "p2",
  drizzleorm: "p2",
  prisma: "p2",
  nextauthjs: "p2",
  zod: "p2",
  stripe: "p2",
  git: "p2",
  github: "p2",
  githubactions: "p2",
  cicd: "p2",
  docker: "p2",
  vercel: "p2",
  netlify: "p2",
  cloudflareworkers: "p2",
  cli: "p2",
  llms: "p2",
};

/** "Next.js" and "nextjs" are the same ink: lower case, letters and digits only. */
export function inkKey(tech: string): string {
  return tech.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

/** Words that mark an unlisted technology (one added in the CMS) as interface. */
const INTERFACE_WORDS =
  /\b(react|vue|svelte|angular|solid|css|ui|design|motion|animation|three|webgl|mobile|android|ios)/;

/** Whether a technology is in the explicit map (the tests check the content against it). */
export function isMapped(tech: string): boolean {
  return inkKey(tech) in INKS;
}

/**
 * Which plate a technology prints on. Listed ones use the map; an unlisted
 * one (added later in the CMS) is guessed from its name, systems by default.
 */
export function inkFor(tech: string): Ink {
  const key = inkKey(tech);
  return INKS[key] ?? (INTERFACE_WORDS.test(tech.toLowerCase()) ? "p1" : "p2");
}

/** Whether a technology prints on a plate, counting "both" for each. */
export function printsOn(tech: string, plate: Plate): boolean {
  const ink = inkFor(tech);
  return ink === "both" || ink === plate;
}

/** A stack split into its separations, in the order given. */
export function separate(stack: readonly string[]) {
  const plates: Record<Ink, string[]> = { p1: [], p2: [], both: [] };
  for (const tech of stack) plates[inkFor(tech)].push(tech);
  return plates;
}

/** The plate most of a list prints on ("both" when they are level). */
export function dominantInk(items: readonly string[]): Ink {
  let p1 = 0;
  let p2 = 0;
  for (const item of items) {
    if (printsOn(item, "p1")) p1++;
    if (printsOn(item, "p2")) p2++;
  }
  return p1 === p2 ? "both" : p1 > p2 ? "p1" : "p2";
}

export type PrintStatus = {
  label: string;
  /** What the stamp means, in plain words. */
  meaning: string;
  stamp: "solid" | "dashed" | "struck";
};

/** A project's status as the stamp on its signature. */
export const printStatus: Record<ProjectStatus, PrintStatus> = {
  active: { label: "On press", meaning: "Active", stamp: "solid" },
  maintained: { label: "In print", meaning: "Maintained", stamp: "solid" },
  wip: { label: "Proofing", meaning: "In progress", stamp: "dashed" },
  archived: { label: "Out of print", meaning: "Archived", stamp: "struck" },
};

export type PressRun = {
  role: Experience;
  /** Run number, counted from the first role: the oldest is run 01. */
  run: number;
  /** Where the run starts and how long it is, as fractions of the log's axis. */
  start: number;
  length: number;
  current: boolean;
  tenure: string;
};

export type PressLog = {
  runs: PressRun[];
  /** Year ticks on the axis, as fractions. */
  years: { year: number; at: number }[];
  /** Most runs on press at once. */
  peak: number;
};

/**
 * The press log: every role as a run on one month axis from the first start
 * to `today`. Runs keep the order they came in (newest first); the run number
 * counts from the oldest.
 */
export function pressLog(roles: readonly Experience[], today: Date): PressLog {
  const now = monthIndex(today);
  const spans = roles.map((role) => {
    const from = monthIndex(role.startDate);
    const to = role.endDate ? Math.max(from, monthIndex(role.endDate)) : now;
    return { role, from, to };
  });
  if (spans.length === 0) return { runs: [], years: [], peak: 0 };

  const first = Math.min(...spans.map((s) => s.from));
  const last = Math.max(now, ...spans.map((s) => s.to)) + 1;
  const width = last - first;
  const order = [...spans].sort(
    (a, b) => a.from - b.from || a.role.company.localeCompare(b.role.company)
  );

  const runs = spans.map((span) => ({
    role: span.role,
    run: order.indexOf(span) + 1,
    start: (span.from - first) / width,
    length: (span.to + 1 - span.from) / width,
    current: !span.role.endDate,
    tenure: formatTenure(span.role.startDate, span.role.endDate ?? today),
  }));

  const years: PressLog["years"] = [];
  for (let m = Math.ceil(first / 12) * 12; m < last; m += 12) {
    years.push({ year: m / 12, at: (m - first) / width });
  }

  let peak = 0;
  for (let m = first; m < last; m++) {
    const on = spans.filter((s) => s.from <= m && m <= s.to).length;
    peak = Math.max(peak, on);
  }

  return { runs, years, peak };
}

/** The control strip: one patch per project, solid when it is featured, tinted by its main plate. */
export function controlStrip(projects: readonly Project[]) {
  return projects.map((project) => ({
    slug: project.slug,
    name: project.name,
    solid: project.featured,
    ink: dominantInk(project.stack),
  }));
}

/**
 * The signature number of every project: its place in the order the data
 * gives (the owner's order), counted from 1. The index, the home page, the
 * project page and its neighbours all read it from here.
 */
export function signatures<T extends { slug: string }>(projects: readonly T[]) {
  return projects.map((project, i) => ({ project, sig: i + 1 }));
}

/** One project's signature number, or 0 when it is not in the set. */
export function signatureOf(
  projects: readonly { slug: string }[],
  slug: string
): number {
  return projects.findIndex((project) => project.slug === slug) + 1;
}
