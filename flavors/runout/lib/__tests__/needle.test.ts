import { describe, expect, it } from "vitest";

import type { ProjectSection, RichText } from "@/lib/data/types";

import {
  bandAt,
  bandsOf,
  bandSpan,
  bandT,
  namedIn,
  NEEDLE_STEPS,
  notesEdge,
  notesOf,
  pageStop,
  readingAt,
  readingT,
  scrolledT,
  sentencesOf,
  stepStop,
  stopsOf,
} from "../needle";
import { stylusDepth, tracksOf } from "../release";

const para = (text: string, key: string): RichText => [
  {
    _type: "block",
    _key: key,
    style: "normal",
    markDefs: [],
    children: [{ _type: "span", _key: `${key}s`, text, marks: [] }],
  },
];

const section = (id: string, text: string): ProjectSection => ({
  id,
  body: para(text, id),
});

const notes = notesOf([
  section("one", "First one here. Second one is longer than that."),
  section("two", "Only sentence in two."),
]);
const bands = bandsOf(tracksOf(["TypeScript", "Hono", "Bun"]));

describe("sentencesOf", () => {
  it("cuts text into its sentences, as written", () => {
    expect(sentencesOf("One. Two words? Three!")).toEqual([
      "One.",
      "Two words?",
      "Three!",
    ]);
    expect(sentencesOf("   ")).toEqual([]);
  });
});

describe("notesOf", () => {
  it("weights each sentence by its words and never invents text", () => {
    expect(notes[0]?.sentences).toEqual([
      "First one here.",
      "Second one is longer than that.",
    ]);
    expect(notes[0]?.weights).toEqual([3, 6]);
    expect(notesOf([section("e", "  ")])[0]?.sentences).toEqual(["Untitled"]);
  });
});

describe("bands along the travel", () => {
  it("takes side A then side B, the stack's own tracks", () => {
    expect(bands.map((b) => b.code)).toEqual(["A1", "A2", "B1"]);
    expect(bands[2]?.name).toBe("Bun");
  });

  it("gives each band an equal stretch, measured from its outer edge", () => {
    expect(bandAt(3, 0)).toEqual({ index: 0, at: 0 });
    expect(bandAt(3, 0.5).index).toBe(1);
    expect(bandAt(3, 0.5).at).toBeCloseTo(0.5);
    expect(bandAt(3, 1)).toEqual({ index: 2, at: 1 });
    expect(bandAt(0, 0.5).index).toBe(-1);
    expect(bandAt(3, Number.NaN).index).toBe(0);
    expect(bandT(3, 2)).toBeCloseTo(2 / 3);
  });

  it("keeps the stylus clear of the lands", () => {
    expect(stylusDepth(0)).toBeCloseTo(0.08);
    expect(stylusDepth(1)).toBeCloseTo(0.92);
    expect(stylusDepth(-3)).toBeCloseTo(0.08);
  });
});

describe("the reading under the needle", () => {
  it("moves on sentence by sentence as the needle travels", () => {
    // 3 + 6 + 4 words: 13 in all.
    expect(readingAt(notes, 0)).toMatchObject({ note: 0, sentence: 0 });
    expect(readingAt(notes, 4 / 13)).toMatchObject({ note: 0, sentence: 1 });
    expect(readingAt(notes, 10 / 13)).toMatchObject({ note: 1, sentence: 0 });
    expect(readingAt(notes, 1)).toMatchObject({ note: 1, sentence: 0 });
    expect(readingAt([], 0.5).note).toBe(-1);
  });

  it("maps the reader's scroll back onto the travel", () => {
    expect(readingT(notes, 0, 0)).toBe(0);
    expect(readingT(notes, 1, 0)).toBeCloseTo(9 / 13);
    expect(readingT(notes, 1, 1)).toBe(1);
    for (const t of [0.1, 0.4, 0.8]) {
      const r = readingAt(notes, t);
      expect(readingT(notes, r.note, r.progress)).toBeCloseTo(t, 5);
    }
  });

  it("names the bands a note plays across", () => {
    expect(bandSpan(notes, bands, 0)).toBe("A1 to B1");
    expect(bandSpan(notes, bands, 1)).toBe("B1");
    expect(bandSpan(notes, [], 0)).toBe("");
  });
});

