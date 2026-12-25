import type { Voice } from "@/lib/sound";

/**
 * The studio's six sounds, synthesized by the shared engine (no samples):
 * painted aluminium sheets, steel wire, a lamp switch. Soft and short, the
 * way a mobile sounds when two of its leaves touch. Gains stay at or under
 * 0.12.
 */
export type VoiceName =
  "tap" | "pluck" | "lamp" | "draught" | "chime" | "tube" | "hang";

export const voices: Record<VoiceName, Voice> = {
  /* Links: a fingertip on a painted sheet, a dull little knock. */
  tap: {
    gain: 0.07,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [880, 760],
        attack: 0.001,
        decay: 0.03,
        gain: 1,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [2400, 2000], Q: 3 },
        attack: 0.0005,
        decay: 0.008,
        gain: 0.35,
      },
    ],
  },
  /* Buttons: a short steel wire plucked once. */
  pluck: {
    gain: 0.07,
    layers: [
      {
        kind: "osc",
        type: "triangle",
        freq: [1320, 1290],
        attack: 0.001,
        decay: 0.06,
        gain: 1,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [2640, 2580],
        attack: 0.001,
        decay: 0.03,
        gain: 0.3,
      },
    ],
  },
  /* Switches and the theme: the gallery's lamp switch, a soft double click. */
  lamp: {
    gain: 0.09,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [3400, 3000], Q: 4 },
        attack: 0.0005,
        decay: 0.01,
        gain: 1,
      },
      {
        kind: "osc",
        type: "square",
        freq: [520, 420],
        filter: { type: "lowpass", freq: [1800, 1200] },
        attack: 0.001,
        decay: 0.016,
        delay: 0.025,
        gain: 0.6,
      },
    ],
  },
  /* Disclosures: a draught through the room, a breath of filtered air. */
  draught: {
    gain: 0.05,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [700, 1400], Q: 1.2 },
        attack: 0.02,
        decay: 0.12,
        gain: 1,
      },
    ],
  },
  /* Confirmations (copied): two leaves touching, a bright ring then its echo. */
  chime: {
    gain: 0.08,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [1760, 1760],
        attack: 0.002,
        decay: 0.2,
        gain: 1,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [2349, 2349],
        attack: 0.002,
        decay: 0.24,
        delay: 0.12,
        gain: 0.7,
      },
    ],
  },
  /*
   * A tube of the wind chime: a free steel tube rings at partials 1, 2.76
   * and 5.40 of its fundamental (a free bar's modes), the upper ones dying
   * first. Tuned per tube by the chime (`detune`, from its length).
   */
  tube: {
    gain: 0.07,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [1320, 1320],
        attack: 0.002,
        decay: 1.1,
        gain: 1,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [3638, 3638],
        attack: 0.002,
        decay: 0.55,
        gain: 0.42,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [7133, 7133],
        attack: 0.001,
        decay: 0.22,
        gain: 0.16,
      },
    ],
  },
  /* Sent: a sheet hung on its hook, a low settle and a small ring. */
  hang: {
    gain: 0.12,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [260, 190],
        attack: 0.003,
        decay: 0.08,
        gain: 1,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [1980, 1980],
        attack: 0.002,
        decay: 0.16,
        delay: 0.07,
        gain: 0.35,
      },
    ],
  },
};

const isVoiceName = (name: string): name is VoiceName =>
  Object.prototype.hasOwnProperty.call(voices, name);

/**
 * Which voice a click plays: an element's own `data-voice`, else a link
 * taps, a switch or radio clicks the lamp switch, anything else plucks a
 * wire. Passed to the shared `ClickSound` as `voiceFor`.
 */
export function voiceFor(el: Element): Voice | null {
  const named = el.getAttribute("data-voice");
  if (named) return isVoiceName(named) ? voices[named] : null;
  if (el.closest("a")) return voices.tap;
  const role = el.getAttribute("role");
  if (role === "switch" || role === "radio") return voices.lamp;
  return voices.pluck;
}

/** A disclosure opening or closing: a draught through the room. */
export const onToggle = (): Voice => voices.draught;
