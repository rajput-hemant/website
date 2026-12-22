import { sleevePage } from "@/flavors/darkroom/lib/sleeve";
import { describe, expect, it } from "vitest";

import type { Education, Experience, Project } from "@/lib/data/types";

const school: Education = {
  id: "s",
  institution: "GLA University",
  degree: "B.Tech",
  location: "Mathura",
  startYear: 2019,
  endYear: 2023,
};

const role = (company: string, startDate: string): Experience => ({
  id: company.toLowerCase(),
  company,
  title: "Engineer",
  location: "Remote",
  remote: true,
  employmentType: "full-time",
  startDate,
  body: [],
  highlights: [],
});

const project = (slug: string, year: number | null): Project => ({
  id: slug,
  slug,
  name: slug.toUpperCase(),
  tagline: `${slug} line`,
  description: [],
  stack: [],
  featured: false,
  status: "maintained",
  year,
});

describe("sleeve page", () => {
  it("files the schooling first, then a pocket per year, oldest first", () => {
    const strips = sleevePage(
      [school],
      [role("Zunta", "2026-01-01"), role("MixR", "2024-07-01")],
      [project("lipi", 2024), project("calc", 2022), project("odd", null)]
    );
    expect(strips.map((s) => [s.period, s.note])).toEqual([
      ["2019 to 2023", "1 school"],
      ["2022", "1 frame shot"],
      ["2024", "1 role begun, 1 frame shot"],
      ["2026", "1 role begun"],
    ]);
    expect(strips[2]?.frames.map((f) => [f.kind, f.title, f.href])).toEqual([
      ["role", "MixR", "/work#mixr"],
      ["frame", "LIPI", "/projects/lipi"],
    ]);
  });

  it("has no schooling pocket without education", () => {
    expect(sleevePage([], [], [])).toEqual([]);
  });
});
