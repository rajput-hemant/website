import {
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
