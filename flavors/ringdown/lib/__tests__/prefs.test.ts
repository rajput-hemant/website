// @vitest-environment jsdom
import {
  applyPrefs,
  defaultPrefs,
  migratePrefs,
  PREFS_KEY,
  prefsScript,
} from "@/flavors/ringdown/lib/prefs";
import { afterEach, describe, expect, it, vi } from "vitest";

import { standardDefaults, standardPrefsScript } from "@/lib/prefs/standard";

function mockMedia(matching: string[]) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: matching.includes(query),
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("ringdown prefs", () => {
  it("starts with every switch on but sound, and the theme following the OS", () => {
    expect(defaultPrefs).toMatchObject({
      theme: "system",
      sound: false,
      motion: true,
      scene: "auto",
    });
  });

  it("stores under its own key, apart from every other edition", () => {
    expect(PREFS_KEY).toBe("hr.rd.prefs");
    expect(PREFS_KEY).not.toBe("hr.pp.prefs");
  });

  it("drops malformed values", () => {
    expect(
      migratePrefs({ ...defaultPrefs, theme: "sepia", sound: "yes", x: 1 })
    ).toEqual(defaultPrefs);
    expect(migratePrefs(null)).toEqual(defaultPrefs);
  });

  it("follows the OS until a theme is chosen, then the choice wins", () => {
    mockMedia(["(prefers-color-scheme: dark)"]);
    const root = document.createElement("html");
    applyPrefs(defaultPrefs, root);
    expect(root.dataset.theme).toBe("dark");
    applyPrefs({ ...defaultPrefs, theme: "light" }, root);
    expect(root.dataset.theme).toBe("light");
    expect(root.style.colorScheme).toBe("light");
  });

  it("turns motion off when the OS asks for reduced motion", () => {
    mockMedia(["(prefers-reduced-motion: reduce)"]);
    const root = document.createElement("html");
    applyPrefs(defaultPrefs, root);
    expect(root.dataset.motion).toBe("off");
    expect(root.dataset.sound).toBe("off");
    applyPrefs({ ...defaultPrefs, sound: true }, root);
    expect(root.dataset.sound).toBe("on");
  });

  it("ships the shared pre-paint script with sound off, reading this edition's key", () => {
    // The shared script, but for the defaults it starts from.
    expect(prefsScript).toBe(
      standardPrefsScript(PREFS_KEY).replace(
        JSON.stringify(standardDefaults),
        JSON.stringify(defaultPrefs)
      )
    );
    expect(prefsScript).toContain(JSON.stringify(PREFS_KEY));
    expect(prefsScript).toContain('"sound":false');
  });

  it("an empty store gives sound off, a stored choice wins", () => {
    mockMedia([]);
    const root = document.createElement("html");
    applyPrefs(migratePrefs(null), root);
    expect(root.dataset.sound).toBe("off");
    applyPrefs(migratePrefs({ ...defaultPrefs, sound: true }), root);
    expect(root.dataset.sound).toBe("on");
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
});
