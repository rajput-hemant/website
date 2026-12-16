import { cn, cssVars, fitChars } from "@/flavors/broadside/lib/utils";
import { expect, test } from "vitest";

test("keeps custom sizes next to colour classes", () => {
  expect(cn("text-display", "text-ink")).toBe("text-display text-ink");
  expect(cn("text-meta text-soft")).toBe("text-meta text-soft");
  expect(cn("text-sm", "text-display")).toBe("text-display");
  expect(cn("text-h2 text-ink", "text-title")).toBe("text-ink text-title");
});

test("passes custom properties through untouched", () => {
  expect(cssVars({ "--dd": "80ms" })).toEqual({ "--dd": "80ms" });
});

test("fits display type to the longest word, with a floor", () => {
  expect(fitChars("Experience")).toBe(10);
  expect(fitChars("Latest questions")).toBe(9);
  expect(fitChars("Now")).toBe(4);
  expect(fitChars("Now", 6)).toBe(6);
  expect(fitChars("")).toBe(4);
  expect(fitChars("Rajputana", 5, 0.72)).toBe(6);
  expect(fitChars("Li", 5, 0.72)).toBe(5);
});
