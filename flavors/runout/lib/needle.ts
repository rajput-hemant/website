import type { ProjectSection } from "@/lib/data/types";

import type { Side, Track } from "./release";
import { sectionText, trackTitle } from "./tracks";

/**
 * The needle's travel across a release, as one number `t` from 0 (the
 * lead-in of side A) to 1 (the run-out of the last side with bands). Two
 * real things are laid along it, never invented:
 *
 * - the record's bands, one per item of the stack (the same tracks the
 *   sleeve, the crate and Home draw), each an equal stretch of the travel;
 * - the sleeve notes, each section a stretch as long as its words, and
 *   each sentence a stretch of its section, so the reading under the
 *   needle moves on sentence by sentence as the arm swings in.
 */

/** Whole steps across the travel: the range input's scale, fine enough to feel continuous. */
export const NEEDLE_STEPS = 1000;

export type NeedleBand = Pick<Track, "code" | "side" | "name">;

export type NeedleNote = {
  /** The section's element id. */
  id: string;
  /** Its heading, else its opening words. */
  title: string;
  /** Its sentences, in order, as written. */
  sentences: string[];
  /** Words per sentence, the weight of each stretch. */
  weights: number[];
};

const wordsIn = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** A text's sentences, trimmed, as the platform's segmenter cuts them. */
export function sentencesOf(text: string): string[] {
  const segmenter = new Intl.Segmenter(undefined, { granularity: "sentence" });
  return Array.from(segmenter.segment(text), (s) => s.segment.trim()).filter(
    Boolean
  );
}

/** The sleeve notes as the needle reads them. */
export function notesOf(sections: readonly ProjectSection[]): NeedleNote[] {
  return sections.map((section) => {
    const found = sentencesOf(sectionText(section));
    const sentences = found.length > 0 ? found : [trackTitle(section)];
    return {
      id: section.id,
      title: trackTitle(section),
      sentences,
      weights: sentences.map((s) => Math.max(1, wordsIn(s))),
    };
  });
}

/** Side A's bands, then side B's. */
export const bandsOf = (tracks: Record<Side, readonly NeedleBand[]>) => [
  ...tracks.A,
  ...tracks.B,
];

const clamp01 = (t: number) =>
  Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0;

/**
 * The band under the needle at `t`, and how far into it from its outer
 * edge (0..1). With no bands, -1.
 */
export function bandAt(
  count: number,
  t: number
): { index: number; at: number } {
  if (count <= 0) return { index: -1, at: 0 };
  const x = clamp01(t) * count;
  const index = Math.min(count - 1, Math.floor(x));
  return { index, at: Math.min(1, Math.max(0, x - index)) };
}

/** `t` at the start of band `index` (just inside it). */
export const bandT = (count: number, index: number) =>
  count <= 0 ? 0 : clamp01(index / count);

const totalOf = (notes: readonly NeedleNote[]) =>
  notes.reduce((sum, n) => sum + n.weights.reduce((a, b) => a + b, 0), 0);

export type Reading = {
  /** The note under the needle, or -1 with no notes. */
  note: number;
  /** Its sentence under the needle. */
  sentence: number;
  /** How far through the note, 0..1. */
  progress: number;
};

/** The note and sentence under the needle at `t`. */
export function readingAt(notes: readonly NeedleNote[], t: number): Reading {
  const total = totalOf(notes);
  if (notes.length === 0 || total <= 0) {
    return { note: -1, sentence: -1, progress: 0 };
  }
  // A hair short of the end, so t = 1 reads the last sentence, not past it.
  let left = clamp01(t) * total * (1 - 1e-9);
  for (let n = 0; n < notes.length; n++) {
    const weights = notes[n]?.weights ?? [];
    const size = weights.reduce((a, b) => a + b, 0);
    if (left < size || n === notes.length - 1) {
      let into = 0;
      for (let s = 0; s < weights.length; s++) {
        const w = weights[s] ?? 0;
        if (left < into + w || s === weights.length - 1) {
          return {
            note: n,
            sentence: s,
            progress: size > 0 ? Math.min(1, left / size) : 0,
          };
        }
        into += w;
      }
    }
    left -= size;
  }
  return { note: notes.length - 1, sentence: 0, progress: 1 };
}

/** `t` for `progress` (0..1) through note `index`: the reader's scroll, as the needle's place. */
export function readingT(
  notes: readonly NeedleNote[],
  index: number,
  progress: number
): number {
  const total = totalOf(notes);
  if (total <= 0 || index < 0) return 0;
  let before = 0;
  for (let n = 0; n < Math.min(index, notes.length); n++) {
    before += notes[n]?.weights.reduce((a, b) => a + b, 0) ?? 0;
  }
  const size = notes[index]?.weights.reduce((a, b) => a + b, 0) ?? 0;
  return clamp01((before + size * clamp01(progress)) / total);
}

/**
 * Every place the needle can be stepped to by key: each band's start and
 * each sentence's start, in order, without repeats.
 */
export function stopsOf(notes: readonly NeedleNote[], bands: number): number[] {
  const total = totalOf(notes);
  const out: number[] = [];
  for (let i = 0; i < bands; i++) out.push(bandT(bands, i));
  if (total > 0) {
    let at = 0;
    for (const note of notes) {
      for (const w of note.weights) {
        out.push(at / total);
        at += w;
      }
    }
  }
  out.push(1);
  const rounded = out.map((t) => Math.round(t * NEEDLE_STEPS) / NEEDLE_STEPS);
  return [...new Set(rounded)].toSorted((a, b) => a - b);
}

/** The next stop after `t` (dir 1) or before it (dir -1); `t` itself at either end. */
export function stepStop(stops: readonly number[], t: number, dir: 1 | -1) {
  const eps = 0.5 / NEEDLE_STEPS;
  if (dir > 0) return stops.find((s) => s > t + eps) ?? t;
  return stops.findLast((s) => s < t - eps) ?? t;
}

/** The bands a note plays across, as "A1" or "A1 to B2". */
export function bandSpan(
  notes: readonly NeedleNote[],
  bands: readonly NeedleBand[],
  index: number
): string {
  if (bands.length === 0) return "";
  const start = readingT(notes, index, 0);
  const end = readingT(notes, index, 1);
  const first = bands[bandAt(bands.length, start).index]?.code ?? "";
  // The band the note ends in, not the next one it only touches.
  const last =
    bands[bandAt(bands.length, Math.max(start, end - 1e-6)).index]?.code ?? "";
  return first === last ? first : `${first} to ${last}`;
}
