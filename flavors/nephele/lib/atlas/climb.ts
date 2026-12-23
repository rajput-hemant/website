/**
 * The ascent's climb, written by the Projects page as the reader scrolls
 * and read by the live sky: which band each cloud is met in, where the
 * reading line is (`pos`, in bands; see `lib/ascent.ts`) and what the
 * altimeter reads there (`alt`, km). The sky sets each cloud at its own
 * height against that reading, at the tape's scale, so the clouds pass
 * down the window as the reader climbs. Off the ascent, `active` is false
 * and nothing moves. Nothing here allocates per write: the band table is
 * filled in place and the listeners are a plain array walked by index.
 */
export const climb = {
  active: false,
  pos: 0,
  alt: 0,
  /** The band each cloud (by board index) is met in, or -1. */
  bands: new Int16Array(64).fill(-1),
};

const listeners: (() => void)[] = [];

const tell = () => {
  for (let i = 0; i < listeners.length; i++) listeners[i]?.();
};

/** Starts a climb: `order[band]` is the board index of the cloud met in that band. */
export function startClimb(order: readonly number[], pos: number, alt = 0) {
  climb.bands.fill(-1);
  for (let band = 0; band < order.length; band++) {
    const cloud = order[band];
    if (cloud !== undefined && cloud >= 0 && cloud < climb.bands.length)
      climb.bands[cloud] = band;
  }
  climb.active = true;
  climb.pos = pos;
  climb.alt = alt;
  tell();
}

export function setClimb(pos: number, alt = climb.alt) {
  if (!climb.active || (climb.pos === pos && climb.alt === alt)) return;
  climb.pos = pos;
  climb.alt = alt;
  tell();
}

export function endClimb() {
  if (!climb.active) return;
  climb.active = false;
  climb.pos = 0;
  climb.alt = 0;
  climb.bands.fill(-1);
  tell();
}

/** The band a cloud is met in, or -1 off the ascent. */
export const bandOfCloud = (index: number) =>
  climb.active && index >= 0 && index < climb.bands.length
    ? (climb.bands[index] ?? -1)
    : -1;

export function onClimb(listener: () => void) {
  listeners.push(listener);
  return () => {
    const at = listeners.indexOf(listener);
    if (at >= 0) listeners.splice(at, 1);
  };
}
