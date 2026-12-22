// @vitest-environment jsdom
import {
  applyPrefs,
  defaultPrefs,
  migratePrefs,
  PREFS_KEY,
  PREFS_VERSION,
} from "@/flavors/timetable/lib/prefs";
import { prefsScript } from "@/flavors/timetable/lib/prefs-script";
import { beforeAll, describe, expect, it } from "vitest";

import { fakeMatchMedia } from "@/lib/testing/media-query";
import { runInlineScript } from "@/lib/testing/run-inline-script";

beforeAll(() => {
  window.matchMedia = fakeMatchMedia((query) => query.includes("dark"));
});

describe("migratePrefs", () => {
  it.each([
    ["null", null],
    ["a string", "dark"],
    ["a number", 42],
    ["an array", ["dark"]],
  ])("returns the defaults for %s", (_label, stored) => {
    expect(migratePrefs(stored)).toEqual(defaultPrefs);
  });

  it("keeps only the theme from an older version", () => {
    const old = { version: 0, theme: "light", motion: false, sound: true };
    expect(migratePrefs(old)).toEqual({ ...defaultPrefs, theme: "light" });
  });

  it("keeps every valid choice from the current version", () => {
    const current = {
      ...defaultPrefs,
      theme: "dark",
      motion: false,
      scene: "low",
      sound: true,
    };
    expect(migratePrefs(current)).toEqual(current);
  });

  it("drops malformed values and unknown keys", () => {
    const bad = {
      version: PREFS_VERSION,
      theme: "sepia",
      scene: 3,
      motion: "yes",
      accentHue: 30,
    };
    expect(migratePrefs(bad)).toEqual(defaultPrefs);
  });
});

describe("applyPrefs", () => {
  it("mirrors preferences onto the root element", () => {
    const root = document.createElement("html");
    applyPrefs({ ...defaultPrefs, theme: "dark", scene: "off" }, root);
    expect(root.dataset).toMatchObject({
      theme: "dark",
      scene: "off",
      sound: "on",
      linkPreviews: "on",
    });
    expect(root.style.colorScheme).toBe("dark");
  });
});

describe("prefsScript", () => {
  it("runs standalone and applies stored preferences", () => {
    window.localStorage.setItem(
      PREFS_KEY,
      JSON.stringify({ ...defaultPrefs, theme: "light" })
    );
    runInlineScript(prefsScript);
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});

describe("haptics preference", () => {
  it("defaults on and fills in for stored prefs from before the key", () => {
    expect(defaultPrefs.haptics).toBe(true);
    const { haptics: _added, ...older } = defaultPrefs;
    expect(migratePrefs({ ...older, sound: false })).toEqual({
      ...defaultPrefs,
      sound: false,
    });
    expect(migratePrefs({ ...defaultPrefs, haptics: false }).haptics).toBe(
      false
    );
    expect(migratePrefs({ ...defaultPrefs, haptics: "no" }).haptics).toBe(true);
  });

  it("mirrors onto data-haptics", () => {
    const root = document.documentElement;
    applyPrefs({ ...defaultPrefs, haptics: false }, root);
    expect(root.dataset.haptics).toBe("off");
    applyPrefs(defaultPrefs, root);
    expect(root.dataset.haptics).toBe("on");
  });
});
