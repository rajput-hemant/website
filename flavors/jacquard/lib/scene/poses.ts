import {
  categoryYarn,
  kindFor,
  KINDS,
  twill,
  type Draft,
  type Kind,
  type Loom,
  type Pick,
} from "@/flavors/jacquard/lib/weave";

import type { SkillGroup, Update } from "@/lib/data/types";
import { isRouteIn } from "@/lib/scene/routes";

/**
 * The cloth's route states and the weave it hangs with. No three.js here, so
 * the poster and the loader read the same numbers the scene uses.
 */
export type SceneRoute =
  | "home"
  | "projects"
  | "project"
  | "work"
  | "lab"
  | "about"
  | "now"
  | "ask"
  | "resume"
  | "notfound";

export type Pose = {
  /** Turn of the cloth on its rod, radians. */
  yaw: number;
  /** Pleat depth, 1 is the home drape. */
  drape: number;
  /** How many repeats of the weave fit across and down the cloth. */
  repeat: readonly [number, number];
  /** A broken end: this column of the weave hangs unwoven. */
  broken?: boolean;
  /** The cloth is woven by reading: the fell follows the page's scroll. */
  scrolled?: boolean;
};

/**
 * How much of a scroll-woven cloth is woven at a scroll progress (0..1), in
 * whole picks: the first tenth is on the loom before any reading, and the
 * last pick goes in at the foot of the page.
 */
export function scrollWoven(progress: number, rows: number): number {
  const n = Math.max(1, Math.round(rows));
  const p = Math.min(1, Math.max(0, progress));
  return Math.max(1, Math.ceil((0.1 + 0.9 * p) * n - 1e-6)) / n;
}

export const poses: Record<SceneRoute, Pose> = {
  home: { yaw: -0.38, drape: 1, repeat: [2, 8] },
  projects: { yaw: -0.24, drape: 0.9, repeat: [2, 8] },
  project: { yaw: -0.3, drape: 0.8, repeat: [2, 2], scrolled: true },
  work: { yaw: 0.22, drape: 0.7, repeat: [1, 6] },
  lab: { yaw: 0.3, drape: 1.2, repeat: [2, 8] },
  about: { yaw: -0.16, drape: 0.8, repeat: [2, 8] },
  now: { yaw: 0.18, drape: 0.9, repeat: [2, 2] },
  ask: { yaw: -0.2, drape: 1.1, repeat: [2, 8] },
  resume: { yaw: 0.12, drape: 0.6, repeat: [2, 8] },
  notfound: { yaw: 0.42, drape: 1.5, repeat: [2, 8], broken: true },
};

/** The shared store holds any edition's route; this narrows it to ours. */
export const asSceneRoute = (route: string): SceneRoute =>
  isRouteIn(poses, route) ? route : "home";

/**
 * What the cloth is woven from, passed to the scene through the slot's
 * `data-scene-board`. `ids` are the scene items a cell answers to (an end,
 * a role, a log category, a skill, a question), each with its yarn; `rows`
 * name what a row is, so hovering a pick dyes every end it raises. `cells`
 * is `w * h` characters: `.` where the weft floats, else the index of the id
 * raised there in `ID_CHARS`. `dyed` weaves the yarns in at rest (pointing
 * then dims the rest); otherwise the cloth is loom state, charcoal and
 * greige, and only what is pointed at takes its yarn.
 */
export type Weave = {
  w: number;
  h: number;
  ids: string[];
  kinds: number[];
  rows: string[];
  cells: string;
  dyed: boolean;
};

/** One character per id, so a cell is one character: 64 ids per weave. */
export const ID_CHARS =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_";
export const MAX_IDS = ID_CHARS.length;

const kindIndex = (kind: Kind) => KINDS.indexOf(kind);
const cell = (id: number) =>
  id < 0 || id >= MAX_IDS ? "." : ID_CHARS.charAt(id);
const join = (rows: string[], w: number) =>
  rows.join("") || ".".repeat(Math.max(1, w));

