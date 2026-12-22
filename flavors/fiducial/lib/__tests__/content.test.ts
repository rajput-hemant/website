import { frameOf, pageOf, pages } from "@/flavors/fiducial/content";
import { expect, test } from "vitest";

test("a path is on its own page or the page it sits under", () => {
  expect(pageOf("/")?.label).toBe("Home");
  expect(pageOf("/projects/lipi")?.label).toBe("Projects");
  expect(pageOf("/lab/signature-field")?.label).toBe("Lab");
  expect(pageOf("/nowhere")).toBeUndefined();
});

test("frames count from one and the lever runs round to Home", () => {
  expect(frameOf("/").frame).toBe(1);
  expect(frameOf("/").next.href).toBe("/projects");
  expect(frameOf("/projects/lipi").frame).toBe(2);
  const last = pages.at(-1);
  expect(last).toBeDefined();
  expect(frameOf(last?.href ?? "").next.href).toBe("/");
  expect(frameOf("/nowhere")).toMatchObject({ frame: 0, next: { href: "/" } });
});
