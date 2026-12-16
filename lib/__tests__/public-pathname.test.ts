import { expect, test } from "vitest";

import { isActivePath, publicPath } from "@/lib/public-pathname";

test("strips the edition prefix and nothing else", () => {
  expect(publicPath("/f/minimal")).toBe("/");
  expect(publicPath("/f/drawing-set/projects/lipi")).toBe("/projects/lipi");
  expect(publicPath("/work")).toBe("/work");
  expect(publicPath("/flavors")).toBe("/flavors");
});

test("a nav item is current on its page and the pages under it only", () => {
  expect(isActivePath("/work", "/work")).toBe(true);
  expect(isActivePath("/work/x", "/work")).toBe(true);
  expect(isActivePath("/workshop", "/work")).toBe(false);
  expect(isActivePath("/", "/work")).toBe(false);
});
