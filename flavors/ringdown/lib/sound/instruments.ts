import { createGrainPool, type Layer, type Voice } from "@/lib/sound";

/**
 * The cabinet's instruments, heard: each object on the site sounds as what
 * it is, synthesized by the shared engine (no samples). A struck fork
 * rings at its pitch against the reference, the Chladni plate sings in its
 * mode under the bow, the letter balance's pivot ticks as the pendulum
 * swings through, a weight let go knocks on the cord, and the About
 * pendulum's escapement ticks at its period. Loaded only once a visitor
 * with sound on touches an instrument (`ring.ts`), so none of it is in a
 * page's first chunks. These play on their own pool, apart from the click
 * limiter, so a long ring never starves a click, and its budget bounds
 * them. Gains stay at or under 0.12, as the click voices do.
 */

const pool = createGrainPool({ maxPerSecond: 16, minGap: 0.02, maxLive: 12 });

/** The reference fork's pitch, in Hz: the A an octave above concert pitch. */
export const FORK_REFERENCE_HZ = 880;

const tine = (freq: number, gain: number, decay: number): Layer => ({
  kind: "osc",
  type: "sine",
  freq: [freq, freq],
  attack: 0.003,
  decay,
  gain,
});

/**
 * A tuning fork struck: its pitch, a long pure ring, and the brief
 * "clang" a struck fork makes, about six and a quarter times higher,
 * gone in a moment.
 */
export function forkVoice(freq: number, gain = 1): Voice {
  return {
    gain: 0.1 * gain,
    layers: [
      tine(freq, 1, 2.4),
      {
        kind: "osc",
        type: "sine",
        freq: [freq * 6.27, freq * 6.2],
        attack: 0.001,
        decay: 0.09,
        gain: 0.22,
      },
    ],
  };
}

/**
 * The struck fork against the reference, at the pair's ratio folded into
 * one octave (ratio is the reference's pitch to the struck fork's, as
 * forks.ts gives it), the figure's own interval: the reference at
 * FORK_REFERENCE_HZ, the struck fork beneath it. The reference rings
 * a little softer; struck alone (the reference itself), one fork sounds.
 */
export function strikeFork(
  ratio: readonly [number, number],
  reference: boolean
) {
  const [p, q] = ratio;
  const below =
    p > 0 && q > 0 ? (FORK_REFERENCE_HZ * q) / p : FORK_REFERENCE_HZ;
  pool.play(forkVoice(below, 1));
  if (!reference)
    pool.play(forkVoice(FORK_REFERENCE_HZ, 0.65), { delay: 0.03 });
}

/**
 * The plate's pitch in a mode: a higher mode rings higher, as the plate
 * stiffens against more nodal lines (m² + n², kept within a singing range).
 */
export function plateHz(m: number, n: number): number {
  const k = Math.sqrt((m * m + n * n) / 5);
  return Math.min(1800, Math.max(260, 330 * k));
}

/**
 * The plate under the bow: the bow hair's rasp, then the plate's note
 * swelling and singing on, with a faint inharmonic overtone (a plate's
 * partials are not a string's); harder bows ring louder.
 */
export function bowPlate(m: number, n: number, strength: number) {
  const f = plateHz(m, n);
  const level = Math.min(1.4, Math.max(0.35, strength));
  pool.play(
    {
      gain: 0.08,
      layers: [
        {
          kind: "osc",
          type: "sine",
          freq: [f * 0.995, f],
          attack: 0.14,
          decay: 1.6,
          gain: 1,
        },
        {
          kind: "osc",
          type: "sine",
          freq: [f * 2.76, f * 2.76],
          attack: 0.2,
          decay: 0.9,
          gain: 0.18,
        },
        {
          kind: "noise",
          freq: [1, 1],
          filter: { type: "bandpass", freq: [f * 1.5, f], Q: 6 },
          attack: 0.03,
          decay: 0.32,
          gain: 0.5,
        },
      ],
    },
    { gain: level }
  );
}

/** A small hard tick: a steel pivot in its jewel, or an escapement. */
const tick: Voice = {
  gain: 0.07,
  layers: [
    {
      kind: "noise",
      freq: [1, 1],
      filter: { type: "bandpass", freq: [3600, 3000], Q: 4 },
      attack: 0.0005,
      decay: 0.012,
      gain: 1,
    },
    {
      kind: "osc",
      type: "sine",
      freq: [2200, 1900],
      attack: 0.001,
      decay: 0.025,
      gain: 0.45,
    },
  ],
};

/** One tick, `gain` of full, `detune` its pitch ratio, `delay` seconds ahead. */
export function playTick(gain: number, detune = 1, delay = 0) {
  if (gain < 0.04) return;
  pool.play(tick, { gain, detune, delay });
}

/**
 * The letter balance rung from `from` degrees to `to`: the pivot ticks as
 * the pendulum turns back at each end of its swing (its swing takes 0.9 s,
 * dying as balance.ts rings it), loudest first. Up to 2 s ahead.
 */
export function ringBalance(from: number, to: number) {
  const throwDeg = Math.min(1, Math.abs(from - to) / 40);
  if (throwDeg < 0.03) return;
  for (let k = 1; k <= 4; k++) {
    const t = k * 0.45;
    playTick(throwDeg * Math.exp(-t / 0.52), k % 2 ? 1 : 0.86, t);
  }
}

/**
 * A weight let go on the cord: the bob's knock and the cord taking the
 * swing, a low note that falls as the rod is longer (`period`, seconds).
 */
export function releaseWeight(period: number, strength: number) {
  const p = Math.min(3, Math.max(0.6, period));
  const f = 220 / p;
  pool.play(
    {
      gain: 0.09,
      layers: [
        {
          kind: "osc",
          type: "triangle",
          freq: [f * 2.2, f * 1.6],
          filter: { type: "lowpass", freq: [1400, 700] },
          attack: 0.002,
          decay: 0.07,
          gain: 1,
        },
        {
          kind: "osc",
          type: "sine",
          freq: [f, f * 0.98],
          attack: 0.01,
          decay: 0.9,
          gain: 0.55,
        },
      ],
    },
    { gain: Math.min(1.2, Math.max(0.3, strength)) }
  );
}
