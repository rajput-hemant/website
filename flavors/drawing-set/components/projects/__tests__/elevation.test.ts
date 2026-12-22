import {
  archetypeOf,
  elevationOf,
  hashSlug,
  VIEW_H,
  VIEW_W,
} from "@/flavors/drawing-set/components/projects/elevation-model";
import {
  drawingNumber,
  dwgLabel,
} from "@/flavors/drawing-set/components/projects/sheet";
import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback/projects";
import { orderProjectsForCatalog } from "@/lib/data/project-order";

const base = { slug: "x", name: "X", tagline: "" };

describe("archetypeOf", () => {
  it.each([
    [["Flutter", "Dart"], "phone"],
    [["CLI", "LLMs"], "terminal"],
    [["TypeScript", "Hono", "Bun"], "api"],
    [["Three.js", "React"], "viewport"],
    [["Next.js", "TypeScript"], "browser"],
  ])("%j draws a %s", (stack, archetype) => {
    expect(archetypeOf({ ...base, stack })).toBe(archetype);
  });

  it.each([
    [["VitePress", "Rust"], "", "docs"],
    [
      ["Next.js", "Supabase"],
      "A workspace with real-time collaboration",
      "workspace",
    ],
    [["Next.js", "Supabase"], "A workspace app", "browser"],
    [["Next.js", "Jotai"], "A music player for the web", "player"],
    [["Qwik", "TypeScript"], "My landing page", "landing"],
  ])("%j with %j draws a %s", (stack, tagline, archetype) => {
    expect(archetypeOf({ ...base, stack, tagline })).toBe(archetype);
  });

  it("gives the fallback set seven different drawings", () => {
    const kinds = new Set(projects.map((p) => archetypeOf(p)));
    expect(kinds.size).toBeGreaterThanOrEqual(7);
  });

  it("anchors one redline point per band, on the drawing", () => {
    for (const project of projects) {
      const { anchors } = elevationOf(project);
      expect(anchors[0]?.mark).toBe("S-01");
      for (const a of anchors) {
        expect(a.x).toBeGreaterThan(0);
        expect(a.x).toBeLessThan(VIEW_W);
        expect(a.y).toBeLessThan(VIEW_H);
      }
    }
  });

  it("reads an API from the name when the stack does not say", () => {
    expect(archetypeOf({ ...base, name: "Foo API", stack: ["Rust"] })).toBe(
      "api"
    );
  });
});

describe("elevationOf", () => {
  it("is deterministic per slug", () => {
    for (const project of projects) {
      expect(elevationOf(project)).toEqual(elevationOf(project));
    }
    expect(hashSlug("lipi")).toBe(hashSlug("lipi"));
    expect(hashSlug("lipi")).not.toBe(hashSlug("lipi-2"));
  });

  it("marks one band per stack item (2 to 6), S-01 first", () => {
    for (const project of projects) {
      const marks = elevationOf(project).shapes.flatMap((shape) =>
        shape.kind === "text" && /^S-\d\d$/.test(shape.text) ? [shape.text] : []
      );
      const n = Math.max(2, Math.min(6, project.stack.length));
      expect(marks).toHaveLength(n);
      expect(marks[0]).toBe("S-01");
    }
  });

  it("stays inside the view box and never draws NaN", () => {
    for (const project of projects) {
      for (const shape of elevationOf(project).shapes) {
        const json = JSON.stringify(shape);
        expect(json).not.toMatch(/NaN|Infinity|null/);
        if (shape.kind === "rect") {
          expect(shape.x).toBeGreaterThanOrEqual(0);
          expect(shape.x + shape.w).toBeLessThanOrEqual(VIEW_W);
          expect(shape.y + shape.h).toBeLessThanOrEqual(VIEW_H);
        }
      }
    }
  });
});

describe("drawingNumber", () => {
  it("numbers drawings in register order, whatever order a page loads them in", () => {
    const register = projects;
    const reordered = orderProjectsForCatalog(projects);
    for (const project of projects) {
      const onRegister = drawingNumber(register, project.slug);
      expect(onRegister).toBe(register.indexOf(project) + 1);
      // The project page must use the register's list, not a reordered one.
      expect(dwgLabel(onRegister)).toMatch(/^DWG \d{3}$/);
    }
    expect(reordered.map((p) => p.slug)).not.toEqual(
      register.map((p) => p.slug)
    );
    expect(drawingNumber(register, "missing")).toBe(0);
  });
});
