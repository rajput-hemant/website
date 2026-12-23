import { describe, expect, it } from "vitest";

import { PARTS } from "../scene/model";
import { posterTarget } from "../scene/poster-target";

describe("posterTarget", () => {
  it("marks every control the live unit has, and the display", () => {
    const marked = PARTS.flatMap((part) => {
      const target = posterTarget(part.id);
      return target ? [target] : [];
    });
    const controls = PARTS.flatMap((part) =>
      part.control ? [part.control] : []
    );
    expect(marked).toEqual(expect.arrayContaining(controls));
    expect(marked).toContain("display");
  });

  it("leaves the parts that do nothing unmarked", () => {
    expect(posterTarget("shell")).toBeNull();
    expect(posterTarget("collar")).toBeNull();
  });
});
