import {
  fileAs,
  oktaPath,
  oktasOf,
  platesFor,
} from "@/flavors/nephele/lib/station";
import { expect, test } from "vitest";

test("files names without case or punctuation", () => {
  expect(fileAs("Next.js")).toBe("nextjs");
  expect(fileAs("Three.js")).toBe(fileAs("threejs"));
});

test("reads a count as oktas, a full sky at most", () => {
  expect(oktasOf(-2)).toBe(0);
  expect(oktasOf(3)).toBe(3);
  expect(oktasOf(20)).toBe(8);
});

test("finds the plates an entry was observed on", () => {
  const projects = [
    { slug: "a", stack: ["Next.js", "Rust"] },
    { slug: "b", stack: ["Go"] },
    { slug: "c", stack: ["nextjs"] },
  ];
  expect(platesFor("Next.js", projects).map((p) => p.slug)).toEqual(["a", "c"]);
  expect(platesFor("Svelte", projects)).toEqual([]);
  expect(platesFor("...", projects)).toEqual([]);
});

test("draws the okta symbol's cover", () => {
  expect(oktaPath(0)).toBe("");
  expect(oktaPath(8)).toContain("a10 10");
  expect(oktaPath(2)).toBe("M0 0V-10A10 10 0 0 1 10.00 -0.00Z");
  expect(oktaPath(6)).toContain(" 0 1 1 ");
});
