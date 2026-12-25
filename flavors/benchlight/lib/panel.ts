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

/** How much the load meter's scale stretches its first characters. */
const LOG_KNEE = 40;

/**
 * The load meter's reading for a letter of `length`, on a logarithmic
 * scale, as a meter for a wide range is drawn: the first hundred
 * characters cross over a third of the dial, the last nine hundred the rest,
 * so the needle answers while a normal question is written.
 */
export function loadReading(length: number, max: number): number {
  if (max <= 0) return 0;
  const k = Math.log1p(Math.max(0, length) / LOG_KNEE);
  return Math.min(1, k / Math.log1p(max / LOG_KNEE));
}

/**
 * The line from the order pad to the counter: off until a letter is sent,
 * up while it goes, then held (read by hand first) or up on the spike, as
 * the site's answer to the send says.
 */
export type Line = "off" | "sending" | "held" | "up";

/** Where the line meter's needle stands for each state. */
export const lineReading: Record<Line, number> = {
  off: 0,
  sending: 1,
  held: 0.5,
  up: 1,
};

export const lineWords: Record<Line, string> = {
  off: "Off: nothing sent from this pad yet",
  sending: "Sending to the counter",
  held: "Held at the counter, to be read by hand before it goes up",
  up: "Up on the spike",
};

/** What the load line says beyond the lamp's word, without the pad's own count. */
export function loadHint(load: Load, length: number, min: number, max: number) {
  switch (load) {
    case "empty":
      return `Least ${min} characters, most ${max}.`;
    case "short": {
      const more = min - length;
      return `${more} more ${more === 1 ? "character" : "characters"} to send.`;
    }
    case "over":
      return `${length - max} over.`;
    default:
      return "Send throws the line.";
  }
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
