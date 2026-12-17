import type * as SoundModule from "./sounds";

type Sounds = typeof SoundModule;

let ready: Sounds | null = null;
let loading: Promise<Sounds> | null = null;
/** The latest control sound asked for before the synth was in. */
let pending: ((sounds: Sounds) => void) | null = null;

/**
 * Fetches the synth and the voices. They are not in any page's first chunks
 * (nothing plays before the first click anyway); DeferredLayers calls this
 * at idle, so by the time a control is used they are in.
 */
export function loadSounds(): Promise<Sounds> {
  loading ??= import("./sounds").then(
    (mod) => (ready = mod),
    (error: unknown) => {
      // A failed fetch (offline, a deploy in between) may be retried.
      loading = null;
      throw error;
    }
  );
  return loading;
}

/**
 * Runs `run` at once if the sounds are in. Otherwise starts loading them and
 * plays only the latest such sound once they land, so a knob turned before
 * idle still clicks, once, rather than staying silent or replaying a burst.
 */
export function soundsIfReady(run: (sounds: Sounds) => void): void {
  if (ready) {
    run(ready);
    return;
  }
  const waiting = pending !== null;
  pending = run;
  if (waiting) return;
  loadSounds().then(
    (sounds) => {
      const latest = pending;
      pending = null;
      latest?.(sounds);
    },
    () => {
      pending = null;
    }
  );
}

/** Runs `run` at once if the sounds are in, else as soon as they load. */
export function soundsSoon(run: (sounds: Sounds) => void): void {
  if (ready) run(ready);
  else void loadSounds().then(run, () => {});
}

/** Silences sound if the synth is in; before that, nothing can be playing. */
export function suspendSounds(): void {
  ready?.suspendSound();
}
