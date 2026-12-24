/**
 * The pigeonholes on the mail desk (Ask): the letters sorted the way the
 * code already models them. Blank coupons first, then the reader's own
 * letters waiting to be read (kept in this browser), then the letters that
 * are public and wait for the owner's reply, then the answered ones. Pure,
 * so the tests read it with fixture letters.
 */

import { excerpt } from "@/lib/ask/format";
import type { Question } from "@/lib/data/types";

export type HoleKey = "coupons" | "unread" | "awaiting" | "answered";

/** The holes, left to right, in the order a letter passes them. */
export const HOLES: readonly HoleKey[] = [
  "coupons",
  "unread",
  "awaiting",
  "answered",
];

/** How many envelopes a hole draws standing in it; the readout lists the rest. */
export const ENVELOPES_DRAWN = 6;

/** How many letters a hole's readout names before it points to the mailbag. */
export const LETTERS_LISTED = 4;

/** How far a press must travel sideways before it sweeps across the holes. */
export const DRAG_SLOP = 8;

/** Whether the owner has answered a thread: a published reply of theirs under it. */
export const isAnswered = (thread: Pick<Question, "replies">): boolean =>
  thread.replies.some((reply) => reply.by === "owner");

export type FiledLetter = {
  slug: string;
  /** Its number among the letters, as the mailbag counts it. */
  number: number;
  /** The opening words, one short line. */
  opening: string;
};

export type Sorted = {
  awaiting: FiledLetter[];
  answered: FiledLetter[];
  /** Letters in all, every page. */
  total: number;
  /** How many the desk holds (the latest page). */
  shown: number;
};

/**
 * The latest letters split between the two public holes, numbered as the
 * mailbag numbers them: counting down from `total`, newest first.
 */
export function sortLetters(
  items: readonly Pick<Question, "slug" | "body" | "replies">[],
  total: number
): Sorted {
  const all = Math.max(total, items.length);
  const awaiting: FiledLetter[] = [];
  const answered: FiledLetter[] = [];
  items.forEach((item, i) => {
    const letter = {
      slug: item.slug,
      number: all - i,
      opening: excerpt(item.body, 56),
    };
    (isAnswered(item) ? answered : awaiting).push(letter);
  });
  return { awaiting, answered, total: all, shown: items.length };
}

/** How many envelopes stand drawn in a hole holding `n` letters. */
export const envelopesFor = (n: number): number =>
  Number.isFinite(n)
    ? Math.min(ENVELOPES_DRAWN, Math.max(0, Math.floor(n)))
    : 0;

/** The hole Home or End picks; null for any other key (the radios take the arrows). */
export function holeByKey(key: string): number | null {
  if (key === "Home") return 0;
  if (key === "End") return HOLES.length - 1;
  return null;
}

/** A hole's count as its tag prints it: two figures. */
export const tagCount = (n: number): string =>
  String(Math.max(0, Math.floor(n))).padStart(2, "0");

const letters = (n: number) => `${n} ${n === 1 ? "letter" : "letters"}`;

/** What a hole's count says to a screen reader. */
export const sayCount = (n: number): string => (n === 0 ? "empty" : letters(n));

/** The line under a public hole's list: how much more is in the mailbag, never a figure the data lacks. */
export function sayMore(
  listed: number,
  held: number,
  sorted: Sorted
): string | null {
  const more = held - listed;
  if (more > 0) return `And ${letters(more)} more in the mailbag below.`;
  if (sorted.total > sorted.shown && held > 0) {
    return `Sorted from the latest ${sorted.shown} of ${sorted.total}.`;
  }
  return null;
}
