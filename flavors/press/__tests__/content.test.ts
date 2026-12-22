import { offSetLabel, sheetFor } from "@/flavors/press/content";
import { describe, expect, it } from "vitest";

describe("the set", () => {
  it("files a project page under the projects sheet", () => {
    expect(sheetFor("/projects/lipi")?.n).toBe(2);
    expect(sheetFor("/")?.n).toBe(1);
  });

  it("names the owner page as off the set, and only a 404 as spoiled", () => {
    expect(sheetFor("/owner")).toBeUndefined();
    expect(offSetLabel("/owner")).toBe("Author only");
    expect(offSetLabel("/nope")).toBe("Spoiled sheet");
  });
});
