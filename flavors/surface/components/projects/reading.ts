import { blockText } from "@/lib/data/sections";
import type { RichText } from "@/lib/data/types";

/** Words a minute, read aloud in the head: the tape's playback speed. */
export const READING_WPM = 230;

/** The shortest a section runs on the tape, so a one-liner still registers. */
const MIN_SECONDS = 4;

/** A section's reading time in whole seconds, from its own words. */
export function readingSeconds(body: RichText): number {
  let words = 0;
  for (const block of body) {
    const text = blockText(block).trim();
    if (text) words += text.split(/\s+/).length;
  }
  return Math.max(MIN_SECONDS, Math.round((words / READING_WPM) * 60));
}
