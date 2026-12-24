import type { Question } from "@/lib/data/types";

/**
 * The path of a note on Ask, drawn as an optical bench: the note is the
 * light, written at the source (the slip), passed through a filter (read
 * by hand), brought to focus by the lens (answered in the same thread)
 * and imaged on the screen (in the open). Positions are plain numbers, 0
 * at the source and `STATIONS - 1` at the screen, so the drag, the keys
 * and the tests read the same values. Also how this page's questions
 * split by the owner's answer, as the thread models it.
 */

export const STATIONS = 4;

/** How far a press must move sideways before it carries the note. */
export const DRAG_SLOP = 8;

const last = STATIONS - 1;

export const clampPos = (pos: number): number =>
  Number.isFinite(pos) ? Math.min(last, Math.max(0, pos)) : 0;

/** The station a note let go at `pos` settles on. */
export const stationNear = (pos: number): number => Math.round(clampPos(pos));

/** A station's place across the bench, 0 to 1: the middle of its quarter. */
export const stationAt = (pos: number): number =>
  (clampPos(pos) + 0.5) / STATIONS;

/**
 * The note's position after a drag of `dx` pixels from `from`, on a bench
 * `width` pixels wide cut into equal quarters.
 */
export function posByDrag(from: number, dx: number, width: number): number {
  if (!(width > 0)) return clampPos(from);
  return clampPos(from + (dx / width) * STATIONS);
}

/** The station under a tap `x` pixels across a bench `width` pixels wide. */
export function stationAtX(x: number, width: number): number {
  if (!(width > 0) || !Number.isFinite(x)) return 0;
  return Math.min(last, Math.max(0, Math.floor((x / width) * STATIONS)));
}

/** The station Home or End goes to; null for any other key (the radios answer the arrows). */
export function stationByKey(key: string): number | null {
  if (key === "Home") return 0;
  if (key === "End") return last;
  return null;
}

/** Whether the owner has answered a thread: a published reply by the owner under it. */
export const isAnswered = (thread: Pick<Question, "replies">): boolean =>
  thread.replies.some((reply) => reply.by === "owner");

export type NoteTally = {
  /** Questions in the open, every page. */
  total: number;
  /** How many this page carries (the latest). */
  shown: number;
  answered: number;
};

export function tallyNotes(
  items: readonly Pick<Question, "replies">[],
  total: number
): NoteTally {
  return {
    total: Math.max(total, items.length),
    shown: items.length,
    answered: items.filter(isAnswered).length,
  };
}

const questions = (n: number) => `${n} ${n === 1 ? "question" : "questions"}`;

/** The lens's line: how many of the latest questions have their answer. */
export function sayAnswered(tally: NoteTally): string {
  if (tally.shown === 0) return "None asked yet, so none answered.";
  const of =
    tally.shown === tally.total
      ? `of the ${questions(tally.shown)}`
      : `of the latest ${questions(tally.shown)}`;
  return `${tally.answered} ${of} answered so far.`;
}

/** The screen's line: what is in the open. */
export function sayOpen(tally: NoteTally): string {
  if (tally.total === 0) {
    return "Nothing in the open yet. The first could be yours.";
  }
  return `${questions(tally.total)} in the open.`;
}

/** The source's line: the draft on the slip against the form's limits. */
export function sayDraft(length: number, min: number, max: number): string {
  if (length <= 0) return "Nothing on the slip yet.";
  if (length < min)
    return `${length} on the slip; ${min - length} more to send.`;
  if (length > max) return `${length} on the slip; ${length - max} over.`;
  return `${length} on the slip; ready to send.`;
}
