/**
 * The counter's test panel on Ask: two meters on a transformer's front.
 * The load meter reads the letter on the order pad against the pad's own
 * limits; the spike meter reads how many of the letters on the spike have
 * an answer. Pure, so the needles' angles are tested without a page.
 */
import type { Question } from "@/lib/data/types";

/** A needle's sweep, degrees either side of upright. */
export const SWEEP = 50;

/** The needle's angle for a reading of 0 to 1, clamped: -50 at rest, +50 full scale. */
export const needleAngle = (reading: number) =>
  -SWEEP + 2 * SWEEP * Math.min(1, Math.max(0, reading));

export type Load = "empty" | "short" | "ready" | "over";

/** What the load lamp says for a letter of `length` characters. */
export function loadOf(length: number, min: number, max: number): Load {
  if (length <= 0) return "empty";
  if (length < min) return "short";
  if (length > max) return "over";
  return "ready";
}

export const loadWords: Record<Load, string> = {
  empty: "No load",
  short: "Too short to send",
  ready: "Ready to send",
  over: "Over the pad's limit",
};

/** Letters with at least one reply from the owner. */
export function answered(threads: readonly Question[]): number {
  return threads.filter((t) =>
    t.replies.some((r) => r.by === "owner" && r.status === "published")
  ).length;
}

/** "3 of 5 answered", or that the spike is empty. */
export function spikeLine(done: number, total: number): string {
  if (total <= 0) return "Nothing on the spike yet";
  return `${done} of ${total} answered`;
}
