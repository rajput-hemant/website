import type { PortableTextBlock } from "@portabletext/react";

import { blockText } from "@/lib/data/sections";
import type { Project, ProjectSection } from "@/lib/data/types";

import { dominantInk, inkFor, printStatus, separate, type Ink } from "./proof";

export type Note = ProjectSection & {
  /** The plate this note prints on: the inks it names, by plate. */
  ink: Ink;
  /** The project's own inks the note names, in stack order. */
  names: string[];
};

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whether `text` names `tech` as a word ("Next.js 14" names Next.js; "Gopher" is not Go). */
export function names(text: string, tech: string): boolean {
  if (!tech.trim()) return false;
  return new RegExp(
    `(^|[^a-z0-9])${escape(tech.toLowerCase())}($|[^a-z0-9])`
  ).test(text.toLowerCase());
}

/**
 * A project's notes as separations: each section of its text goes on the
 * plate of the inks it names (interface on P1, systems on P2, both when they
 * are level or it names none). No text is added or moved; this only says
 * which plate each part prints on.
 */
export function separations(
  sections: readonly ProjectSection[],
  stack: readonly string[]
): Note[] {
  return sections.map((section) => {
    const text = [section.heading ?? "", ...section.body.map(blockText)].join(
      " "
    );
    const named = stack.filter((tech) => names(text, tech));
    return {
      ...section,
      names: named,
      ink: named.length > 0 ? dominantInk(named) : "both",
    };
  });
}

export type Patch = {
  id: string;
  /** What the patch is, as a densitometer would name it. */
  name: string;
  /** The fact it reads. */
  fact: string;
  /** How it is drawn on the strip. */
  swatch: "p1" | "p2" | "both" | "p3" | "paper";
};

const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/**
 * The proof's control strip: one patch per fact the loupe can read. Every
 * fact is also printed elsewhere on the page.
 */
export function proofPatches(project: Project, notes: number): Patch[] {
  const plates = separate(project.stack);
  const list = (items: string[]) =>
    items.length ? `: ${items.join(", ")}` : "";
  return [
    {
      id: "p1",
      name: "P1 solid",
      fact: `${count(plates.p1.length, "interface ink", "interface inks")}${list(plates.p1)}`,
      swatch: "p1",
    },
    {
      id: "p2",
      name: "P2 solid",
      fact: `${count(plates.p2.length, "systems ink", "systems inks")}${list(plates.p2)}`,
      swatch: "p2",
    },
    {
      id: "both",
      name: "Overprint",
      fact: `${count(plates.both.length, "ink", "inks")} on both plates${list(plates.both)}`,
      swatch: "both",
    },
    {
      id: "stamp",
      name: "P3 stamp",
      fact: `${printStatus[project.status].label} (${printStatus[project.status].meaning.toLowerCase()})`,
      swatch: "p3",
    },
    {
      id: "paper",
      name: "Paper",
      fact: `${project.year != null ? `First printed ${project.year}` : "Year not set"}, ${count(notes, "note", "notes")} on the proof`,
      swatch: "paper",
    },
  ];
}

export type Segment = { text: string; ink: Ink | null };

/**
 * `text` cut where it names one of `stack` (as a word, like `names`), each
 * named tool tagged with its plate's ink. Longer names win ("Next.js" before
 * "Next"); the pieces join back to `text` exactly.
 */
export function inkSegments(text: string, stack: readonly string[]): Segment[] {
  const tools = [...new Set(stack.map((t) => t.trim()).filter(Boolean))].sort(
    (a, b) => b.length - a.length
  );
  if (tools.length === 0 || !text) return text ? [{ text, ink: null }] : [];
  const pattern = new RegExp(
    `(?<![a-z0-9])(${tools.map(escape).join("|")})(?![a-z0-9])`,
    "gi"
  );
  const byName = new Map(tools.map((t) => [t.toLowerCase(), t]));
  const out: Segment[] = [];
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const word = match[0];
    const at = match.index;
    if (at > last) out.push({ text: text.slice(last, at), ink: null });
    out.push({
      text: word,
      ink: inkFor(byName.get(word.toLowerCase()) ?? word),
    });
    last = at + word.length;
  }
  if (last < text.length) out.push({ text: text.slice(last), ink: null });
  return out;
}

/** The decorator a named tool prints with, one per ink. */
export const INK_MARK: Record<Ink, string> = {
  p1: "ink-p1",
  p2: "ink-p2",
  both: "ink-both",
};

/**
 * A note's copy with every named tool marked with its plate's ink, as a
 * Portable Text decorator. Spans are only cut, never rewritten: the text,
 * its other marks and its links stay as they were.
 */
export function inkBlocks(
  blocks: readonly PortableTextBlock[],
  stack: readonly string[]
): PortableTextBlock[] {
  return blocks.map((block) => {
    if (block._type !== "block") return block;
    const children: PortableTextBlock["children"] = [];
    for (const child of block.children) {
      if (child._type !== "span" || typeof child.text !== "string") {
        children.push(child);
        continue;
      }
      const marks = Array.isArray(child.marks)
        ? child.marks.filter((m): m is string => typeof m === "string")
        : [];
      const key = typeof child._key === "string" ? child._key : "s";
      const parts = inkSegments(child.text, stack);
      if (parts.length <= 1 && parts[0]?.ink == null) {
        children.push(child);
        continue;
      }
      parts.forEach((part, n) => {
        children.push({
          _type: "span",
          _key: `${key}-${n}`,
          text: part.text,
          marks: part.ink ? [...marks, INK_MARK[part.ink]] : marks,
        });
      });
    }
    return { ...block, children };
  });
}
