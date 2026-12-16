import type { Voice } from "@/lib/sound";

/**
 * The broadside's six sounds, synthesized by the shared engine (no samples).
 * A print shop heard through a wall: paper, a soft press, a small chime. Gains
 * stay at or under 0.12.
 */
export type VoiceName = "leaf" | "thock" | "snap" | "rustle" | "chime" | "fold";

export const voices: Record<VoiceName, Voice> = {
  /* Links: a page lifted, a short band of airy noise. */
  leaf: {
    gain: 0.05,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [3400, 5200], Q: 1.4 },
        attack: 0.004,
        decay: 0.05,
        gain: 1,
      },
    ],
  },
  /* Buttons: the platen meeting the stock, a low soft knock. */
  thock: {
    gain: 0.1,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [220, 110],
        attack: 0.001,
        decay: 0.06,
        gain: 1,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "lowpass", freq: [1800, 900] },
        attack: 0.001,
        decay: 0.03,
        gain: 0.5,
      },
    ],
  },
  /* Switches and the theme: a type slug dropping into the stick, two steps. */
  snap: {
    gain: 0.09,
    layers: [
      {
        kind: "osc",
        type: "triangle",
        freq: [1500, 1000],
        filter: { type: "lowpass", freq: [3000, 1600] },
        attack: 0.001,
        decay: 0.016,
        gain: 1,
      },
      {
        kind: "osc",
        type: "triangle",
        freq: [1900, 1300],
        filter: { type: "lowpass", freq: [3400, 1900] },
        attack: 0.001,
        decay: 0.014,
        delay: 0.035,
        gain: 0.7,
      },
    ],
  },
  /* Disclosures: a sheet riffled, a quick fall of filtered noise. */
  rustle: {
    gain: 0.05,
    layers: [
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "highpass", freq: [2600, 4200], Q: 0.9 },
        attack: 0.003,
        decay: 0.11,
        gain: 1,
      },
    ],
  },
  /* Confirmations (copied): a small bell, a high note then a lower one. */
  chime: {
    gain: 0.08,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [1319, 1319],
        attack: 0.002,
        decay: 0.24,
        gain: 1,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [988, 988],
        attack: 0.002,
        decay: 0.3,
        delay: 0.14,
        gain: 0.9,
      },
    ],
  },
  /* Sent: the sheet folded and laid down, a low seat and a bright crease. */
  fold: {
    gain: 0.11,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [260, 150],
        attack: 0.003,
        decay: 0.08,
        gain: 1,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "bandpass", freq: [4800, 4000], Q: 4 },
        attack: 0.001,
        decay: 0.014,
        delay: 0.07,
        gain: 0.6,
      },
    ],
  },
};

const isVoiceName = (name: string): name is VoiceName =>
  Object.prototype.hasOwnProperty.call(voices, name);

/**
 * Which voice a click plays: an element's own `data-voice`, else a link
 * lifts a leaf, a switch or radio snaps, anything else is the press. Passed
 * to the shared `ClickSound` as `voiceFor`.
 */
export function voiceFor(el: Element): Voice | null {
  const named = el.getAttribute("data-voice");
  if (named) return isVoiceName(named) ? voices[named] : null;
  if (el.closest("a")) return voices.leaf;
  const role = el.getAttribute("role");
  if (role === "switch" || role === "radio") return voices.snap;
  return voices.thock;
}

/** A disclosure opening or closing: a sheet riffled. */
export const onToggle = (): Voice => voices.rustle;
