import {
  inkBlocks,
  inkSegments,
  names,
  proofPatches,
  separations,
} from "@/flavors/press/lib/separations";
import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback";
import { projectSections } from "@/lib/data/sections";
import type { Project } from "@/lib/data/types";

const infinitunes = projects.find((p) => p.slug === "infinitunes");

describe("names", () => {
  it("matches a technology as a word, punctuation included", () => {
    expect(names("Built with Next.js 14 and TypeScript", "Next.js")).toBe(true);
    expect(names("A Gopher's tale", "Go")).toBe(false);
    expect(names("in Go and Java", "Go")).toBe(true);
    expect(names("anything", "")).toBe(false);
  });
});

describe("separations", () => {
  it("puts each note on the plate of the inks it names, text untouched", () => {
    if (!infinitunes) throw new Error("fixture missing");
    const sections = projectSections(infinitunes);
    const notes = separations(sections, infinitunes.stack);
    expect(notes.map((n) => n.id)).toEqual(sections.map((s) => s.id));
    expect(notes.map((n) => n.body)).toEqual(sections.map((s) => s.body));
    // The first paragraph names no stack item; the second names most of it.
    expect(notes[0]?.ink).toBe("both");
    expect(notes[1]?.names).toContain("Tailwind CSS");
    expect(notes[1]?.names).toContain("Supabase");
  });
});

describe("proofPatches", () => {
  it("reads only real facts, one patch per plate plus stamp and paper", () => {
    const project: Project = {
      id: "x",
      slug: "x",
      name: "X",
      tagline: "",
      description: [],
      stack: ["React", "Rust", "TypeScript"],
      featured: false,
      status: "wip",
      year: 2023,
    };
    const patches = proofPatches(project, 2);
    expect(patches.map((p) => p.fact)).toEqual([
      "1 interface ink: React",
      "1 systems ink: Rust",
      "1 ink on both plates: TypeScript",
      "Proofing (in progress)",
      "First printed 2023, 2 notes on the proof",
    ]);
  });
});

describe("inkSegments", () => {
  it("cuts out each named tool with its plate's ink, text intact", () => {
    const text = "A React front on a Go API, typed with TypeScript; no Gopher.";
    const parts = inkSegments(text, ["Go", "React", "TypeScript"]);
    expect(parts.map((p) => p.text).join("")).toBe(text);
    expect(parts.filter((p) => p.ink).map((p) => [p.text, p.ink])).toEqual([
      ["React", "p1"],
      ["Go", "p2"],
      ["TypeScript", "both"],
    ]);
  });

  it("prefers the longer name and leaves text without names alone", () => {
    expect(inkSegments("Next.js app", ["Next", "Next.js"])[0]?.text).toBe(
      "Next.js"
    );
    expect(inkSegments("plain", ["Go"])).toEqual([
      { text: "plain", ink: null },
    ]);
    expect(inkSegments("", ["Go"])).toEqual([]);
  });
});

describe("inkBlocks", () => {
  it("marks named tools on every note of a real project", () => {
    if (!infinitunes) throw new Error("fixture missing");
    const sections = projectSections(infinitunes);
    const spans = (blocks: ReturnType<typeof inkBlocks>) =>
      blocks.flatMap((b) =>
        b.children.map((c) => ({
          text: typeof c.text === "string" ? c.text : "",
          marks: Array.isArray(c.marks)
            ? c.marks.filter((m): m is string => typeof m === "string")
            : [],
        }))
      );
    const inked = spans(
      sections.flatMap((s) => inkBlocks(s.body, infinitunes.stack))
    );
    expect(inked.some((s) => s.marks.some((m) => m.startsWith("ink-")))).toBe(
      true
    );
    // Only cut: the text, read through, is unchanged.
    const plain = spans(sections.flatMap((s) => s.body));
    expect(inked.map((s) => s.text).join("")).toBe(
      plain.map((s) => s.text).join("")
    );
  });
});
