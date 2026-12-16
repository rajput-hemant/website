import type { Voice } from "@/lib/sound";

/**
 * Lens's six sounds, synthesized by the shared engine (no samples). An
 * optics bench: a fingertip on glass, a lens cap, the focus ring's detents
 * and one struck element ringing. Gains stay at or under 0.12.
 */
export type VoiceName = "tap" | "cap" | "detent" | "focus" | "ring" | "seat";

export const voices: Record<VoiceName, Voice> = {
  /* Links: a fingernail on a pane of glass, very short and bright. */
  tap: {
    gain: 0.05,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [4100, 3900],
        attack: 0.0005,
        decay: 0.018,
        gain: 1,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [7400, 7000], Q: 8 },
        attack: 0.0005,
        decay: 0.006,
        gain: 0.4,
      },
    ],
  },
  /* Buttons: a lens cap pressed home, a soft plastic click. */
  cap: {
    gain: 0.08,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [2600, 2200], Q: 3 },
        attack: 0.001,
        decay: 0.016,
        gain: 1,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [900, 700],
        attack: 0.001,
        decay: 0.02,
        gain: 0.35,
      },
    ],
  },
  /* Switches and the theme: the aperture ring dropping into its next stop. */
  detent: {
    gain: 0.09,
    layers: [
      {
        kind: "osc",
        type: "triangle",
        freq: [1500, 1100],
        filter: { type: "lowpass", freq: [3400, 2000] },
        attack: 0.001,
        decay: 0.012,
        gain: 1,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "highpass", freq: [4000, 4000], Q: 0.7 },
        attack: 0.001,
        decay: 0.006,
        delay: 0.004,
        gain: 0.4,
      },
    ],
  },
  /* Disclosures: the focus ring turned, a damped run of grease and helicoid. */
  focus: {
    gain: 0.05,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [1800, 2600], Q: 2 },
        attack: 0.01,
        decay: 0.08,
        gain: 1,
      },
    ],
  },
  /* Confirmations (copied): an element struck lightly, two inharmonic partials. */
  ring: {
    gain: 0.07,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [2093, 2093],
        attack: 0.002,
        decay: 0.34,
        gain: 1,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [5651, 5651],
        attack: 0.001,
        decay: 0.12,
        gain: 0.25,
      },
    ],
  },
  /* Sent: an element seated in its mount, a low seat and a clear ring after. */
  seat: {
    gain: 0.11,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [260, 170],
        attack: 0.003,
        decay: 0.06,
        gain: 1,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [2637, 2637],
        attack: 0.002,
        decay: 0.22,
        delay: 0.05,
        gain: 0.4,
      },
    ],
  },
};

const isVoiceName = (name: string): name is VoiceName =>
  Object.prototype.hasOwnProperty.call(voices, name);

/**
 * Which voice a click plays: an element's own `data-voice`, else a link
 * taps, a switch or radio clicks to its stop, anything else is the cap.
 * Passed to the shared `ClickSound` as `voiceFor`.
 */
export function voiceFor(el: Element): Voice | null {
  const named = el.getAttribute("data-voice");
  if (named) return isVoiceName(named) ? voices[named] : null;
  if (el.closest("a")) return voices.tap;
  const role = el.getAttribute("role");
  if (role === "switch" || role === "radio") return voices.detent;
  return voices.cap;
}

/** A disclosure opening or closing: a turn of the focus ring. */
export const onToggle = (): Voice => voices.focus;
