import type * as SoundModule from "./sounds";

type Sounds = typeof SoundModule;

let ready: Sounds | null = null;
let loading: Promise<Sounds> | null = null;

/**
 * Fetches the synth and the voices. They are not in any page's first chunks
 * (nothing plays before the first click anyway); DeferredLayers calls this
 * at idle, so by the time a control is used they are in.
 */
export function loadSounds(): Promise<Sounds> {
  loading ??= import("./sounds").then((mod) => (ready = mod));
  return loading;
}

/**
 * Runs `run` at once if the sounds are in. Otherwise starts loading them and
 * drops it: a knob detent or a mute that lands late is worse than none.
 */
export function soundsIfReady(run: (sounds: Sounds) => void): void {
  if (ready) run(ready);
  else void loadSounds();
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
