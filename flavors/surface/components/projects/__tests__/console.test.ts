import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback";
import { richText } from "@/content/fallback/rich-text";

import { faderAt, yearSpan } from "../console";
import { READING_WPM, readingSeconds } from "../reading";

describe("console faders", () => {
  it("spans the earliest year to the latest", () => {
    const years = projects.flatMap((p) => (p.year != null ? [p.year] : []));
    const span = yearSpan(projects);
    expect(span.from).toBe(Math.min(...years));
    expect(span.to).toBeGreaterThan(span.from);
  });

  it("keeps a usable span with one year or none", () => {
    const first = projects[0];
    if (!first) throw new Error("no fallback projects");
    expect(yearSpan([{ ...first, year: 2024 }])).toEqual({
      from: 2024,
      to: 2025,
    });
    expect(yearSpan([]).to).toBeGreaterThan(yearSpan([]).from);
  });

  it("puts a year on the fader from 0 at the bottom to 1 at the top", () => {
    const span = { from: 2020, to: 2024 };
    expect(faderAt(2020, span)).toBe(0);
    expect(faderAt(2024, span)).toBe(1);
    expect(faderAt(2022, span)).toBe(0.5);
    expect(faderAt(null, span)).toBe(0);
  });
});

describe("reading time", () => {
  it("counts the section's own words at reading pace", () => {
    const words = Array.from({ length: READING_WPM }, () => "word").join(" ");
    expect(readingSeconds(richText(words))).toBe(60);
  });

  it("gives a short section a floor so it still registers", () => {
    expect(readingSeconds(richText("Hi."))).toBeGreaterThan(0);
  });
});
