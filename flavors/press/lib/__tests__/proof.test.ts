import {
  controlStrip,
  dominantInk,
  inkFor,
  isMapped,
  pressLog,
  printStatus,
  separate,
  signatureOf,
  signatures,
} from "@/flavors/press/lib/proof";
import { describe, expect, it } from "vitest";

import { projects as fallbackProjects, skills } from "@/content/fallback";
import type { Experience, Project } from "@/lib/data/types";

const role = (
  company: string,
  startDate: string,
  endDate?: string
): Experience => ({
  id: company,
  company,
  title: "Engineer",
  location: "Remote",
  remote: true,
  employmentType: "full-time",
  startDate,
  endDate,
  body: [],
  highlights: [],
});

const project = (
  slug: string,
  featured: boolean,
  stack: string[]
): Project => ({
  id: slug,
  slug,
  name: slug.toUpperCase(),
  tagline: "",
  description: [],
  stack,
  featured,
  status: "maintained",
  year: 2024,
});

/** The real history, newest first. */
const roles = [
  role("Zunta", "2026-01-01"),
  role("Blai", "2025-09-01", "2026-05-01"),
  role("Proghit", "2024-09-01", "2026-01-01"),
  role("Lightwork", "2024-09-01", "2025-07-01"),
  role("FastLane", "2024-06-01", "2025-09-01"),
  role("MixR", "2024-07-01", "2025-02-01"),
];

describe("plates", () => {
  it("prints interface on P1, systems on P2 and the languages on both", () => {
    expect(inkFor("React Native")).toBe("p1");
    expect(inkFor("Tailwind CSS")).toBe("p1");
    expect(inkFor("Node.js")).toBe("p2");
    expect(inkFor("Hono")).toBe("p2");
    expect(inkFor("TypeScript")).toBe("both");
    expect(inkFor("JavaScript")).toBe("both");
    expect(inkFor("Next.js")).toBe("both");
  });

  it("keeps a family on one plate (the audit's mismatches)", () => {
    for (const [a, b] of [
      ["Svelte", "SvelteKit"],
      ["Zustand", "Jotai"],
      ["React Query", "SWR"],
      ["Qwik", "QwikCity"],
      ["HTML", "CSS"],
    ]) {
      expect(inkFor(b ?? "")).toBe(inkFor(a ?? ""));
    }
    expect(inkFor("Qwik")).toBe("p1");
    expect(inkFor("PWA")).toBe("p1");
    expect(inkFor("Markdown")).toBe("p1");
  });

  it("maps every skill and stack item in the content explicitly", () => {
    const named = [
      ...skills.flatMap((group) => group.items),
      ...fallbackProjects.flatMap((p) => p.stack),
    ];
    expect(named.filter((tech) => !isMapped(tech))).toEqual([]);
  });

  it("guesses an unlisted technology from its name, systems by default", () => {
    expect(isMapped("Angular")).toBe(false);
    expect(inkFor("Angular")).toBe("p1");
    expect(inkFor("Kafka")).toBe("p2");
    // "ui" alone in a word does not make a systems tool interface.
    expect(inkFor("Guix")).toBe("p2");
  });

  it("separates a stack without reordering it", () => {
    expect(separate(["Next.js", "TypeScript", "Tailwind", "Bun"])).toEqual({
      p1: ["Tailwind"],
      p2: ["Bun"],
      both: ["Next.js", "TypeScript"],
    });
  });

  it("names the plate most of a list prints on", () => {
    expect(dominantInk(["React", "CSS", "Rust"])).toBe("p1");
    expect(dominantInk(["Rust", "Go"])).toBe("p2");
    expect(dominantInk(["React", "Rust"])).toBe("both");
    expect(dominantInk([])).toBe("both");
  });
});

describe("signatures", () => {
  const set = [
    project("a", true, []),
    project("b", false, []),
    project("c", false, []),
  ];

  it("numbers projects in the data's order, from 1", () => {
    expect(signatures(set).map((s) => [s.project.slug, s.sig])).toEqual([
      ["a", 1],
      ["b", 2],
      ["c", 3],
    ]);
    expect(signatureOf(set, "c")).toBe(3);
    expect(signatureOf(set, "zz")).toBe(0);
  });
});

describe("printStatus", () => {
  it("stamps every project status", () => {
    expect(printStatus.maintained.label).toBe("In print");
    expect(printStatus.wip.stamp).toBe("dashed");
    expect(printStatus.archived.label).toBe("Out of print");
  });
});

describe("pressLog", () => {
  const log = pressLog(roles, new Date(2026, 8, 26));

  it("keeps the order and numbers runs from the oldest", () => {
    expect(log.runs.map((r) => r.role.company)).toEqual(
      roles.map((r) => r.company)
    );
    expect(log.runs.find((r) => r.role.company === "FastLane")?.run).toBe(1);
    expect(log.runs[0]?.run).toBe(6);
  });

  it("lays every run inside the axis and marks only the open one current", () => {
    for (const run of log.runs) {
      expect(run.start).toBeGreaterThanOrEqual(0);
      expect(run.start + run.length).toBeLessThanOrEqual(1 + 1e-9);
    }
    expect(
      log.runs.filter((r) => r.current).map((r) => r.role.company)
    ).toEqual(["Zunta"]);
    const [newest] = log.runs;
    expect((newest?.start ?? 0) + (newest?.length ?? 0)).toBeCloseTo(1);
  });

  it("ticks each new year and finds the peak", () => {
    expect(log.years.map((y) => y.year)).toEqual([2025, 2026]);
    expect(log.peak).toBe(4);
  });

  it("is empty without roles", () => {
    expect(pressLog([], new Date())).toEqual({ runs: [], years: [], peak: 0 });
  });
});

describe("controlStrip", () => {
  it("has one patch per project, solid when featured", () => {
    const projects = [
      project("a", true, ["React"]),
      project("b", false, ["Rust", "Go"]),
      project("c", false, []),
    ];
    expect(controlStrip(projects)).toEqual([
      { slug: "a", name: "A", solid: true, ink: "p1" },
      { slug: "b", name: "B", solid: false, ink: "p2" },
      { slug: "c", name: "C", solid: false, ink: "both" },
    ]);
  });
});
