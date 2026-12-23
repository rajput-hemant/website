import { glasses, platesOf } from "@/flavors/lens/lib/optics";
import { parseForm, parseGlass } from "@/flavors/lens/lib/scene/plate";
import { borrowed, pageView, projectView } from "@/flavors/lens/lib/views";
import { describe, expect, it } from "vitest";

import type { Project } from "@/lib/data/types";

const project: Project = {
  id: "p1",
  slug: "atlas",
  name: "Atlas",
  tagline: "",
  description: [],
  stack: [],
  featured: true,
  status: "active",
  year: 2023,
};

describe("lens plate views", () => {
  it("sets a project's plate with its number, glass and form", () => {
    const [plate] = platesOf([project]);
    if (!plate) throw new Error("no plate");
    const view = projectView(plate, 12);
    expect(view).toMatchObject({
      id: "plate:atlas",
      kicker: "Plate 01 / 12",
      readout: "n 1.785 · V 25.8",
      title: "Atlas",
    });
    expect(view.left.startsWith("N-SF11 · ")).toBe(true);
    expect(view.right).toBe("2023 · Active");
    expect(parseGlass(view.glass)).toMatchObject({ nd: glasses.active.nd });
    expect(parseForm(view.form)).toEqual(parseForm(view.form));
  });

  it("engraves where the work lives, as the project gives it", () => {
    const [plate] = platesOf([
      {
        ...project,
        live: "https://atlas.example.com/",
        github: "https://github.com/someone/atlas",
      },
    ]);
    if (!plate) throw new Error("no plate");
    expect(projectView(plate, 1).addresses).toEqual([
      "atlas.example.com",
      "github.com/someone/atlas",
    ]);
    const [bare] = platesOf([project]);
    if (!bare) throw new Error("no plate");
    expect(projectView(bare, 1).addresses).toEqual([]);
  });

  it("leaves an undated project's year off its plate", () => {
    const [plate] = platesOf([{ ...project, year: null }]);
    if (!plate) throw new Error("no plate");
    expect(projectView(plate, 1).right).toBe("Active");
  });

  it("keeps page plates apart from project plates", () => {
    const view = pageView({
      id: "lab",
      kicker: "Plate 03",
      title: "Lab",
      left: "",
      right: "",
      ...borrowed("lab"),
    });
    expect(view.id).toBe("page:lab");
    expect(parseGlass(view.glass).nd).toBe(glasses.wip.nd);
  });
});
