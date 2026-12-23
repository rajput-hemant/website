import { blockText } from "@/lib/data/sections";
import type { ProjectSection } from "@/lib/data/types";

import type { Side, Track } from "./release";

/** A section of the sleeve notes cut as a track: its code, side and running time. */
export type SectionTrack = Track & {
  /** The section's element id, the needle's `#` target. */
  id: string;
  /** The section's own heading, when it has one. */
  heading: string | undefined;
  /** Reading time at 200 words a minute, as a record lists a track: "1:05". */
  time: string;
  seconds: number;
};

const WORDS_PER_MINUTE = 200;
const EXCERPT_WORDS = 5;

/** The section's words as one plain string. */
export function sectionText(section: ProjectSection): string {
  return section.body.map(blockText).filter(Boolean).join(" ");
}

/** "0:45", "12:03": minutes and seconds, a record sleeve's running time. */
export function runningTime(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The track's title: the heading, else the section's opening words. */
export function trackTitle(section: ProjectSection): string {
  const heading = section.heading?.trim();
  if (heading) return heading;
  const words = sectionText(section).split(/\s+/).filter(Boolean);
  if (words.length === 0) return "Untitled";
  const cut = words.slice(0, EXCERPT_WORDS).join(" ");
  const trimmed = cut.replace(/[\s,.;:!?]+$/, "");
  return words.length > EXCERPT_WORDS ? `${trimmed}…` : trimmed;
}

/**
 * The sleeve notes as a record: side A takes the first half of the
 * sections (rounded up), side B the rest, so a long case study turns over
 * halfway. A single section is a one-track side A and a blank side B.
 */
export function sectionTracks(
  sections: readonly ProjectSection[]
): Record<Side, SectionTrack[]> {
  const split = Math.ceil(sections.length / 2);
  const make = (side: Side, list: readonly ProjectSection[]) =>
    list.map((section, i) => {
      const words = sectionText(section).split(/\s+/).filter(Boolean).length;
      const seconds = Math.max(5, (words / WORDS_PER_MINUTE) * 60);
      return {
        code: `${side}${i + 1}`,
        side,
        name: trackTitle(section),
        id: section.id,
        heading: section.heading?.trim() || undefined,
        seconds,
        time: runningTime(seconds),
      };
    });
  return {
    A: make("A", sections.slice(0, split)),
    B: make("B", sections.slice(split)),
  };
}