describe("stepping the needle by key", () => {
  const stops = stopsOf(notes, bands.length);

  it("stops at every band and every sentence, in order", () => {
    expect(stops[0]).toBe(0);
    expect(stops.at(-1)).toBe(1);
    expect(stops).toContain(Math.round((NEEDLE_STEPS * 2) / 3) / NEEDLE_STEPS);
    expect(stops).toContain(Math.round((NEEDLE_STEPS * 3) / 13) / NEEDLE_STEPS);
    expect([...stops].toSorted((a, b) => a - b)).toEqual(stops);
  });

  it("steps to the next or previous stop, and holds at the ends", () => {
    expect(stepStop(stops, 0, 1)).toBe(stops[1]);
    expect(stepStop(stops, stops[2] ?? 0, -1)).toBe(stops[1]);
    expect(stepStop(stops, 0, -1)).toBe(0);
    expect(stepStop(stops, 1, 1)).toBe(1);
  });
});

describe("past the end of the notes", () => {
  it("says where the reading line is against the notes", () => {
    expect(notesEdge(300, 900, 200)).toBe(-1);
    expect(notesEdge(100, 900, 200)).toBe(0);
    expect(notesEdge(-900, 200, 200)).toBe(1);
  });

  it("holds the run-out past the last note and the lead-in above the first", () => {
    // The section hook names note 1 finished once none is under the line;
    // the edge wins, so the needle never jumps back into the record.
    expect(scrolledT(notes, 1, 0, 1)).toBe(1);
    expect(scrolledT(notes, 1, 0, 0)).toBe(1);
    expect(scrolledT(notes, -1, 1, 0)).toBe(0);
    expect(scrolledT(notes, -1, -1, 0)).toBe(0);
    expect(scrolledT(notes, 0, 1, 1)).toBe(1);
    expect(scrolledT(notes, 0, 0, 1)).toBeCloseTo(readingT(notes, 0, 1));
  });
});

describe("pageStop", () => {
  it("never moves backwards on Page Down, nor forwards on Page Up", () => {
    expect(pageStop(3, 0, 1)).toBeCloseTo(1 / 3);
    expect(pageStop(3, 0.7, 1)).toBe(1);
    expect(pageStop(3, 1, 1)).toBe(1);
    expect(pageStop(3, 1, -1)).toBeCloseTo(2 / 3);
    expect(pageStop(3, 2 / 3, -1)).toBeCloseTo(1 / 3);
    expect(pageStop(3, 0.1, -1)).toBe(0);
    expect(pageStop(3, 0, -1)).toBe(0);
    for (const t of [0, 0.2, 0.5, 0.9, 1]) {
      expect(pageStop(3, t, 1)).toBeGreaterThanOrEqual(t);
      expect(pageStop(3, t, -1)).toBeLessThanOrEqual(t);
    }
  });
});

describe("namedIn", () => {
  it("pairs a band with a sentence only where the sentence names it", () => {
    const stack = bandsOf(
      tracksOf(["Next.js", "TypeScript", "Bun", "Tailwind CSS", "Jotai"])
    );
    expect(
      namedIn(
        "It is built with Next.js 14 and TypeScript, styled with Tailwind CSS.",
        stack
      ).map((i) => stack[i]?.name)
    ).toEqual(["Next.js", "TypeScript", "Tailwind CSS"]);
    expect(namedIn("The bundle is small.", stack)).toEqual([]);
    expect(namedIn("Runs on bun.", stack).map((i) => stack[i]?.name)).toEqual([
      "Bun",
    ]);
    expect(namedIn("Data sits in PostgreSQL.", stack)).toEqual([]);
  });
});
