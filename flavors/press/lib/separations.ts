import { blockText } from "@/lib/data/sections";
import type { Project, ProjectSection } from "@/lib/data/types";

import { dominantInk, printStatus, separate, type Ink } from "./proof";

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
