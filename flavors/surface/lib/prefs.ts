/**
 * Visitor preferences, persisted as JSON in localStorage under `PREFS_KEY`
 * and mirrored onto <html> by `applyPrefs`. The pre-paint script runs the same
 * function, so the first paint is already correct.
 *
 *   data-theme="light|dark"   grey or black edition, from `theme`
 *   data-motion="on|off"      also off when the OS asks for reduced motion
 *   data-scene="auto|low|off" the 3D knob's quality ceiling
 *   data-sound="on|off"       sound
 *   data-haptics="on|off"     touch feedback (only coarse pointers feel it)
 *   data-keys="on|off"        the 0 to 4 channel shortcuts (WCAG 2.1.4: they can be turned off)
 */
// Own key: every edition stores its own shape.
export const PREFS_KEY = "hr.cs.prefs";

/** Bumped when stored preferences should reset to new defaults. */
export const PREFS_VERSION = 1;

export type Theme = "system" | "light" | "dark";
export type SceneLevel = "auto" | "low" | "off";

export const themes: readonly Theme[] = ["system", "light", "dark"];
export const sceneLevels: readonly SceneLevel[] = ["auto", "low", "off"];

export type Prefs = {
  version: number;
  theme: Theme;
  motion: boolean;
  scene: SceneLevel;
  sound: boolean;
  /** Touch feedback; on by default since only touch devices feel it. */
  haptics: boolean;
  /** Single number keys switch channel; off for speech input or by choice. */
  keys: boolean;
};

export const defaultPrefs: Prefs = {
  version: PREFS_VERSION,
  theme: "system",
  motion: true,
  scene: "auto",
  sound: true,
  haptics: true,
  keys: true,
};

/**
 * Turns whatever is in storage into full preferences. Unknown keys and stray
 * values are dropped; an older version keeps only the theme.
 *
 * The pre-paint script embeds this function's source via `toString()`, so it
 * must stay self-contained: no imports and no module-scope references.
 */
export function migrateStoredPrefs(stored: unknown, defaults: Prefs): Prefs {
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
    return defaults;
  }
  const source: Record<string, unknown> = Object.fromEntries(
    Object.entries(stored)
  );
  const pick = (key: string, ok: (value: unknown) => boolean) =>
    Object.prototype.hasOwnProperty.call(source, key) && ok(source[key])
      ? { [key]: source[key] }
      : {};
  const oneOf = (values: string[]) => (value: unknown) =>
    typeof value === "string" && values.includes(value);
  const isBool = (value: unknown) => typeof value === "boolean";
  const theme = pick("theme", oneOf(["system", "light", "dark"]));
  if (source.version !== defaults.version) {
    return Object.assign({}, defaults, theme);
  }
  // Grouped so each Object.assign stays within its typed overloads (four or more sources return `any`).
  const known = Object.assign(
    theme,
    pick("scene", oneOf(["auto", "low", "off"])),
    pick("motion", isBool),
    Object.assign(
      pick("sound", isBool),
      pick("haptics", isBool),
      pick("keys", isBool)
    )
  );
  return Object.assign({}, defaults, known, { version: defaults.version });
}

export function migratePrefs(stored: unknown): Prefs {
  return migrateStoredPrefs(stored, defaultPrefs);
}

/** Mirrors preferences onto <html>. Embedded via `toString()`, so self-contained. */
export function applyPrefs(prefs: Prefs, root: HTMLElement): void {
  const matches = (query: string) => window.matchMedia(query).matches;
  const dark =
    prefs.theme === "dark" ||
    (prefs.theme !== "light" && matches("(prefers-color-scheme: dark)"));
  root.dataset.theme = dark ? "dark" : "light";
  root.style.colorScheme = dark ? "dark" : "light";
  root.dataset.motion =
    prefs.motion && !matches("(prefers-reduced-motion: reduce)") ? "on" : "off";
  root.dataset.scene = prefs.scene;
  root.dataset.sound = prefs.sound ? "on" : "off";
  root.dataset.haptics = prefs.haptics ? "on" : "off";
  root.dataset.keys = prefs.keys ? "on" : "off";
}
