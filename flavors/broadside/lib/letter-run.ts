/**
 * The run of a letter on Ask: a slip carried along a press bed through the
 * letters page's three steps (you write, I read it, it goes up). Positions
 * are plain numbers, 0 at the first step and `STEPS - 1` at the last, so
 * the drag, the keys and the tests read the same values. Also how the
 * letters on the page split by the owner's answer, as the thread models it.
 */

import type { Question } from "@/lib/data/types";

/** The letters page's steps, one station each on the bed. */
export const STEPS = 3;

/** How far a finger or a mouse must move sideways before it carries the slip. */
export const DRAG_SLOP = 8;

const last = STEPS - 1;

export const clampPos = (pos: number): number =>
  Number.isFinite(pos) ? Math.min(last, Math.max(0, pos)) : 0;

/** The station a slip left at `pos` settles on. */
export const stationNear = (pos: number): number => Math.round(clampPos(pos));

/**
 * The slip's position after a drag of `dx` pixels from `from`, along a run
 * of `travel` pixels from the first station to the last.
 */
export function posByDrag(from: number, dx: number, travel: number): number {
  if (!(travel > 0)) return clampPos(from);
  return clampPos(from + (dx / travel) * last);
}

/** The station under a tap `x` pixels across a bed `width` pixels wide: the bed is cut in equal thirds. */
export function stationAtX(x: number, width: number): number {
  if (!(width > 0) || !Number.isFinite(x)) return 0;
  return Math.min(last, Math.max(0, Math.floor((x / width) * STEPS)));
}

/** The station Home or End moves to; null for any other key (the radios answer the arrows themselves). */
export function stationByKey(key: string): number | null {
  if (key === "Home") return 0;
  if (key === "End") return last;
  return null;
}

/** Whether the owner has answered a thread: a published reply by the owner under it. */
export const isAnswered = (thread: Pick<Question, "replies">): boolean =>
  thread.replies.some((reply) => reply.by === "owner");

export type LetterTally = {
  /** Letters on the sheet in all, every page. */
  total: number;
  /** How many of them this page carries (the latest). */
  shown: number;
  answered: number;
  awaiting: number;
};

/** How the letters on this page split between answered and awaiting an answer. */
export function tallyLetters(
  items: readonly Pick<Question, "replies">[],
  total: number
): LetterTally {
  const answered = items.filter(isAnswered).length;
  return {
    total: Math.max(total, items.length),
    shown: items.length,
    answered,
    awaiting: items.length - answered,
  };
}

const letters = (n: number) => `${n} ${n === 1 ? "letter" : "letters"}`;

/** The last station's line about the sheet, from the tally; never a figure the data does not hold. */
export function sayTally(tally: LetterTally): string {
  if (tally.total === 0) {
    return "No letters on the sheet yet. The first could be yours.";
  }
  const split = `${tally.answered} answered, ${tally.awaiting} awaiting an answer`;
  if (tally.shown === tally.total) {
    return `${letters(tally.total)} on the sheet: ${split}.`;
  }
  return `${letters(tally.total)} on the sheet. Of the latest ${tally.shown}: ${split}.`;
}
