/**
 * The letter book's pendulum balance, as Victorian offices weighed their
 * post: a letter on the pan lifts a weighted pendulum up a quadrant until
 * the two balance. The pan's load against the bob's gives tan(angle) =
 * load / BALANCE_WORDS, so the scale is open at the bottom and closes up
 * toward the top. A letter is weighed in its words, with the answers set
 * beneath it. Pure; the page and the tests read it.
 */

/** The load (words) that holds the pendulum at 45 degrees. */
export const BALANCE_WORDS = 100;
/** The quadrant's stop, degrees from hanging plumb. */
export const STOP_DEG = 80;
/** How long the pendulum rings before it stands, seconds. */
export const RING_SECONDS = 2.6;
/** The divisions engraved on the quadrant, in words. */
export const DIVISIONS: readonly number[] = [0, 25, 50, 100, 200, 500];

/** Words in a text: runs of letters or digits, apostrophes kept inside. */
export function wordsIn(text: string): number {
  return text.match(/[\p{L}\p{N}]+(?:['\u2019][\p{L}\p{N}]+)*/gu)?.length ?? 0;
}

/** A letter's weight: its own words and those of the answers beneath it. */
export function letterWords(body: string, replies: readonly string[]): number {
  return replies.reduce((sum, r) => sum + wordsIn(r), wordsIn(body));
}

/** The pendulum's angle from plumb for a load, degrees, up to the stop. */
export function balanceAngle(words: number): number {
  const w = Math.max(0, Number.isFinite(words) ? words : 0);
  return Math.min(STOP_DEG, (Math.atan(w / BALANCE_WORDS) * 180) / Math.PI);
}

export type RingKey = { offset: number; deg: number };

/**
 * The pendulum let go at `from` degrees coming to stand at `to`: a damped
 * swing about the new reading, as keyframes, `fps` a second. It never
 * swings below plumb or past the stop, and the last key is exactly `to`.
 */
export function ringKeys(
  from: number,
  to: number,
  seconds = RING_SECONDS,
  fps = 30
): RingKey[] {
  const n = Math.max(2, Math.round(seconds * fps));
  const w = (2 * Math.PI) / 0.9;
  const decay = seconds / 5;
  const keys: RingKey[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * seconds;
    const deg = to + (from - to) * Math.exp(-t / decay) * Math.cos(w * t);
    keys.push({
      offset: i / n,
      deg:
        i === n
          ? to
          : Math.round(Math.min(STOP_DEG, Math.max(0, deg)) * 100) / 100,
    });
  }
  return keys;
}

/** How far the pan sinks (drawing units) for an angle: the arm's drop. */
export function panDrop(deg: number, arm: number): number {
  return Math.sin((deg * Math.PI) / 180) * arm;
}

/** "214 words", "1 word", "no words". */
export function wordsText(words: number): string {
  if (words === 0) return "no words";
  return `${words} ${words === 1 ? "word" : "words"}`;
}
