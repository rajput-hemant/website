import { platformScript } from "@/lib/prefs/platform";
import {
  applyStandardPrefs,
  migrateStandardPrefs,
  standardDefaults,
  type StandardPrefs,
} from "@/lib/prefs/standard";
import { themeColorScript } from "@/lib/prefs/theme-color";

export type { SceneLevel, Theme } from "@/lib/prefs/standard";
export type Prefs = StandardPrefs;

// Own key: every edition stores its own preferences.
export const PREFS_KEY = "hr.rd.prefs";

/**
 * The standard preferences, with sound off until the visitor turns it on:
 * here every object is an instrument that rings when touched, so the
 * cabinet stays quiet unless asked.
 */
export const defaultPrefs: Prefs = { ...standardDefaults, sound: false };

export const migratePrefs = (stored: unknown): Prefs =>
  migrateStandardPrefs(stored, defaultPrefs);

export const applyPrefs = applyStandardPrefs;

/**
 * Source of the render-blocking <head> script: the shared script's
 * migration and <html> mapping, with this edition's defaults.
 */
export const prefsScript = `(function(){var r=document.documentElement,p=${JSON.stringify(defaultPrefs)};try{p=(${migrateStandardPrefs.toString()})(JSON.parse(localStorage.getItem(${JSON.stringify(PREFS_KEY)})||"null"),p)}catch(e){}try{(${applyStandardPrefs.toString()})(p,r)}catch(e){}})();${themeColorScript}${platformScript}`;
