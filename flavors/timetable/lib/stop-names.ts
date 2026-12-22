import { blockText } from "@/lib/data/sections";
import type { ProjectSection } from "@/lib/data/types";

/** The longest stop name the strip map and the run list print in full. */
export const STOP_NAME_MAX = 22;

/**
 * A section's stop name: its heading, else the opening words of its first
 * paragraph, cut at a word boundary to {@link STOP_NAME_MAX} characters. A
 * section with no words of its own (a figure only) falls back to its place
 * on the run, so a name is never made up.
 */
export function stopName(
  section: Pick<ProjectSection, "heading" | "body">,
  i: number
): string {
  if (section.heading) return section.heading;
  const first = section.body.map(blockText).find((text) => text.length > 0);
  if (!first) return i === 0 ? "Boarding" : `Stop ${i + 1}`;
  const clean = first.replace(/[.,:;!?]+$/u, "");
  const words = clean.split(/\s+/u);
  let name = "";
  for (const word of words) {
    const next = name ? `${name} ${word}` : word;
    if (next.length > STOP_NAME_MAX) break;
    name = next;
  }
  if (!name) return `${clean.slice(0, STOP_NAME_MAX - 1)}…`;
  if (name.length === clean.length) return name;
  return `${name.replace(/[.,:;!?]+$/u, "")}…`;
}
