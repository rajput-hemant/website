/**
 * The way into the unit's voices (`voices.ts`), kept tiny so no page carries
 * them or the shared engine: both are fetched the first time a visitor with
 * sound on makes the unit sound. Sound is off by default (lib/prefs.ts).
 */
import type { VoiceName } from "./voices";

/** Sound on, the tab visible, and a gesture made: nothing plays on load. */
const heard = () =>
  typeof document !== "undefined" &&
  document.documentElement.dataset.sound === "on" &&
  !document.hidden &&
  navigator.userActivation.hasBeenActive;

/**
 * Plays one of the unit's voices outside a click (a dial step, a fader
 * run, a confirmation).
 */
export function unitSound(name: VoiceName) {
  if (!heard()) return;
  Promise.all([import("./voices"), import("@/lib/sound")]).then(
    ([{ voices }, { playVoice }]) => {
      if (heard()) playVoice(voices[name]);
    },
    // A voice that fails to load is silence, and the next press tries again.
    () => {}
  );
}
