import { isSoundOn, playVoice, type Voice } from "@/lib/sound";

/**
 * The unit's sounds, synthesized by the shared engine (no samples). A hard
 * plastic instrument on a desk: key switches, an encoder's detents, a
 * slide switch, the motorised faders, and a small piezo for confirmations.
 * Gains stay at or under 0.1.
 */
export type VoiceName =
  | "key"
  | "detent"
  | "sweep"
  | "toggle"
  | "touch"
  | "motor"
  | "beep"
  | "boot"
  | "fault";

export const voices: Record<VoiceName, Voice> = {
  /* Buttons and the unit's keys: a key switch bottoming out, click then thock. */
  key: {
    gain: 0.09,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [2600, 1800], Q: 2.2 },
        attack: 0.0005,
        decay: 0.012,
        gain: 1,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [190, 120],
        attack: 0.001,
        decay: 0.045,
        gain: 0.8,
      },
    ],
  },
  /* Links and each step of the dial: one detent of the encoder. */
  detent: {
    gain: 0.06,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "highpass", freq: [4200, 4200], Q: 0.7 },
        attack: 0.0003,
        decay: 0.005,
        gain: 1,
      },
      {
        kind: "osc",
        type: "triangle",
        freq: [1100, 900],
        attack: 0.0005,
        decay: 0.01,
        gain: 0.35,
      },
    ],
  },
  /* The flash reader's cells changing: a soft relay ticking along the row. */
  sweep: {
    gain: 0.035,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [3000, 2600], Q: 5 },
        attack: 0.0004,
        decay: 0.006,
        gain: 1,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [3000, 2600], Q: 5 },
        attack: 0.0004,
        decay: 0.006,
        delay: 0.072,
        gain: 0.7,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [3000, 2600], Q: 5 },
        attack: 0.0004,
        decay: 0.006,
        delay: 0.144,
        gain: 0.7,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [3000, 2600], Q: 5 },
        attack: 0.0004,
        decay: 0.006,
        delay: 0.216,
        gain: 0.8,
      },
    ],
  },
  /* Switches, radios and the finish: a slide switch, two clacks. */
  toggle: {
    gain: 0.08,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [1800, 1500], Q: 3 },
        attack: 0.0005,
        decay: 0.01,
        gain: 1,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [2400, 2000], Q: 3 },
        attack: 0.0005,
        decay: 0.012,
        delay: 0.035,
        gain: 0.8,
      },
    ],
  },
  /* A fine pointer coming to rest on a key of the unit: barely there. */
  touch: {
    gain: 0.025,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [3200, 3000], Q: 4 },
        attack: 0.001,
        decay: 0.006,
        gain: 1,
      },
    ],
  },
  /* The motorised faders travelling to a new program's levels. */
  motor: {
    gain: 0.03,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [700, 1500], Q: 6 },
        attack: 0.02,
        decay: 0.16,
        gain: 1,
      },
    ],
  },
  /* Copied, opened: the piezo's short double beep. */
  beep: {
    gain: 0.05,
    layers: [
      {
        kind: "osc",
        type: "square",
        freq: [2093, 2093],
        filter: { type: "lowpass", freq: [5000, 5000] },
        attack: 0.002,
        decay: 0.05,
        gain: 1,
      },
      {
        kind: "osc",
        type: "square",
        freq: [2637, 2637],
        filter: { type: "lowpass", freq: [5000, 5000] },
        attack: 0.002,
        decay: 0.06,
        delay: 0.08,
        gain: 0.9,
      },
    ],
  },
  /* Sent: the unit powering up, a rising chirp and a settled tone. */
  boot: {
    gain: 0.06,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [420, 1260],
        attack: 0.01,
        decay: 0.14,
        gain: 1,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [1568, 1568],
        attack: 0.004,
        decay: 0.18,
        delay: 0.13,
        gain: 0.7,
      },
    ],
  },
  /* A rejected send or a wrong passphrase: a low double buzz. */
  fault: {
    gain: 0.05,
    layers: [
      {
        kind: "osc",
        type: "square",
        freq: [220, 220],
        filter: { type: "lowpass", freq: [1400, 1400] },
        attack: 0.002,
        decay: 0.06,
        gain: 1,
      },
      {
        kind: "osc",
        type: "square",
        freq: [196, 196],
        filter: { type: "lowpass", freq: [1400, 1400] },
        attack: 0.002,
        decay: 0.07,
        delay: 0.09,
        gain: 1,
      },
    ],
  },
};

const isVoiceName = (name: string): name is VoiceName =>
  Object.prototype.hasOwnProperty.call(voices, name);

/**
 * Which voice a click plays: an element's own `data-voice`, else a link
 * clicks one detent, a switch or radio slides, anything else is a key.
 * Passed to the shared `ClickSound` as `voiceFor`.
 */
export function voiceFor(el: Element): Voice | null {
  const named = el.getAttribute("data-voice");
  if (named) return isVoiceName(named) ? voices[named] : null;
  if (el.closest("a")) return voices.detent;
  const role = el.getAttribute("role");
  if (role === "switch" || role === "radio") return voices.toggle;
  return voices.key;
}

/** A disclosure opening or closing: the slide switch. */
export const onToggle = (): Voice => voices.toggle;

/**
 * Plays one of the unit's voices outside a click (a dial step, a fader
 * run, a confirmation): only with sound on, in a visible tab, and after the
 * visitor's first gesture, so nothing ever plays on load.
 */
export function unitSound(name: VoiceName) {
  if (!isSoundOn() || document.hidden) return;
  if (!navigator.userActivation.hasBeenActive) return;
  playVoice(voices[name]);
}
