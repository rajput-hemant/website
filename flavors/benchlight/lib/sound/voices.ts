import { isSoundOn, playVoice, type Voice } from "@/lib/sound";

/**
 * The workshop's eight sounds, synthesized by the shared engine (no
 * recordings): a knock on the bench, a pair of tongs set down, the
 * transformer's switch thrown, a page of the order book turned, a tube
 * striking, a mercury tube warming, a hand bell and a unit laid on the rack.
 * Soft and short, the way a quiet station sounds. Gains stay at or under
 * 0.12.
 */
export type VoiceName =
  "tap" | "pluck" | "lamp" | "draught" | "chime" | "hang" | "strike" | "warm";

export const voices: Record<VoiceName, Voice> = {
  /* Links: a knuckle on the bench, a dull little knock. */
  tap: {
    gain: 0.07,
    layers: [
      {
        kind: "osc",
        type: "sine",
        freq: [620, 520],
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
  /* Buttons: brass tongs set down on steel, struck once. */
  pluck: {
    gain: 0.07,
    layers: [
      {
        kind: "osc",
        type: "triangle",
        freq: [990, 960],
        attack: 0.001,
        decay: 0.06,
        gain: 1,
      },
      {
        kind: "osc",
        type: "sine",
        freq: [1980, 1930],
        attack: 0.001,
        decay: 0.03,
        gain: 0.3,
      },
    ],
  },
  /* Switches and the theme: the transformer's switch, a soft double knock. */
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
  /* Disclosures: a page of the order book turned, a breath of filtered noise. */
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
  /* A tube striking: the switch's knock, the transformer's hum behind it,
     and one tick as it catches. Three layers, so a slot stays free. */
  strike: {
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
        type: "sawtooth",
        freq: [100, 100],
        filter: { type: "lowpass", freq: [420, 420] },
        attack: 0.06,
        decay: 0.55,
        delay: 0.03,
        gain: 0.55,
      },
      {
        kind: "noise",
        freq: [1, 1],
        filter: { type: "highpass", freq: [3800, 3800], Q: 0.7 },
        attack: 0.0005,
        decay: 0.008,
        delay: 0.14,
        gain: 0.45,
      },
    ],
  },
  /* A mercury tube warming: the hum alone, rising slowly as the glass does. */
  warm: {
    gain: 0.04,
    layers: [
      {
        kind: "osc",
        type: "sawtooth",
        freq: [100, 100],
        filter: { type: "lowpass", freq: [420, 420] },
        attack: 0.3,
        decay: 0.9,
        gain: 1,
      },
    ],
  },
  /* Confirmations (copied): a small hand bell, a ring then its echo. */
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
  /* Sent: a finished unit laid on the rack, a low settle and a small ring. */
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
 * taps, a switch or radio clicks the lamp, anything else touches the
 * brass. Passed to the shared `ClickSound` as `voiceFor`.
 */
export function voiceFor(el: Element): Voice | null {
  const named = el.getAttribute("data-voice");
  if (named) return isVoiceName(named) ? voices[named] : null;
  if (el.closest("a")) return voices.tap;
  const role = el.getAttribute("role");
  if (role === "switch" || role === "radio") return voices.lamp;
  return voices.pluck;
}

/** A disclosure opening or closing: a page turned. */
export const onToggle = (): Voice => voices.draught;

/** Only neon strikes with a stutter; the mercury gases warm up quietly. */
export const lightingVoice = (gases: readonly string[]): "strike" | "warm" =>
  gases.includes("neon-clear") ? "strike" : "warm";

/** A lighting outside a click (a stick pulled from the rack): only with sound on. */
export function playLighting(gases: readonly string[]) {
  if (isSoundOn()) playVoice(voices[lightingVoice(gases)]);
}
