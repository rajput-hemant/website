// @vitest-environment jsdom
import {
  strikeGroup,
  struckGroup,
} from "@/flavors/ringdown/lib/harmonograph/cabinet";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

describe("the cabinet's shared state", () => {
  it("remembers the fork last struck for the session", () => {
    expect(struckGroup()).toBeNull();
    strikeGroup("frontend");
    strikeGroup("backend");
    expect(struckGroup()).toBe("backend");
  });

  it("reads malformed or refused storage as empty", () => {
    window.sessionStorage.setItem("hr.rd.cabinet", "{nope");
    expect(struckGroup()).toBeNull();
    window.sessionStorage.setItem(
      "hr.rd.cabinet",
      JSON.stringify({ group: 4 })
    );
    expect(struckGroup()).toBeNull();
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(() => strikeGroup("x")).not.toThrow();
    expect(struckGroup()).toBeNull();
  });
});
