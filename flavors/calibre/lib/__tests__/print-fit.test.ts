import { MIN_FIT, printFit, SHEET_PX } from "@/flavors/calibre/lib/print-fit";
import { describe, expect, it } from "vitest";

describe("certificate print fit", () => {
  it("leaves a sheet that fits at full size", () => {
    expect(printFit(SHEET_PX - 40, SHEET_PX)).toBe(1);
  });

  it("scales a long sheet down to just under the page", () => {
    const fit = printFit(SHEET_PX * 1.2, SHEET_PX);
    expect(fit).toBeLessThan(1 / 1.2);
    expect(fit).toBeGreaterThan(0.8);
  });

  it("refines from the scale it was measured at", () => {
    expect(printFit(SHEET_PX * 1.05, SHEET_PX, 0.9)).toBeLessThan(0.9);
  });

  it("never goes below the floor", () => {
    expect(printFit(SHEET_PX * 5, SHEET_PX)).toBe(MIN_FIT);
  });
});
