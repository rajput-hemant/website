import { blockText } from "@/lib/data/sections";
import type { ProjectSection } from "@/lib/data/types";

/** The longest stop name the strip map and the run list print in full. */
export const STOP_NAME_MAX = 22;

/** How many of the project's stack a paragraph must name to be "the stack". */
const STACK_NAMES = 2;

/** A section's words as one plain string. */
export function sectionText(section: Pick<ProjectSection, "body">): string {
  return section.body
    .map(blockText)
    .filter((text) => text.length > 0)
    .join(" ");
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");

/**
 * Where `text` first names `tech`, as a whole word (case ignored), or -1.
 * "Next.js 14" names Next.js; "Rustacean" does not name Rust.
 */
export function firstMention(text: string, tech: string): number {
  if (!tech) return -1;
  const pattern = new RegExp(
    `(^|[^\\p{L}\\p{N}])${escape(tech)}(?![\\p{L}\\p{N}])`,
    "iu"
  );
  const match = pattern.exec(text);
  if (!match) return -1;
  return match.index + (match[1]?.length ?? 0);
}

/**
 * A section's stop name. Its heading when it has one. A section without a
 * heading is named for what it does on the ride, never by a cut-off
 * sentence: the first is where the reader boards, one that names at least
 * two of the project's own stack is the stack, and any other is further
 * down the line. Nothing about the project is made up.
 */
export function stopName(
  section: Pick<ProjectSection, "heading" | "body">,
  i: number,
  stack: readonly string[] = []
): string {
  if (section.heading) return section.heading;
  if (i === 0) return "Boarding";
  const text = sectionText(section);
  const named = stack.filter((tech) => firstMention(text, tech) >= 0).length;
  if (named >= STACK_NAMES) return "The stack";
  return "Down the line";
}

/** Where the ride first names a stop: a section's index and how far into its text, 0 to 1. */
export type CallingPoint = { section: number; at: number };

/**
 * For each stop on the calling pattern (the stack), where the ride first
 * names it. A stop the text never names gets `null`; the service still
 * calls there, at the end of the line.
 */
export function callingPoints(
  sections: readonly Pick<ProjectSection, "body">[],
  stack: readonly string[]
): (CallingPoint | null)[] {
  const texts = sections.map(sectionText);
  return stack.map((tech) => {
    for (let s = 0; s < texts.length; s++) {
      const text = texts[s] ?? "";
      const at = firstMention(text, tech);
      if (at >= 0) return { section: s, at: at / Math.max(1, text.length) };
    }
    return null;
  });
}

/**
 * Which stops have been called at for a reader `progress` (0 to 1, in
 * steps) through section `index`: every stop named in an earlier section,
 * those named so far in this one, and, once the ride is done, every stop.
 * `-1` is before the first section.
 */
export function calledAt(
  points: readonly (CallingPoint | null)[],
  index: number,
  progress: number,
  done: boolean
): boolean[] {
  return points.map((point) => {
    if (done) return true;
    if (!point || index < 0) return false;
    if (point.section < index) return true;
    return point.section === index && point.at <= progress;
  });
}
