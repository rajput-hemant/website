import {
  applyStandardPrefs,
  migrateStandardPrefs,
  standardDefaults,
  type StandardPrefs,
} from "@/lib/prefs/standard";

export type { SceneLevel, Theme } from "@/lib/prefs/standard";
export type Prefs = StandardPrefs;

// Own key: every edition stores its own preferences.
export const PREFS_KEY = "hr.cb.prefs";

export const defaultPrefs: Prefs = standardDefaults;

export const migratePrefs = (stored: unknown): Prefs =>
  migrateStandardPrefs(stored, defaultPrefs);

export const applyPrefs = applyStandardPrefs;
