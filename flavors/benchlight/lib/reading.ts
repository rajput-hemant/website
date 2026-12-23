import type { PortableTextBlock } from "@portabletext/react";

import { blockText } from "@/lib/data/sections";
import type { ProjectSection } from "@/lib/data/types";

/**
 * The two readings of a job's page. With the transformer off the reader
 * sees the pattern: how the work was made. Switched on, the sign lights
 * and the page turns to what the work does and what came of it.
 */
export type Face = "off" | "on";

/** Headings that name how a thing was made. */
const MAKING_HEADING =
  /\b(approach|build|built|making|made|how|stack|architecture|implementation|technical|technology|tech|engineering|process|tools?|under the hood|method|infrastructure|internals|design decisions?)\b/i;
/** Headings that name what it does or what came of it. */
const DOING_HEADING =
  /\b(problem|result|results|outcome|impact|what|why|features?|use|usage|overview|story|lessons?|context|goals?|background)\b/i;
/** Words that describe the making, in a section's text. */
const MAKING_TEXT =
  /\b(built (with|on|in|using)|written (in|with)|runs? (on|through)|powered by|implemented (in|with)|styled with|deployed (on|to)|deploys (on|to)|stack|ported|migrated|rewr(ote|itten)|started life|for state|ORM|framework|router|runtime|regenerates?|build scripts?|under the hood)\b/i;

/** The plain text of a section, for reading only (never shown altered). */
export const sectionText = (section: ProjectSection) =>
  section.body.map(blockText).join(" ");

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** How many of the project's own tools a text names, as written. */
export function toolsNamed(text: string, stack: readonly string[]): number {
  let n = 0;
  for (const tool of stack) {
    if (!tool.trim()) continue;
    // A tool's name as a word of its own, in its own case: "Go" is not "go".
    if (new RegExp(`(?<![\\w])${escape(tool)}(?![\\w])`).test(text)) n++;
  }
  return n;
}

/** Whether a text is about the making: its words, or two of the tools named. */
export const isMaking = (text: string, stack: readonly string[] = []) =>
  MAKING_TEXT.test(text) || toolsNamed(text, stack) >= 2;

/**
 * Which reading a section belongs to. A heading that names doing or
 * making decides; any other heading ("Notes", "Further notes") and a
 * section without one fall to their text.
 */
export function faceOf(
  section: ProjectSection,
  stack: readonly string[] = []
): Face {
  const heading = section.heading;
  if (heading) {
    if (DOING_HEADING.test(heading)) return "on";
    if (MAKING_HEADING.test(heading)) return "off";
  }
  return isMaking(sectionText(section), stack) ? "off" : "on";
}

/** Sentences, kept whole: a stop and a space before a capital. */
export const sentencesOf = (text: string) =>
  text
    .split(/(?<=[.!?])\s+(?=[A-Z"(])/)
    .map((s) => s.trim())
    .filter(Boolean);

/** A block whose words can be divided without losing a mark or a link. */
function plainBlock(block: PortableTextBlock): boolean {
  if (block._type !== "block" || block.listItem) return false;
  if (block.style && block.style !== "normal") return false;
  return block.children.every(
    (child) =>
      child._type === "span" &&
      typeof child.text === "string" &&
      (!Array.isArray(child.marks) || child.marks.length === 0)
  );
}

const plainSection = (id: string, text: string): ProjectSection => ({
  id,
  body: [
    {
      _type: "block",
      _key: id,
      style: "normal",
      markDefs: [],
      children: [{ _type: "span", _key: `${id}-t`, text, marks: [] }],
    },
  ],
});

/**
 * A section without a heading, one plain paragraph that tells both the
 * doing and the making, divided at its sentences into runs of one
 * reading each; the words are the project's own, in order, unchanged.
 * Any other section is kept whole. The story's very first sentence says
 * what the thing is, so it always reads lit.
 */
export function divide(
  section: ProjectSection,
  stack: readonly string[],
  opening: boolean
): { face: Face; section: ProjectSection }[] {
  const whole: { face: Face; section: ProjectSection }[] = [
    { face: opening ? "on" : faceOf(section, stack), section },
  ];
  const [block, ...rest] = section.body;
  if (section.heading || !block || rest.length > 0 || !plainBlock(block))
    return whole;
  const sentences = sentencesOf(blockText(block));
  if (sentences.length < 2) return whole;
  const runs: { face: Face; text: string[] }[] = [];
  sentences.forEach((sentence, i) => {
    const face: Face =
      opening && i === 0 ? "on" : isMaking(sentence, stack) ? "off" : "on";
    const last = runs[runs.length - 1];
    if (last && last.face === face) last.text.push(sentence);
    else runs.push({ face, text: [sentence] });
  });
  const only = runs.length === 1 ? runs[0] : undefined;
  if (only) return [{ face: only.face, section }];
  return runs.map((run, i) => ({
    face: run.face,
    section: plainSection(`${section.id}-${i + 1}`, run.text.join(" ")),
  }));
}

/**
 * The sections sorted into the two readings, each in its own order. The
 * lit reading is never left without words: when every section reads as
 * making, the first is moved to it.
 */
export function readingsOf(
  sections: readonly ProjectSection[],
  stack: readonly string[] = []
): {
  off: ProjectSection[];
  on: ProjectSection[];
} {
  const off: ProjectSection[] = [];
  const on: ProjectSection[] = [];
  sections.forEach((section, i) => {
    for (const part of divide(section, stack, i === 0)) {
      (part.face === "off" ? off : on).push(part.section);
    }
  });
  const first = off[0];
  if (on.length === 0 && first) {
    on.push(first);
    off.shift();
  }
  return { off, on };
}
