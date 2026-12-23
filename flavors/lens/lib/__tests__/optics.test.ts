import {
  abbe,
  addressOf,
  formFor,
  formName,
  glasses,
  glassReadout,
  hash,
  pad2,
  platesOf,
  prescription,
  yearsOn,
} from "@/flavors/lens/lib/optics";
import { describe, expect, it } from "vitest";

import type { Experience, Project } from "@/lib/data/types";

const role = (id: string, startDate: string, endDate?: string): Experience => ({
  id,
  company: id,
  title: "Engineer",
  location: "Earth",
  remote: true,
  employmentType: "full-time",
  startDate,
  endDate,
  body: [],
  highlights: [],
});

const project = (slug: string, status: Project["status"]): Project => ({
  id: slug,
  slug,
  name: slug.toUpperCase(),
  tagline: "",
  description: [],
  stack: [],
  featured: false,
  status,
  year: 2024,
});

describe("lens optics", () => {
  it("uses real catalogue glasses, denser glass dispersing more", () => {
    expect(abbe(glasses.active)).toBeCloseTo(25.76, 1);
    expect(abbe(glasses.wip)).toBeCloseTo(64.12, 1);
    expect(abbe(glasses.active)).toBeLessThan(abbe(glasses.maintained));
    expect(abbe(glasses.maintained)).toBeLessThan(abbe(glasses.wip));
    expect(abbe(glasses.wip)).toBeLessThan(abbe(glasses.archived));
    for (const glass of Object.values(glasses)) {
      expect(glass.nC).toBeLessThan(glass.nd);
      expect(glass.nd).toBeLessThan(glass.nF);
    }
    expect(glassReadout(glasses.active)).toBe("n 1.785 · V 25.8");
  });

  it("cuts the same form from the same slug, within bounds", () => {
    expect(formFor("atlas")).toEqual(formFor("atlas"));
    expect(hash("atlas")).not.toBe(hash("atlax"));
    for (const slug of ["a", "atlas", "night-train", "x".repeat(40)]) {
      const form = formFor(slug);
      expect([0, 3, 4, 5, 6, 7, 8]).toContain(form.sides);
      expect(form.round).toBeGreaterThanOrEqual(0.12);
      expect(form.round).toBeLessThanOrEqual(0.52);
      expect(form.depth).toBeGreaterThanOrEqual(0.42);
      expect(form.depth).toBeLessThanOrEqual(0.78);
      expect(Math.abs(form.twist)).toBeLessThanOrEqual(0.35);
    }
    expect(formName({ ...formFor("a"), sides: 6 })).toBe("Hexagon");
    expect(formName({ ...formFor("a"), sides: 0 })).toBe("Round");
  });

  it("numbers plates in order with the glass of their state", () => {
    const plates = platesOf([project("a", "wip"), project("b", "active")]);
    expect(plates.map((p) => [p.n, p.title, p.glass.name])).toEqual([
      [1, "A", "N-BK7"],
      [2, "B", "N-SF11"],
    ]);
    expect(pad2(3)).toBe("03");
    expect(pad2(-1)).toBe("00");
  });

  it("lays roles on the path oldest first, nesting the concurrent ones", () => {
    const path = prescription(
      [
        role("now", "2022-01", undefined),
        role("first", "2016-01", "2019-01"),
        role("side", "2017-06", "2018-06"),
      ],
      "2024-01"
    );
    expect(path.elements.map((e) => [e.role.id, e.n, e.lane])).toEqual([
      ["first", 1, 0],
      ["side", 2, 1],
      ["now", 3, 0],
    ]);
    expect(path.elements[0]?.months).toBe(36);
    expect(path.elements[2]?.current).toBe(true);
    expect(path.span).toBe(96);
    expect(path.lanes).toBe(2);
    expect([path.from, path.to]).toEqual([2016, 2024]);
    expect(yearsOn(path)).toBe(8);
  });

  it("gives an empty career a one-month path", () => {
    const path = prescription([], "2024-01");
    expect(path.elements).toEqual([]);
    expect(path.span).toBe(1);
    expect(yearsOn(path)).toBe(1);
  });
});

describe("lens addresses", () => {
  it("engraves a link as host and path", () => {
    expect(addressOf("https://www.example.com/a/b/")).toBe("example.com/a/b");
    expect(addressOf("https://lipi.example.dev")).toBe("lipi.example.dev");
    expect(addressOf("mailto:someone@example.com")).toBeUndefined();
    expect(addressOf("not a url")).toBeUndefined();
    expect(addressOf(undefined)).toBeUndefined();
  });
});
