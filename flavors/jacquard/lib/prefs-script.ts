import { standardPrefsScript } from "@/lib/prefs/standard";

import { PREFS_KEY } from "./prefs";

/**
 * Source of the render-blocking <head> script. Its own module, imported only
 * by the layout: beside the prefs it would ship, with copies of their source,
 * in every client bundle that reads a preference.
 */
export const prefsScript = standardPrefsScript(PREFS_KEY);
