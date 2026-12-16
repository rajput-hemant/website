import type { LoopSpec, Voice } from "@/lib/sound";

/**
 * The listening room, synthesized by the shared engine (no samples): soft
 * paper, felt and a stylus. Quiet throughout; gains stay at or under 0.12.
 */
export type VoiceName =
  "touch" | "press" | "felt" | "sleeve" | "needle" | "seal";

export const voices: Record<VoiceName, Voice> = {
  /* Links: a fingertip on a sleeve's edge, a tiny dry tap. */
  touch: {
    gain: 0.05,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [2600, 2200], Q: 2.2 },
        attack: 0.001,
        decay: 0.012,
        gain: 1,
      },
    ],
  },
  /* Buttons: a soft key on a deck, low and short. */
  press: {
    gain: 0.08,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [520, 380],
        attack: 0.002,
        decay: 0.035,
        gain: 1,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "lowpass", freq: [1800, 900] },
        attack: 0.001,
        decay: 0.012,
        gain: 0.4,
      },
    ],
  },
  /* Switches, radios and the theme: a felt mat set down. */
  felt: {
    gain: 0.09,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "lowpass", freq: [900, 400] },
        attack: 0.003,
        decay: 0.05,
        gain: 1,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [140, 110],
        attack: 0.002,
        decay: 0.04,
        gain: 0.5,
      },
    ],
  },
  /* A record sliding out of its sleeve, and disclosures: paper on paper. */
  sleeve: {
    gain: 0.06,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [1400, 3800], Q: 0.9 },
        attack: 0.05,
        decay: 0.26,
        gain: 1,
      },
    ],
  },
  /* Play: the stylus set down, a soft thump and one crackle. */
  needle: {
    gain: 0.1,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [90, 55],
        attack: 0.002,
        decay: 0.09,
        gain: 1,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "highpass", freq: [4200, 4200], Q: 0.7 },
        attack: 0.001,
        decay: 0.008,
        delay: 0.11,
        gain: 0.5,
      },
    ],
  },
  /* Sent and copied: a sleeve pressed shut, two soft taps. */
  seal: {
    gain: 0.1,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [660, 660],
        attack: 0.003,
        decay: 0.12,
        gain: 1,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [880, 880],
        attack: 0.003,
        decay: 0.16,
        delay: 0.09,
        gain: 0.8,
      },
    ],
  },
};

/** Surface noise while the record plays: very quiet, band-limited. */
export const surface: LoopSpec = {
  kind: "noise",
  filter: { type: "bandpass", freq: 3200, Q: 0.6 },
  gain: 0.018,
  level: 1,
  playbackRate: 0.8,
};

const isVoiceName = (name: string): name is VoiceName =>
  Object.hasOwn(voices, name);

/**
 * Which voice a click plays: an element's own `data-voice`, else a link
 * touches, a switch or radio sets down felt, anything else presses. Passed
 * to the shared `ClickSound` as `voiceFor`.
 */
export function voiceFor(el: Element): Voice | null {
  const named = el.getAttribute("data-voice");
  if (named) return isVoiceName(named) ? voices[named] : null;
  if (el.closest("a")) return voices.touch;
  const role = el.getAttribute("role");
  if (role === "switch" || role === "radio") return voices.felt;
  return voices.press;
}

/** A disclosure opening or closing: paper on paper. */
export const onToggle = (): Voice => voices.sleeve;
