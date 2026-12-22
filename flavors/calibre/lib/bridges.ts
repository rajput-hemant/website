import { BRIDGES } from "@/flavors/calibre/lib/scene/poses";

/**
 * Which of the movement's bridges a section sits under. Up to three
 * sections take a bridge each; more are shared out in order, so the first
 * bridge holds the opening sections and the last the closing ones, never
 * all the overflow on one bridge.
 */
export function bridgeOf(index: number, count: number): number {
  if (count <= BRIDGES) return Math.min(index, BRIDGES - 1);
  return Math.min(BRIDGES - 1, Math.floor((index * BRIDGES) / count));
}

/** The open bridges as a bitmask: a bridge is off when any section under it is open. */
export function openMask(sections: readonly { open: boolean }[]): number {
  let mask = 0;
  sections.forEach((section, i) => {
    if (section.open) mask |= 1 << bridgeOf(i, sections.length);
  });
  return mask;
}

/**
 * A section's title for its screw: its own heading, or else its opening
 * words, cut at a word boundary near `max` characters, so a trigger reads
 * what lies under it instead of "Section 1 of 2".
 */
export function sectionTitle(
  heading: string | undefined,
  text: string,
  max = 52
): string {
  const own = heading?.trim();
  if (own) return own;
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat.replace(/[.,;:!?]+$/, "");
  const cut = flat.slice(0, max);
  const space = cut.lastIndexOf(" ");
  const words = space > max * 0.5 ? cut.slice(0, space) : cut;
  return `${words.replace(/[\s.,;:!?-]+$/, "")}…`;
}
