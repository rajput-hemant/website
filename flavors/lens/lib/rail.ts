import { blockText } from "@/lib/data/sections";
import type { ProjectSection } from "@/lib/data/types";

/** What an element on the rail carries: a part of the story, the stack, or the figures. */
export type RailKind = "section" | "stack" | "figures";

export type RailElement = {
  /** The panel's element id, and the `#` target. */
  id: string;
  /** 1-based, along the rail from the light. */
  n: number;
  /** A short name for the element, from the text it carries. */
  label: string;
  kind: RailKind;
  /** The section, for a `section` element. */
  section?: ProjectSection;
};

/** The most words a name takes from the text, and how many it shows when it must cut. */
const WORDS = 8;
const CUT = 6;

/**
 * A section's name on the rail: its heading when it has one, else its
 * opening phrase (up to the first comma or stop, when that comes within a
 * few words), else its opening words; never anything the text does not say.
 */
export function railLabel(section: ProjectSection, n: number): string {
  if (section.heading) return section.heading;
  const first = section.body.map(blockText).find((text) => text.length > 0);
  if (!first) return `Part ${n}`;
  const words = first.split(/\s+/);
  const clause = words.findIndex((word) => /[,.;:!?]$/.test(word));
  if (clause >= 0 && clause < WORDS) {
    return words
      .slice(0, clause + 1)
      .join(" ")
      .replace(/[,.;:!?]+$/, "");
  }
  if (words.length <= WORDS) return words.join(" ");
  return `${words.slice(0, CUT).join(" ")}…`;
}

/**
 * The elements on a project's rail: one per section, then the stack (when
 * there is one) and the figures (when there are any). At most `limit`
 * sections, so the rail stays readable; later sections ride on the last.
 */
export function railElements(
  sections: readonly ProjectSection[],
  extra: { stack: number; figures: number },
  limit = 4
): RailElement[] {
  const kept = sections.slice(0, limit);
  const rest = sections.slice(limit);
  const last = kept[kept.length - 1];
  const merged: ProjectSection[] =
    last && rest.length > 0
      ? [
          ...kept.slice(0, -1),
          { ...last, body: [...last.body, ...rest.flatMap((s) => s.body)] },
        ]
      : kept;
  const elements: RailElement[] = merged.map((section, i) => ({
    id: `part-${section.id}`,
    n: i + 1,
    label: railLabel(section, i + 1),
    kind: "section",
    section,
  }));
  if (extra.stack > 0) {
    elements.push({
      id: "part-stack",
      n: elements.length + 1,
      label: "The stack",
      kind: "stack",
    });
  }
  if (extra.figures > 0) {
    elements.push({
      id: "part-figures",
      n: elements.length + 1,
      label: extra.figures === 1 ? "The figure" : "The figures",
      kind: "figures",
    });
  }
  return elements;
}

/** How many elements start in the beam: two, so the first view is a comparison, or one if that is all there is. */
export const inBeamAtFirst = (count: number) => Math.min(2, count);
