/**
 * The way into the instruments' sounds (`instruments.ts`), kept tiny so a
 * page carries none of them: the module is fetched the first time a
 * visitor with sound on plays an instrument. Sound is off by default
 * (lib/prefs.ts); with motion off (the visitor's setting or the system's
 * reduced motion) the instruments do not ring, as they do not swing, and
 * a press plays the plain click instead (voices.ts, "instrument").
 */

type Instruments = typeof import("./instruments");

let loading: Promise<Instruments> | null = null;

/** Sound on and motion on: the instruments may ring. */
export function instrumentsHeard(): boolean {
  if (typeof document === "undefined") return false;
  const root = document.documentElement.dataset;
  return root.sound === "on" && root.motion === "on";
}

/** Plays through the instruments, loading them first if need be. */
export function hear(play: (instruments: Instruments) => void) {
  if (!instrumentsHeard()) return;
  loading ??= import("./instruments");
  loading.then(
    (instruments) => {
      if (instrumentsHeard()) play(instruments);
    },
    () => {
      loading = null;
    }
  );
}

let beats: ReturnType<typeof setTimeout>[] = [];

/** Silences the pendulum's escapement. */
export function stopBeats() {
  for (const beat of beats) clearTimeout(beat);
  beats = [];
}

/**
 * The About pendulum's escapement through a swing: a tick each time the
 * bob turns, a half period apart from a quarter period in, each as loud as
 * that peak of the swing (degrees, out of the first), tick and tock.
 */
export function beatPendulum(period: number, peaks: readonly number[]) {
  stopBeats();
  if (!instrumentsHeard() || !(period > 0)) return;
  const first = peaks[0] ?? 0;
  if (first <= 0) return;
  peaks.forEach((deg, k) => {
    if (deg <= 0) return;
    const at = (0.25 + k / 2) * period * 1000;
    beats.push(
      setTimeout(() => {
        hear((m) => m.playTick((0.8 * deg) / first, k % 2 ? 0.84 : 1));
      }, at)
    );
  });
}
