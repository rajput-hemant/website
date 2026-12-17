import { describe, expect, it } from "vitest";

import type { SearchEntry } from "@/lib/command/types";

import { buildActions, sheetEntry } from "../items";

describe("buildActions", () => {
  const base: Parameters<typeof buildActions>[0] = {
    theme: "dark",
    motion: true,
    sound: false,
    scene: "auto",
  };

  it("adds copy email only when the index carries an address", () => {
    expect(buildActions(base).map((a) => a.action)).toEqual([
      "resume",
      "toggle-theme",
      "toggle-motion",
      "toggle-sound",
      "scene-auto",
      "scene-low",
      "scene-off",
    ]);
    expect(
      buildActions({ ...base, email: "a@b.c" }).map((a) => a.action)
    ).toEqual([
      "copy-email",
      "resume",
      "toggle-theme",
      "toggle-motion",
      "toggle-sound",
      "scene-auto",
      "scene-low",
      "scene-off",
    ]);
  });

  it("marks the scene action matching the current preference as active", () => {
    const actions = buildActions({ ...base, scene: "low" });
    const byAction = new Map(actions.map((a) => [a.action, a.active]));
    expect(byAction.get("scene-auto")).toBeFalsy();
    expect(byAction.get("scene-low")).toBe(true);
    expect(byAction.get("scene-off")).toBeFalsy();
  });

  it("phrases the theme toggle after the resolved theme", () => {
    const [, dark] = buildActions({ ...base, theme: "dark" });
    const [, light] = buildActions({ ...base, theme: "light" });
    expect(dark?.title).toBe("Switch to light theme");
    expect(light?.title).toBe("Switch to dark theme");
  });
});

describe("sheetEntry", () => {
  it("names the changelog page The log and links it on Now", () => {
    const page: SearchEntry = {
      id: "page:/changelog",
      title: "Changelog",
      group: "Pages",
      href: "/changelog",
      keywords: [],
    };
    expect(sheetEntry(page)).toMatchObject({
      title: "The log",
      href: "/now#log",
    });
    const other = { ...page, id: "page:/now", href: "/now", title: "Now" };
    expect(sheetEntry(other)).toBe(other);
  });
});
