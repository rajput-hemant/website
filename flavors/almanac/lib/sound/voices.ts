import type { Voice } from "@/lib/sound";

/**
 * The almanac's six sounds, synthesized by the shared engine (no samples).
 * An observatory at night: brass, paper and a quill, all hushed. Gains stay
 * at or under 0.12.
 */
export type VoiceName =
  "quill" | "vernier" | "clamp" | "shutter" | "chime" | "seal";

export const voices: Record<VoiceName, Voice> = {
  /* Links: a quill touching paper, a soft dry scratch. */
  quill: {
    gain: 0.05,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [3400, 2600], Q: 2.2 },
        attack: 0.002,
        decay: 0.02,
        gain: 1,
      },
    ],
  },
  /* Buttons: a brass vernier stepping one division. */
  vernier: {
    gain: 0.08,
    layers: [
      {
        kind: "osc",
        type: "triangle",
        freq: [1900, 1600],
        attack: 0.001,
        decay: 0.026,
        gain: 1,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "highpass", freq: [2600, 2600], Q: 0.7 },
        attack: 0.001,
        decay: 0.008,
        gain: 0.35,
      },
    ],
  },
  /* Switches, radios and the theme: the telescope's clamp, set then locked. */
  clamp: {
    gain: 0.09,
    layers: [
      {
        kind: "osc",
        type: "triangle",
        freq: [880, 700],
        filter: { type: "lowpass", freq: [2400, 1400] },
        attack: 0.001,
        decay: 0.02,
        gain: 1,
      },
      {
        kind: "osc",
        type: "triangle",
        freq: [1180, 940],
        filter: { type: "lowpass", freq: [2800, 1600] },
        attack: 0.001,
        decay: 0.016,
        delay: 0.045,
        gain: 0.65,
      },
    ],
  },
  /* Disclosures: the dome's shutter rolling a short way. */
  shutter: {
    gain: 0.05,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "lowpass", freq: [900, 500], Q: 0.9 },
        attack: 0.03,
        decay: 0.12,
        gain: 1,
      },
    ],
  },
  /* Confirmations (copied): an orrery's bell, a fifth apart. */
  chime: {
    gain: 0.07,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [1319, 1319],
        attack: 0.003,
        decay: 0.3,
        gain: 1,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [1976, 1976],
        attack: 0.003,
        decay: 0.34,
        delay: 0.12,
        gain: 0.7,
      },
    ],
  },
  /* Sent: a letter sealed, a soft press into wax and the paper settling. */
  seal: {
    gain: 0.12,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [220, 140],
        attack: 0.004,
        decay: 0.09,
        gain: 1,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [2200, 1800], Q: 1.5 },
        attack: 0.004,
        decay: 0.04,
        delay: 0.05,
        gain: 0.45,
      },
    ],
  },
};

const isVoiceName = (name: string): name is VoiceName =>
  Object.prototype.hasOwnProperty.call(voices, name);

/**
 * Which voice a click plays: an element's own `data-voice`, else a link is
 * the quill, a switch or radio the clamp, anything else the vernier.
 * Passed to the shared `ClickSound` as `voiceFor`.
 */
export function voiceFor(el: Element): Voice | null {
  const named = el.getAttribute("data-voice");
  if (named) return isVoiceName(named) ? voices[named] : null;
  if (el.closest("a")) return voices.quill;
  const role = el.getAttribute("role");
  if (role === "switch" || role === "radio") return voices.clamp;
  if (el instanceof HTMLInputElement && el.type === "radio")
    return voices.clamp;
  return voices.vernier;
}

/** A disclosure opening or closing: the shutter. */
export const onToggle = (): Voice => voices.shutter;
