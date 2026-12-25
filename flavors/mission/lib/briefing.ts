/**
 * Which briefing the reading line is in: the last one whose top has passed
 * the line, or null above the first (the plot then rests on today).
 * `tops` are the briefings' tops in viewport px, in page order; a missing
 * one (null) is skipped.
 */
export function briefingAt(
  tops: readonly (number | null)[],
  line: number
): number | null {
  let at: number | null = null;
  tops.forEach((top, i) => {
    if (top !== null && top <= line) at = i;
  });
  return at;
}
