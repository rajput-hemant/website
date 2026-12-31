import { makeSwing, settle, stepSwing, type Swing } from "./swing";

/**
 * The wind chime in the studio (Now): one steel tube for each thing in
 * hand, hung in a row from a bar, each cut to the length of its line (more
 * words, a longer tube). A longer tube swings slower and sounds lower, as
 * a real one does: its pendulum frequency goes as one over the root of its
 * length, its note as one over its length squared. And as a real chime is,
 * each tube is cut to a note of one pentatonic scale (the nearest to its
 * line's length, two steps at least from its neighbour's, so the two that
 * knock each other most sound a third or a fourth, never a second), so no
 * two tubes beat and any run across the row is a chord. Struck, a tube swings into
 * its neighbour, which rings and swings in turn, until the row comes to
 * rest.
 */

/** Tube lengths in px: the shortest line and the longest. */
export const SHORTEST = 120;
export const LONGEST = 240;
/** Distance between tube centres, and a tube's width, in px. */
export const PITCH = 42;
export const TUBE = 18;
/** A tube strikes its neighbour this far up from the shorter one's end, as a share of it. */
const CONTACT = 0.92;
/** Gravity in px/s², chosen so the tubes swing about once a second. */
const G = 6000;
/** How much of their closing speed two tubes keep when they meet. */
const RESTITUTION = 0.55;
/** A tube rings at most this often, in steps (0.1 s). */
const RING_GAP = 12;
/** A strike slower than this (px/s at the contact) does not ring. */
const RING_SPEED = 14;
const DAMPING = 0.12;
const LIMIT = 0.42;

export type Tube = {
  /** The line it stands for, as written. */
  text: string;
  /** Length in px. */
  length: number;
  /** Centre of its hanging point, in px from the first tube's. */
  x: number;
  /** Its note in cents from the shortest tube's (always <= 0, two octaves at most), on the scale. */
  detune: number;
  /** The same as a frequency ratio to the shortest tube's note, (shortest / length) squared: what the sound engine takes. */
  ratio: number;
};

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

/** A major pentatonic scale's steps in cents above its root. */
const PENTATONIC = [0, 200, 400, 700, 900];

/**
 * Every note the tubes can be cut to, in cents from the shortest tube's
 * (the scale's root, high), highest first: two octaves down, as far as the
 * lengths reach.
 */
export const NOTES: readonly number[] = [0, -1, -2, -3]
  .flatMap((octave) => PENTATONIC.map((step) => step + 1200 * octave))
  .filter((cents) => cents <= 0 && cents >= -2400)
  .sort((a, b) => b - a);

/**
 * The step of `NOTES` nearest `cents`, at least two steps from `not` (a
 * neighbour's, -1 for none): neighbours knock each other most, so they
 * never sound a second (a step of this scale is a tone or a minor third;
 * two steps are a third or a fourth).
 */
function nearestNote(cents: number, not: number): number {
  let best = -1;
  for (let i = 0; i < NOTES.length; i += 1) {
    if (not >= 0 && Math.abs(i - not) < 2) continue;
    const d = Math.abs((NOTES[i] ?? 0) - cents);
    if (best < 0 || d < Math.abs((NOTES[best] ?? 0) - cents)) best = i;
  }
  return best;
}

/** The tubes for these lines, in their order. */
export function tubes(lines: readonly string[]): Tube[] {
  const counts = lines.map(words);
  const most = Math.max(1, ...counts);
  const least = Math.min(most, ...counts);
  let before = -1;
  return lines.map((text, i) => {
    const count = counts[i] ?? 0;
    const share = most === least ? 1 : (count - least) / (most - least);
    // The length the line asks for, then cut to the nearest note.
    const asked = SHORTEST + (LONGEST - SHORTEST) * share;
    const step = nearestNote(2400 * Math.log2(SHORTEST / asked), before);
    before = step;
    const detune = NOTES[step] ?? 0;
    return {
      text,
      length: SHORTEST * 2 ** (-detune / 2400),
      x: i * PITCH,
      detune,
      ratio: 2 ** (detune / 1200),
    };
  });
}

/** A tube that rang: how hard, and whether a neighbour knocked it (not the visitor). */
export type Ring = { index: number; strength: number; knock: boolean };

