import type { Voice } from "@/lib/sound";

/**
 * The gallery's six sounds, synthesized by the shared engine (no samples).
 * A quiet building: felt, oak and brass, and one small bell. Gains stay at
 * or under 0.12.
 */
export type VoiceName = "step" | "press" | "latch" | "door" | "chime" | "seal";

export const voices: Record<VoiceName, Voice> = {
  /* Links: a soft step on a sealed oak floor. */
  step: {
    gain: 0.07,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [900, 620], Q: 1.2 },
        attack: 0.002,
        decay: 0.05,
        gain: 1,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [150, 110],
        attack: 0.002,
        decay: 0.05,
        gain: 0.4,
      },
    ],
  },
  /* Buttons: a fingertip on an oak bench, short and dry. */
  press: {
    gain: 0.08,
    layers: [
      {
        kind: "osc",
        type: "triangle",
        freq: [520, 430],
        attack: 0.001,
        decay: 0.035,
        gain: 1,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [2400, 2000], Q: 1.5 },
        attack: 0.001,
        decay: 0.012,
        gain: 0.4,
      },
    ],
  },
  /* Switches and the house lights: a brass latch, two soft clicks. */
  latch: {
    gain: 0.09,
    layers: [
      {
        kind: "osc",
        type: "square",
        freq: [1100, 820],
        filter: { type: "lowpass", freq: [2400, 1400] },
        attack: 0.001,
        decay: 0.012,
        gain: 1,
      },
      {
        kind: "osc",
        type: "square",
        freq: [760, 600],
        filter: { type: "lowpass", freq: [2000, 1200] },
        attack: 0.001,
        decay: 0.016,
        delay: 0.045,
        gain: 0.7,
      },
    ],
  },
  /* Disclosures: a cabinet door on felt stops, a low brush. */
  door: {
    gain: 0.06,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "lowpass", freq: [1400, 500] },
        attack: 0.02,
        decay: 0.12,
        gain: 1,
      },
    ],
  },
  /* Confirmations (copied): the opening bell, a fifth apart. */
  chime: {
    gain: 0.07,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [1318, 1318],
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
  /* Sent: the visitor book closing, a low seat and a breath of paper. */
  seal: {
    gain: 0.12,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [220, 120],
        attack: 0.003,
        decay: 0.09,
        gain: 1,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [3200, 2400], Q: 0.8 },
        attack: 0.01,
        decay: 0.06,
        delay: 0.03,
        gain: 0.35,
      },
    ],
  },
};

const isVoiceName = (name: string): name is VoiceName =>
  Object.prototype.hasOwnProperty.call(voices, name);

/**
 * Which voice a click plays: an element's own `data-voice`, else a link
 * steps, a switch or radio latches, anything else is a press. Passed to the
 * shared `ClickSound` as `voiceFor`.
 */
export function voiceFor(el: Element): Voice | null {
  const named = el.getAttribute("data-voice");
  if (named) return isVoiceName(named) ? voices[named] : null;
  if (el.closest("a")) return voices.step;
  const role = el.getAttribute("role");
  if (role === "switch" || role === "radio") return voices.latch;
  return voices.press;
}

/** A disclosure opening or closing: a cabinet door. */
export const onToggle = (): Voice => voices.door;
