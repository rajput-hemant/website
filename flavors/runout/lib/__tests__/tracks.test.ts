import { describe, expect, it } from "vitest";

import type { ProjectSection, RichText } from "@/lib/data/types";

import { runningTime, sectionTracks, trackTitle } from "../tracks";

const para = (text: string, key = "k"): RichText => [
  {
    _type: "block",
    _key: key,
    style: "normal",
    markDefs: [],
    children: [{ _type: "span", _key: `${key}s`, text, marks: [] }],
  },
];

const section = (id: string, text: string, heading?: string): ProjectSection =>
  heading === undefined
    ? { id, body: para(text, id) }
    : { id, heading, body: para(text, id) };

describe("runningTime", () => {
  it("sets minutes and seconds", () => {
    expect(runningTime(0)).toBe("0:00");
    expect(runningTime(65)).toBe("1:05");
    expect(runningTime(59.6)).toBe("1:00");
    expect(runningTime(-4)).toBe("0:00");
  });
});

describe("trackTitle", () => {
  it("uses the heading when there is one", () => {
    expect(trackTitle(section("a", "Body text here", "The problem"))).toBe(
      "The problem"
    );
  });

  it("falls back to the opening words, never more", () => {
    expect(
      trackTitle(
        section("a", "A Flutter calculator following Google's Material Design.")
      )
    ).toBe("A Flutter calculator following Google's…");
    expect(trackTitle(section("a", "Short one."))).toBe("Short one");
    expect(trackTitle(section("a", "   "))).toBe("Untitled");
  });
});

describe("sectionTracks", () => {
  it("cuts the first half to side A, rounded up", () => {
    const tracks = sectionTracks([
      section("one", "a b c"),
      section("two", "d e f"),
      section("three", "g h i"),
    ]);
    expect(tracks.A.map((t) => t.code)).toEqual(["A1", "A2"]);
    expect(tracks.B.map((t) => t.code)).toEqual(["B1"]);
    expect(tracks.B[0]?.id).toBe("three");
    expect(tracks.B[0]?.side).toBe("B");
  });

  it("leaves side B blank for a single section, and none for none", () => {
    expect(sectionTracks([section("only", "words")]).B).toEqual([]);
    expect(sectionTracks([])).toEqual({ A: [], B: [] });
  });

  it("times a track by its words, five seconds at least", () => {
    const long = Array.from({ length: 400 }, () => "word").join(" ");
    const [track] = sectionTracks([section("long", long)]).A;
    expect(track?.time).toBe("2:00");
    const [short] = sectionTracks([section("short", "hi")]).A;
    expect(short?.time).toBe("0:05");
  });
});
