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
  /\b(approach|build|built|making|made|how|stack|architecture|implementation|technical|technology|tech|engineering|process|tools?|under the hood|method)\b/i;
/** Headings that name what it does or what came of it. */
const DOING_HEADING =
  /\b(problem|result|results|outcome|impact|what|why|features?|use|usage|overview|story|lessons?)\b/i;
/** Sentences that describe the making, in a section without a heading. */
const MAKING_TEXT =
  /\b(built (with|on|in|using)|written in|runs? (on|through)|powered by|implemented (in|with)|styled with|deployed (on|to)|stack)\b/i;

/** The plain text of a section, for reading only (never shown altered). */
export const sectionText = (section: ProjectSection) =>
  section.body.map(blockText).join(" ");

/** Which reading a section belongs to: its heading decides, else its text. */
export function faceOf(section: ProjectSection): Face {
  const heading = section.heading;
  if (heading) {
    if (DOING_HEADING.test(heading)) return "on";
    if (MAKING_HEADING.test(heading)) return "off";
    return "on";
  }
  return MAKING_TEXT.test(sectionText(section)) ? "off" : "on";
}

/**
 * The sections sorted into the two readings, each in its own order. The
 * lit reading is never left without words: when every section reads as
 * making, the first is moved to it.
 */
export function readingsOf(sections: readonly ProjectSection[]): {
  off: ProjectSection[];
  on: ProjectSection[];
} {
  const off: ProjectSection[] = [];
  const on: ProjectSection[] = [];
  for (const section of sections) {
    (faceOf(section) === "off" ? off : on).push(section);
  }
  const first = off[0];
  if (on.length === 0 && first) {
    on.push(first);
    off.shift();
  }
  return { off, on };
}
