import { describe, expect, it } from "vitest";

import { experience, projects, skills } from "@/content/fallback";

import { mentions, patchMap } from "../patch-map";

describe("mentions", () => {
  it("matches a skill as a word of its own", () => {
    expect(mentions("Built with TypeScript and Bun.", "TypeScript")).toBe(true);
    expect(mentions("built with typescript", "TypeScript")).toBe(true);
    expect(mentions("Shipped on Node.js daily", "Node.js")).toBe(true);
  });

  it("never lights a short skill from an ordinary word", () => {
    expect(mentions("We had to go faster", "Go")).toBe(false);
    expect(mentions("Google Cloud", "Go")).toBe(false);
    expect(mentions("A service in Go.", "Go")).toBe(true);
    expect(mentions("a bun in the oven", "Bun")).toBe(false);
  });

  it("does not match inside a longer name", () => {
    expect(mentions("JavaScript", "Java")).toBe(false);
    expect(mentions("React Native", "React")).toBe(true);
  });
});

describe("patchMap", () => {
  const map = patchMap(skills, projects, experience);

  it("has one jack per skill and one output per project and role", () => {
    const jacks = skills.reduce((sum, group) => sum + group.items.length, 0);
    expect(map.lights).toHaveLength(jacks);
    expect(map.outputs).toHaveLength(projects.length + experience.length);
    expect(map.groups.map((group) => group.title)).toEqual(
      skills.map((group) => group.title)
    );
  });

  it("lights exactly the projects that list the skill in their stack", () => {
    const names = map.groups.flatMap((group) => group.jacks);
    names.forEach((skill, i) => {
      const lit = (map.lights[i] ?? []).filter((n) => n < projects.length);
      const expected = projects.flatMap((project, n) =>
        project.stack.some((s) => s.toLowerCase() === skill.toLowerCase())
          ? [n]
          : []
      );
      expect(lit, skill).toEqual(expected);
    });
  });

  it("links projects to their pages and roles to their place on /work", () => {
    const project = map.outputs.find((o) => o.kind === "project");
    const role = map.outputs.find((o) => o.kind === "role");
    expect(project?.href).toMatch(/^\/projects\/[\w-]+$/);
    expect(role?.href).toMatch(/^\/work#[\w-]+$/);
  });
});
