import type { Voice } from "@/lib/sound";

/**
 * The herbarium's six sounds, synthesized by the shared engine (no samples).
 * A cabinet room: paper, card, a folder clasp and one glass bell jar. Soft
 * and low; gains stay at or under 0.12.
 */
export type VoiceName =
  "rustle" | "thock" | "clasp" | "leaf" | "bell" | "sealed";

export const voices: Record<VoiceName, Voice> = {
  /* Links: a sheet drawn from the folder, a short breath of paper. */
  rustle: {
    gain: 0.05,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [2600, 3800], Q: 1.2 },
        attack: 0.004,
        decay: 0.05,
        gain: 1,
      },
    ],
  },
  /* Buttons: a card set down on the bench, a soft low knock. */
  thock: {
    gain: 0.09,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [340, 220],
        attack: 0.001,
        decay: 0.045,
        gain: 1,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "lowpass", freq: [1800, 900] },
        attack: 0.001,
        decay: 0.018,
        gain: 0.5,
      },
    ],
  },
  /* Switches and the theme: the folder's brass clasp, two small clicks. */
  clasp: {
    gain: 0.08,
    layers: [
      {
        kind: "osc",
        type: "triangle",
        freq: [1900, 1500],
        filter: { type: "lowpass", freq: [3000, 2000] },
        attack: 0.001,
        decay: 0.014,
        gain: 1,
      },
      {
        kind: "osc",
        type: "triangle",
        freq: [1500, 1200],
        filter: { type: "lowpass", freq: [2600, 1800] },
        attack: 0.001,
        decay: 0.016,
        delay: 0.045,
        gain: 0.7,
      },
    ],
  },
  /* Disclosures: a page of the register turned over. */
  leaf: {
    gain: 0.05,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [1400, 4200], Q: 0.9 },
        attack: 0.02,
        decay: 0.14,
        gain: 1,
      },
    ],
  },
  /* Confirmations (copied): the bell jar touched with a fingernail. */
  bell: {
    gain: 0.07,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [2093, 2093],
        attack: 0.002,
        decay: 0.42,
        gain: 1,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [3136, 3136],
        attack: 0.002,
        decay: 0.2,
        gain: 0.35,
      },
    ],
  },
  /* Sent: an envelope sealed and pressed flat. */
  sealed: {
    gain: 0.12,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [3200, 1600], Q: 0.8 },
        attack: 0.01,
        decay: 0.09,
        gain: 0.8,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [240, 150],
        attack: 0.003,
        decay: 0.08,
        delay: 0.08,
        gain: 1,
      },
    ],
  },
};

const isVoiceName = (name: string): name is VoiceName =>
  Object.prototype.hasOwnProperty.call(voices, name);

/**
 * Which voice a click plays: an element's own `data-voice`, else a link
 * rustles, a switch or radio clicks its clasp, anything else thocks.
 * Passed to the shared `ClickSound` as `voiceFor`.
 */
export function voiceFor(el: Element): Voice | null {
  const named = el.getAttribute("data-voice");
  if (named) return isVoiceName(named) ? voices[named] : null;
  if (el.closest("a")) return voices.rustle;
  const role = el.getAttribute("role");
  if (role === "switch" || role === "radio") return voices.clasp;
  return voices.thock;
}

/** A disclosure opening or closing: a page turned. */
export const onToggle = (): Voice => voices.leaf;