/** A small, stable hash for weaving a pattern from an id. */
export function hashOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** The whole draft: ends across, one row per pick. */
export function draftWeave(draft: Draft, dyed = false): Weave {
  const w = Math.max(1, draft.ends.length);
  return {
    w,
    h: Math.max(1, draft.picks.length),
    ids: draft.ends.map((end) => `end:${end.index}`),
    kinds: draft.ends.map((end) => kindIndex(end.kind)),
    rows: draft.picks.map((pick) => `pick:${pick.index}`),
    cells: join(
      draft.raised.map((row) => row.map((up, e) => cell(up ? e : -1)).join("")),
      w
    ),
    dyed,
  };
}

/** One project's twill: its pick, stepped one end per row, in its yarns. */
export function twillWeave(draft: Draft, pick: Pick | undefined): Weave {
  const cells = twill(draft, pick);
  return {
    w: cells[0]?.length ?? 1,
    h: cells.length,
    ids: draft.ends.map((end) => `end:${end.index}`),
    kinds: draft.ends.map((end) => kindIndex(end.kind)),
    rows: [],
    cells: cells.map((row) => row.map(cell).join("")).join("") || ".",
    dyed: true,
  };
}

/** The roles as threads: months across, one row per role, in its thread's yarn. */
export function threadWeave(loom: Loom, months = 28): Weave {
  const rows = loom.rows.slice(0, MAX_IDS);
  return {
    w: months,
    h: Math.max(1, rows.length),
    ids: rows.map((row) => `role:${row.role.id}`),
    kinds: rows.map((row) => kindIndex(row.yarn)),
    rows: rows.map((row) => `role:${row.role.id}`),
    cells: join(
      rows.map((row, i) =>
        Array.from({ length: months }, (_, m) => {
          const at = (m + 0.5) / months;
          const on = at >= row.start && at <= row.start + row.length;
          // A plain weave inside the role: every other end floats.
          return cell(on && (m + i) % 2 === 0 ? i : -1);
        }).join("")
      ),
      months
    ),
    dyed: true,
  };
}

/**
 * How long a category's yarn floats on the loom log: each category is its own
 * structure, so the cloth reads the log's mix at a glance. `[up, down]`.
 */
export const logFloats: Record<Update["category"], readonly [number, number]> =
  {
    work: [1, 1],
    project: [3, 1],
    site: [2, 2],
    learning: [4, 1],
    life: [1, 3],
  };

/**
 * The loom log: one pick per entry, newest at the rod, in its category's
 * yarn and float. Each pick steps one end from the last, the way a twill
 * steps, so the entries read as diagonals.
 */
export function logWeave(entries: readonly Update[], ends = 24): Weave {
  const rows = entries.slice(0, 32);
  return {
    w: ends,
    h: Math.max(1, rows.length),
    ids: KINDS.map((kind) => `yarn:${kind}`),
    kinds: KINDS.map((kind) => kindIndex(kind)),
    rows: [],
    cells: join(
      rows.map((entry, y) => {
        const [up, down] = logFloats[entry.category];
        const kind = kindIndex(categoryYarn[entry.category]);
        return Array.from({ length: ends }, (_, x) =>
          cell((x + y) % (up + down) < up ? kind : -1)
        ).join("");
      }),
      ends
    ),
    dyed: true,
  };
}

/**
 * The skills as a threading draft: every skill an end, every group a pick
 * that raises its own skills, so the groups step across the cloth like the
 * shafts of a straight draw. Each end in its kind's yarn.
 */
export function skillsWeave(groups: readonly SkillGroup[]): Weave {
  const skills = groups.flatMap((group) => group.items);
  const w = Math.max(1, skills.length);
  let at = 0;
  const spans = groups.map((group) => {
    const span = { from: at, to: at + group.items.length };
    at = span.to;
    return span;
  });
  return {
    w,
    h: Math.max(1, groups.length),
    ids: skills.map((skill) => `skill:${skill.toLowerCase()}`),
    kinds: skills.map((skill) => kindIndex(kindFor(skill))),
    rows: groups.map((group) => `group:${group.id}`),
    cells: join(
      spans.map((span) =>
        Array.from({ length: w }, (_, x) =>
          cell(x >= span.from && x < span.to ? x : -1)
        ).join("")
      ),
      w
    ),
    dyed: true,
  };
}

