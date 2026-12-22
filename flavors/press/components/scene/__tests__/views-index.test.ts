import { VIEW } from "@/flavors/press/lib/scene/views";
import { describe, expect, it } from "vitest";

import { pressViews } from "../views";

describe("the press's views", () => {
  it("draws exactly the views a page can carry: none without a placeholder id, no id without a view", () => {
    expect(Object.keys(pressViews).sort()).toEqual(Object.values(VIEW).sort());
  });

  it("no longer ships the pins or the pads, which no page carries", () => {
    expect(Object.keys(pressViews).some((id) => /pins|pad/.test(id))).toBe(
      false
    );
  });
});
