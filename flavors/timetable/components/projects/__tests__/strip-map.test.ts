import { indicatorText } from "@/flavors/timetable/components/projects/strip-map";
import { describe, expect, it } from "vitest";

describe("indicatorText", () => {
  it("keeps a name that fits", () => {
    expect(indicatorText("Boarding")).toBe("BOARDING");
  });

  it("cuts a long name at a whole word", () => {
    expect(indicatorText("Sharing state across the whole app", 18)).toBe(
      "SHARING STATE"
    );
  });

  it("cuts one long word at the last module", () => {
    expect(
      indicatorText("Supercalifragilisticexpialidocious", 10)
    ).toHaveLength(10);
  });
});
