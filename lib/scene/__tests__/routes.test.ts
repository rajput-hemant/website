import { describe, expect, it } from "vitest";

import { isRouteIn } from "../routes";

const poses = { home: 1, projects: 2 } as const;

describe("isRouteIn", () => {
  it("accepts the table's own routes", () => {
    expect(isRouteIn(poses, "home")).toBe(true);
    expect(isRouteIn(poses, "projects")).toBe(true);
  });

  it("rejects unknown and inherited keys", () => {
    expect(isRouteIn(poses, "work")).toBe(false);
    expect(isRouteIn(poses, "constructor")).toBe(false);
    expect(isRouteIn(poses, "toString")).toBe(false);
    expect(isRouteIn(poses, "__proto__")).toBe(false);
  });
});