/**
 * The sampler board: one pick per question, newest at the rod, each woven
 * from its own id's hash. Answered questions are stitched in woad; the rest
 * wait in walnut.
 */
export function questionWeave(
  questions: readonly { id: string; answered: boolean }[],
  ends = 24
): Weave {
  const rows = questions.slice(0, MAX_IDS);
  return {
    w: ends,
    h: Math.max(1, rows.length),
    ids: rows.map((q) => `question:${q.id}`),
    kinds: rows.map((q) => kindIndex(q.answered ? "lang" : "run")),
    rows: rows.map((q) => `question:${q.id}`),
    cells: join(
      rows.map((q, i) => {
        const hash = hashOf(q.id);
        // A float of 1 to 3 over 1 to 2, offset by the hash.
        const up = 1 + (hash % 3);
        const span = up + 1 + ((hash >> 3) % 2);
        const shift = (hash >> 5) % span;
        return Array.from({ length: ends }, (_, x) =>
          cell((x + shift) % span < up ? i : -1)
        ).join("");
      }),
      ends
    ),
    dyed: true,
  };
}

/**
 * Trial pieces: a loose, uneven weave, one id per trial, cells raised by a
 * hash so it reads as a sample still being worked out. Sparse on purpose.
 */
export function trialWeave(
  trials: readonly { slug: string }[],
  ends = 20,
  picks = 14
): Weave {
  const list = trials.slice(0, MAX_IDS);
  const n = Math.max(1, list.length);
  return {
    w: ends,
    h: picks,
    ids: list.map((trial) => `trial:${trial.slug}`),
    kinds: list.map(() => kindIndex("three")),
    rows: [],
    cells: Array.from({ length: picks }, (_, y) =>
      Array.from({ length: ends }, (_, x) => {
        const h = hashOf(`${x}:${y}`);
        return cell(list.length > 0 && h % 7 < 2 ? (h >> 4) % n : -1);
      }).join("")
    ).join(""),
    dyed: true,
  };
}

export function encodeWeave(weave: Weave): string {
  return JSON.stringify(weave);
}

const isNumberArray = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((v) => typeof v === "number");
const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((v) => typeof v === "string");

/** Reads a board back, or null when it is missing or malformed. */
export function decodeWeave(value: string | null | undefined): Weave | null {
  if (!value) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("w" in parsed && "h" in parsed && "ids" in parsed) ||
    !("kinds" in parsed && "rows" in parsed && "cells" in parsed)
  ) {
    return null;
  }
  const { w, h, ids, kinds, rows, cells } = parsed;
  const dyed = "dyed" in parsed && parsed.dyed === true;
  if (
    typeof w !== "number" ||
    typeof h !== "number" ||
    w < 1 ||
    h < 1 ||
    !isStringArray(ids) ||
    !isNumberArray(kinds) ||
    !isStringArray(rows) ||
    typeof cells !== "string" ||
    cells.length !== w * h
  ) {
    return null;
  }
  return { w, h, ids, kinds, rows, cells, dyed };
}

/** The id index raised at cell `x, y`, or -1. */
export function cellAt(weave: Weave, x: number, y: number): number {
  const c = weave.cells[y * weave.w + x];
  return c === undefined || c === "." ? -1 : ID_CHARS.indexOf(c);
}

/**
 * Which ids light when `hovered` is pointed at: the id itself, or every id a
 * named row raises (a pick lights all its ends, across every row).
 */
export function hotIds(weave: Weave, hovered: string | null): Set<number> {
  const hot = new Set<number>();
  if (!hovered) return hot;
  const id = weave.ids.indexOf(hovered);
  if (id >= 0) hot.add(id);
  const row = weave.rows.indexOf(hovered);
  if (row >= 0) {
    for (let x = 0; x < weave.w; x++) {
      const at = cellAt(weave, x, row);
      if (at >= 0) hot.add(at);
    }
  }
  return hot;
}
