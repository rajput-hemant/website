import {
  coverPlate,
  encodePlates,
  litPlate,
  parsePlates,
  plateOf,
  platesOf,
  titleLines,
} from "@/flavors/broadside/lib/plates";
import { describe, expect, it } from "vitest";

import type { Project } from "@/lib/data/types";

const project = (slug: string, patch: Partial<Project> = {}): Project => ({
  id: slug,
  slug,
  name: `Project ${slug}`,
  tagline: "A tagline",
  description: [],
  stack: ["TypeScript", "React", "Next.js", "Postgres", "Redis"],
  featured: true,
  status: "active",
  year: 2024,
  ...patch,
});

describe("plates", () => {
  it("numbers plates from 01 and keeps four stack names", () => {
    const plate = plateOf(project("a"), 0);
    expect(plate).toMatchObject({
      slug: "a",
      n: "01",
      kicker: "In service",
      year: "2024",
    });
    expect(plate.stack).toHaveLength(4);
    expect(plateOf(project("b", { year: null }), 8)).toMatchObject({
      n: "09",
      year: "",
    });
  });

  it("puts the cover first", () => {
    const all = platesOf(coverPlate("Ada Lovelace", "London"), [
      project("a"),
      project("b"),
    ]);
    expect(all.map((plate) => plate.slug)).toEqual(["cover", "a", "b"]);
    expect(all[0]?.n).toBe("00");
  });

  it("survives a round trip through the slot's data attribute", () => {
    const all = platesOf(coverPlate("Ada", "London"), [project("a")]);
    expect(parsePlates(encodePlates(all))).toEqual(all);
  });

  it("reads nothing from malformed data", () => {
    expect(parsePlates(null)).toEqual([]);
    expect(parsePlates("")).toEqual([]);
    expect(parsePlates("{not json")).toEqual([]);
    expect(parsePlates('[{"slug":1}]')).toEqual([]);
  });

  it("lights a hovered row's plate, else the page's own, else the cover", () => {
    const all = platesOf(coverPlate("Ada", "London"), [
      project("a"),
      project("b"),
    ]);
    expect(litPlate(all, "b", null)?.slug).toBe("b");
    expect(litPlate(all, "b", "plate:a")?.slug).toBe("a");
    expect(litPlate(all, "cover", "plate:missing")?.slug).toBe("cover");
    expect(litPlate(all, "nope", null)?.slug).toBe("cover");
    expect(litPlate([], null, null)).toBeNull();
  });

  it("breaks a title into at most three lines at spaces", () => {
    expect(titleLines("Short", 12)).toEqual(["Short"]);
    expect(titleLines("Real time collaborative editor", 12)).toEqual([
      "Real time",
      "collaborative",
      "editor",
    ]);
    expect(titleLines("a b c d e f g h i j k l m n o p q r", 3).length).toBe(3);
  });
});
