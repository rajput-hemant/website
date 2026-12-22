import { describe, expect, it } from "vitest";

import type { SearchEntry } from "@/lib/command/types";

import { buildActions, platformPages } from "../items";

const base: Parameters<typeof buildActions>[0] = {
  theme: "light",
  motion: true,
  sound: false,
  scene: "auto",
};

describe("buildActions", () => {
  it("offers copy email only when there is an address", () => {
    expect(buildActions(base).some((a) => a.action === "copy-email")).toBe(
      false
    );
    expect(buildActions({ ...base, email: "a@b.c" })[0]?.action).toBe(
      "copy-email"
    );
  });

  it("labels toggles by what they do next", () => {
    const titles = buildActions({ ...base, theme: "dark", motion: false }).map(
      (a) => a.title
    );
    expect(titles).toContain("Switch to day");
    expect(titles).toContain("Turn motion on");
  });

  it("marks the current scene level", () => {
    const active = buildActions({ ...base, scene: "low" }).filter(
      (a) => a.active
    );
    expect(active.map((a) => a.action)).toEqual(["scene-low"]);
  });
});

describe("platformPages", () => {
  const page = (href: string, title: string): SearchEntry => ({
    id: `page:${href}`,
    title,
    group: "Pages",
    href,
    keywords: [],
  });
  const pages = [
    page("/", "Home"),
    page("/work", "Work"),
    page("/projects", "Projects"),
    page("/now", "Now"),
    page("/changelog", "Changelog"),
    page("/about", "About"),
    page("/resume", "Resume"),
    page("/ask", "Ask"),
    page("/lab", "Lab"),
    page("/owner", "Owner"),
  ];

  it("lists the platforms in number order, named as on the sign band", () => {
    expect(platformPages(pages).map((p) => p.title)).toEqual([
      "Home",
      "Projects",
      "Experience",
      "Lab",
      "About",
      "Now",
      "Ask",
      "Resume",
      "Owner",
    ]);
  });

  it("folds the changelog into Now and still finds Work by its old name", () => {
    const out = platformPages(pages);
    expect(out.some((p) => p.href === "/changelog")).toBe(false);
    expect(out.find((p) => p.href === "/now")?.keywords).toContain("changelog");
    expect(out.find((p) => p.href === "/work")?.keywords).toContain("Work");
  });
});