export type ChimeState = {
  tubes: Tube[];
  swings: Swing[];
  /** Steps since each tube last rang. */
  since: number[];
};

export function chimeState(list: Tube[]): ChimeState {
  return {
    tubes: list,
    swings: list.map((t) =>
      makeSwing({ omega: Math.sqrt(G / t.length), zeta: DAMPING, limit: LIMIT })
    ),
    since: list.map(() => RING_GAP),
  };
}

/** Strikes tube `index` toward `dir` (+1 right), `strength` 0 to 1. */
export function strike(
  state: ChimeState,
  index: number,
  dir: number,
  strength: number
): Ring | null {
  const swing = state.swings[index];
  if (!swing) return null;
  const s = Math.min(1, Math.max(0.15, strength));
  swing.velocity += Math.sign(dir || 1) * 2 * s;
  if ((state.since[index] ?? 0) < RING_GAP) return null;
  state.since[index] = 0;
  return { index, strength: s, knock: false };
}

/**
 * Stops every tube where it hangs and lets each ring again at once: what a
 * strike leaves behind with motion off, where no step runs to count the
 * gap between two rings.
 */
export function rest(state: ChimeState): void {
  for (const swing of state.swings) swing.velocity = 0;
  state.since.fill(RING_GAP);
}

/**
 * One fixed step: every tube swings, neighbours that meet exchange their
 * speed at the contact (and ring), and a tube that is still snaps to rest.
 * Returns what rang, and whether anything still moves.
 */
export function stepChime(state: ChimeState): {
  rings: Ring[];
  moving: boolean;
} {
  const rings: Ring[] = [];
  const { tubes: list, swings, since } = state;
  for (let i = 0; i < swings.length; i += 1) {
    const swing = swings[i];
    if (swing) stepSwing(swing);
    since[i] = (since[i] ?? 0) + 1;
  }
  for (let i = 0; i + 1 < swings.length; i += 1) {
    const a = swings[i];
    const b = swings[i + 1];
    const ta = list[i];
    const tb = list[i + 1];
    if (!a || !b || !ta || !tb) continue;
    const h = CONTACT * Math.min(ta.length, tb.length);
    const xa = ta.x + h * Math.sin(a.angle);
    const xb = tb.x + h * Math.sin(b.angle);
    const ua = h * a.velocity * Math.cos(a.angle);
    const ub = h * b.velocity * Math.cos(b.angle);
    if (xb - xa >= TUBE || ua - ub <= 0) continue;
    // Equal tubes at the contact: share the momentum, keep some of the closing speed.
    const mean = (ua + ub) / 2;
    const half = (RESTITUTION * (ua - ub)) / 2;
    a.velocity = (mean - half) / h;
    b.velocity = (mean + half) / h;
    const speed = ua - ub;
    if (speed > RING_SPEED) {
      const strength = Math.min(1, speed / 300);
      for (const index of [i, i + 1]) {
        if ((since[index] ?? 0) >= RING_GAP) {
          since[index] = 0;
          rings.push({ index, strength, knock: true });
        }
      }
    }
  }
  let moving = false;
  for (const swing of swings) {
    if (!settle(swing)) moving = true;
  }
  return { rings, moving };
}

/**
 * Every tube whose hanging line the pointer crossed between `x0` and `x1`
 * (px from the first tube), in the order the stroke met them, and which
 * way: one fast move can jump more than one tube.
 */
export function crossed(
  state: ChimeState,
  x0: number,
  x1: number,
  y: number
): { index: number; dir: number }[] {
  if (x0 === x1) return [];
  const lo = Math.min(x0, x1);
  const hi = Math.max(x0, x1);
  const dir = Math.sign(x1 - x0);
  const hits: { index: number; dir: number; x: number }[] = [];
  for (let i = 0; i < state.tubes.length; i += 1) {
    const tube = state.tubes[i];
    const swing = state.swings[i];
    if (!tube || !swing || y < 0 || y > tube.length) continue;
    const x = tube.x + y * Math.sin(swing.angle);
    if (x >= lo && x <= hi) hits.push({ index: i, dir, x });
  }
  return hits
    .sort((a, b) => (a.x - b.x) * dir)
    .map(({ index }) => ({ index, dir }));
}
