/**
 * Visitor preferences. Persisted as JSON in localStorage under `PREFS_KEY` and
 * mirrored onto <html> by `applyPrefs`, which the pre-paint script also runs,
 * so the first paint is already correct.
 *
 * Attribute mapping on <html>:
 *   data-theme="light|dark"        resolved from `theme` (system -> media query)
 *   data-motion="on|off"            also off when the OS asks for reduced motion
 *   data-scene="auto|low|off"       3D scene quality ceiling
 *   data-sound="on|off"
 *   data-haptics="on|off"         touch feedback (only coarse pointers feel it)
 *   data-link-previews="on|off"
 *
 * There is no accent choice: signal yellow means "you are here", and the line
 * colours belong to the roles they draw.
 */
// Own key: every edition keeps its own shape.
export const PREFS_KEY = "hr.tt.prefs";

/** Bumped when stored preferences should be reset to new defaults. */
export const PREFS_VERSION = 1;

export type Theme = "system" | "light" | "dark";
export type SceneLevel = "auto" | "low" | "off";

export const themes: readonly Theme[] = ["system", "light", "dark"];
export const sceneLevels: readonly SceneLevel[] = ["auto", "low", "off"];

export const isTheme = (value: unknown): value is Theme =>
  themes.some((theme) => theme === value);
export const isSceneLevel = (value: unknown): value is SceneLevel =>
  sceneLevels.some((level) => level === value);

export type Prefs = {
  version: number;
  theme: Theme;
  motion: boolean;
  scene: SceneLevel;
  sound: boolean;
  /** Touch feedback; on by default since only touch devices feel it. */
  haptics: boolean;
  /** Hover cards on content links (fine pointers only). */
  linkPreviews: boolean;
};

export const defaultPrefs: Prefs = {
  version: PREFS_VERSION,
  theme: "system",
  motion: true,
  scene: "auto",
  sound: true,
  haptics: true,
  linkPreviews: true,
};

/**
 * Turns whatever is in storage into full preferences. Unknown keys and stray
 * enum values are dropped. Objects from an older version reset to defaults,
 * except the theme, which is a real choice worth keeping.
 *
 * The pre-paint script embeds this function's source via `toString()`, so it
 * must stay self-contained: no imports and no module-scope references.
 */
export function migrateStoredPrefs(stored: unknown, defaults: Prefs): Prefs {
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
    return defaults;
  }
  const kept: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(stored)) {
    if (Object.prototype.hasOwnProperty.call(defaults, key)) kept[key] = value;
  }
  const enumOptions: [string, string[]][] = [
    ["theme", ["system", "light", "dark"]],
    ["scene", ["auto", "low", "off"]],
  ];
  for (const [key, values] of enumOptions) {
    if (typeof kept[key] !== "string" || !values.includes(kept[key])) {
      delete kept[key];
    }
  }
  const booleans = ["motion", "sound", "haptics", "linkPreviews"];
  for (const key of booleans) {
    if (typeof kept[key] !== "boolean") delete kept[key];
  }
  if (kept.version !== defaults.version) {
    const { theme } = kept;
    return Object.assign({}, defaults, theme === undefined ? {} : { theme });
  }
  return Object.assign({}, defaults, kept, { version: defaults.version });
}

export function migratePrefs(stored: unknown): Prefs {
  return migrateStoredPrefs(stored, defaultPrefs);
}

/**
 * Mirrors preferences onto <html>. Embedded in the pre-paint script via
 * `toString()`, so it must stay self-contained.
 */
export function applyPrefs(prefs: Prefs, root: HTMLElement): void {
  const matches = (query: string) => window.matchMedia(query).matches;
  const onOff = (value: boolean) => (value ? "on" : "off");

  const dark =
    prefs.theme === "dark" ||
    (prefs.theme !== "light" && matches("(prefers-color-scheme: dark)"));
  root.dataset.theme = dark ? "dark" : "light";
  root.style.colorScheme = dark ? "dark" : "light";

  root.dataset.motion = onOff(
    prefs.motion && !matches("(prefers-reduced-motion: reduce)")
  );
  root.dataset.scene = prefs.scene;
  root.dataset.sound = onOff(prefs.sound);
  root.dataset.haptics = onOff(prefs.haptics);
  root.dataset.linkPreviews = onOff(prefs.linkPreviews);
}
