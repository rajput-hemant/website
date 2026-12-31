import { createGrainPool, type GrainPool, type Voice } from "@/lib/sound";

import { voices } from "./voices";

/**
 * The wind chime's own voice. A tube is three partials, so the engine's
 * shared click limiter (four live sources, one voice per 40 ms) could only
 * ever let one tube sound at a time, and the knock between neighbours, a
 * tenth to a third of a second after a strike, was always refused. The
 * chime plays through its own grain pool instead: room for four tubes at
 * once, a strike every 30 ms at most, and clicks elsewhere on the page
 * never starve it (nor it them).
 */

/** Seconds between two tube starts: rings in the same frame are laid out this far apart. */
export const SPACING = 0.03;
/** A ring that would have to wait longer than this is dropped: the row is already full of sound. */
const MAX_WAIT = 0.24;

const strikeVoice = voices.tube;
/**
 * A knock: a neighbour swinging into the tube, softer than a strike and
 * heard only in its fundamental (the upper partials of a light touch die
 * before they are heard), shorter too.
 */
export const knockVoice: Voice = {
  gain: strikeVoice.gain,
  layers: strikeVoice.layers.slice(0, 1).map((layer) => ({
    ...layer,
    decay: 0.7,
    gain: 0.8,
  })),
};

let pool: GrainPool | null = null;
const chimePool = () =>
  (pool ??= createGrainPool({
    maxPerSecond: 14,
    minGap: SPACING * 0.6,
    maxLive: 12,
  }));

/**
 * When the next ring may start, as a delay in seconds from `now` (ms), and
 * where the one after it may: rings that arrive together are spread
 * `SPACING` apart instead of refused. Null when the wait would be too long.
 */
export function nextSlot(
  now: number,
  free: number
): { delay: number; free: number } | null {
  const delay = Math.max(0, free - now) / 1000;
  if (delay > MAX_WAIT) return null;
  return { delay, free: Math.max(now, free) + SPACING * 1000 };
}

let free = 0;

/**
 * Rings one tube: `ratio` is its note against the shortest tube's,
 * `strength` 0 to 1, `knock` whether a neighbour set it off. Returns
 * whether it was scheduled.
 */
export function ringTube(
  ratio: number,
  strength: number,
  knock: boolean
): boolean {
  const now = performance.now();
  const slot = nextSlot(now, free);
  if (!slot) return false;
  const played = chimePool().play(knock ? knockVoice : strikeVoice, {
    detune: ratio,
    gain: knock ? 0.3 + 0.5 * strength : 0.4 + 0.6 * strength,
    delay: slot.delay,
  });
  if (played) free = slot.free;
  return played;
}
