import { describe, expect, it } from "vitest";

import { experience } from "@/content/fallback";

import { decodeBoard, encodeBoard, mobileModel, tags } from "../mobile/model";
import { rolePaint, roleSources } from "../mobile/roles";

describe("roleSources", () => {
  it("hangs every role, oldest first, its area its length", () => {
    const sources = roleSources(
      [
        {
          id: "b",
          company: "B",
          startDate: "2024-06-01",
          employmentType: "part-time",
        },
        {
          id: "a",
          company: "A",
          startDate: "2020-01-01",
          endDate: "2021-12-01",
          employmentType: "full-time",
        },
      ],
      "2024-11"
    );
    expect(sources.map((s) => s.slug)).toEqual(["a", "b"]);
    expect(sources[0]?.span).toBeCloseTo(2);
    expect(sources[1]?.span).toBeCloseTo(6 / 12);
    expect(sources.map((s) => s.status)).toEqual(["maintained", "active"]);
  });

  it("paints a role by whether it runs and how it was held", () => {
    const base = { id: "x", company: "X", startDate: "2022-01-01" };
    expect(rolePaint({ ...base, employmentType: "contract" })).toBe("active");
    expect(
      rolePaint({ ...base, endDate: "2023-01-01", employmentType: "contract" })
    ).toBe("wip");
    expect(
      rolePaint({ ...base, endDate: "2023-01-01", employmentType: "full-time" })
    ).toBe("maintained");
  });

  it("survives dates that do not read, and keeps its spans through a board", () => {
    const sources = roleSources(
      [{ id: "q", company: "Q", startDate: "soon", employmentType: "" }],
      "nope"
    );
    expect(sources[0]?.span).toBeCloseTo(1 / 12);
    const back = decodeBoard(encodeBoard(sources)).sources;
    expect(back[0]?.span).toBeCloseTo(1 / 12);
  });

  it("hangs the fallback career as a balanced, labelled mobile", () => {
    const sources = roleSources(experience, "2026-12");
    const model = mobileModel(sources, 1.15);
    expect(model.elements).toHaveLength(experience.length);
    // A longer role is a bigger sheet.
    const byLength = [...model.elements].sort((a, b) => a.span - b.span);
    expect(byLength.at(-1)?.area).toBeGreaterThan(byLength[0]?.area ?? 0);
    expect(tags(model, 0.024)).toHaveLength(experience.length);
  });
});
