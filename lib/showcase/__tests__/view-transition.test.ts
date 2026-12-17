import { describe, expect, it } from "vitest";

import {
  backTypes,
  directionalClasses,
  forwardTypes,
  NAV_BACK,
  NAV_FORWARD,
  transitionName,
} from "../view-transition";

describe("transitionName", () => {
  it("joins part and id into a CSS identifier", () => {
    expect(transitionName("project", "jiosaavn-api")).toBe(
      "project-jiosaavn-api"
    );
    expect(transitionName("Project Title", "A b/c.d")).toBe(
      "project-title-a-b-c-d"
    );
  });

  it("never starts with a digit or yields a reserved word", () => {
    expect(transitionName("", "2048")).toBe("vt-2048");
    expect(transitionName("", "none")).toBe("vt-none");
    expect(transitionName("", "")).toBe("vt-x");
  });
});

describe("directional classes", () => {
  it("maps the two types and plays nothing by default", () => {
    expect(directionalClasses(true, { forward: "f", back: "b" })).toEqual({
      [NAV_FORWARD]: "f",
      [NAV_BACK]: "b",
      default: "none",
    });
    expect(forwardTypes()).toEqual([NAV_FORWARD]);
    expect(backTypes()).toEqual([NAV_BACK]);
  });

  it("plays nothing when motion is not allowed", () => {
    expect(directionalClasses(false, { forward: "f", back: "b" })).toEqual({
      default: "none",
    });
  });
});
