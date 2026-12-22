import { designations, flightPlan } from "@/flavors/mission/lib/flight";
import {
  qualifications,
  systemKey,
} from "@/flavors/mission/lib/qualifications";
import { describe, expect, it } from "vitest";

import { experience } from "@/content/fallback/experience";
import { projects } from "@/content/fallback/projects";
import { skills } from "@/content/fallback/skills";

describe("qualifications", () => {
  it("reads a system under its common spellings as one", () => {
    expect(systemKey("Next.js")).toBe(systemKey("next"));
    expect(systemKey("Drizzle ORM")).toBe(systemKey("Drizzle"));
    expect(systemKey("C#")).not.toBe(systemKey("C"));
  });

  it("links every qualification only to missions that carried it", () => {
    const flight = flightPlan(experience, projects, new Date(2026, 0, 1));
    const groups = qualifications(
      skills,
      projects,
      experience,
      flight,
      designations(projects)
    );
    expect(groups.map((g) => g.id)).toEqual(skills.map((g) => g.id));
    for (const group of groups) {
      for (const item of group.items) {
        for (const use of item.uses) {
          if (!use.href.startsWith("/projects/")) continue;
          const slug = use.href.slice("/projects/".length);
          const project = projects.find((p) => p.slug === slug);
          expect(
            project?.stack.some((t) => systemKey(t) === systemKey(item.name))
          ).toBe(true);
        }
      }
    }
    const ts = groups
      .flatMap((g) => g.items)
      .find((i) => i.name === "TypeScript");
    expect(ts?.uses.length).toBeGreaterThan(0);
  });

  it("never reads a two-letter name out of the briefings", () => {
    const flight = flightPlan(experience, projects, new Date(2026, 0, 1));
    const go = qualifications(
      [{ id: "x", title: "X", items: ["Go"] }],
      [],
      experience,
      flight,
      new Map()
    );
    expect(go[0]?.items[0]?.uses).toEqual([]);
  });
});
