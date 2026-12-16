import type { Voice } from "@/lib/sound";

/**
 * The studio's six sounds, synthesized by the shared engine (no samples).
 * Fired clay is the instrument: a fingernail on a glazed rim, a pot set
 * down on a board, a lid seated, the wheel's bearing, and the high ping a
 * glaze makes as it crazes in a cooling kiln. Gains stay at or under 0.12.
 */
export type VoiceName = "tap" | "set" | "lid" | "wheel" | "ping" | "latch";

export const voices: Record<VoiceName, Voice> = {
  /* Links: a fingernail against a glazed rim, short and bright. */
  tap: {
    gain: 0.06,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [3150, 3080],
        attack: 0.0005,
        decay: 0.035,
        gain: 1,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [5200, 4600], Q: 4 },
        attack: 0.0005,
        decay: 0.006,
        gain: 0.5,
      },
    ],
  },
  /* Buttons: a pot set down on a wooden shelf, a soft low knock. */
  set: {
    gain: 0.1,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [420, 260],
        attack: 0.002,
        decay: 0.05,
        gain: 1,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "lowpass", freq: [1800, 900] },
        attack: 0.001,
        decay: 0.018,
        gain: 0.45,
      },
    ],
  },
  /* Switches and the light: a ceramic lid seated, two small clicks. */
  lid: {
    gain: 0.09,
    layers: [
      {
        kind: "osc",
        type: "triangle",
        freq: [1900, 1700],
        filter: { type: "bandpass", freq: [2400, 2100], Q: 3 },
        attack: 0.001,
        decay: 0.02,
        gain: 1,
      },
      {
        kind: "osc",
        type: "triangle",
        freq: [1500, 1350],
        filter: { type: "bandpass", freq: [2000, 1800], Q: 3 },
        attack: 0.001,
        decay: 0.024,
        delay: 0.045,
        gain: 0.75,
      },
    ],
  },
  /* Disclosures: the wheel's bearing, a quick low whirr. */
  wheel: {
    gain: 0.05,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [700, 1100], Q: 2.5 },
        attack: 0.01,
        decay: 0.12,
        gain: 1,
      },
    ],
  },
  /* Confirmations (copied): the ping of a glaze crazing as the kiln cools. */
  ping: {
    gain: 0.07,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [2637, 2637],
        attack: 0.001,
        decay: 0.34,
        gain: 1,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [3951, 3951],
        attack: 0.001,
        decay: 0.18,
        delay: 0.004,
        gain: 0.35,
      },
    ],
  },
  /* Sent: the kiln door latched shut, a heavy seat and a click. */
  latch: {
    gain: 0.12,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [180, 110],
        attack: 0.003,
        decay: 0.09,
        gain: 1,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [3400, 2800], Q: 5 },
        attack: 0.001,
        decay: 0.016,
        delay: 0.07,
        gain: 0.55,
      },
    ],
  },
};

const isVoiceName = (name: string): name is VoiceName =>
  Object.prototype.hasOwnProperty.call(voices, name);

/**
 * Which voice a click plays: an element's own `data-voice`, else a link
 * taps, a switch or radio seats its lid, anything else is set down.
 * Passed to the shared `ClickSound` as `voiceFor`.
 */
export function voiceFor(el: Element): Voice | null {
  const named = el.getAttribute("data-voice");
  if (named) return isVoiceName(named) ? voices[named] : null;
  if (el.closest("a")) return voices.tap;
  const role = el.getAttribute("role");
  if (role === "switch" || role === "radio") return voices.lid;
  return voices.set;
}

/** A disclosure opening or closing: the wheel turns. */
export const onToggle = (): Voice => voices.wheel;
