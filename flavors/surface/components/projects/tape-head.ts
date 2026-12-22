/** Where each take starts on the tape, in seconds: the running sum of the ones before it. */
export function takeStarts(seconds: readonly number[]): number[] {
  return seconds.map((_, i) =>
    seconds.slice(0, i).reduce((sum, s) => sum + s, 0)
  );
}

/** The take that holds `seconds` on the tape (the last one at or past its end). */
export function takeAt(starts: readonly number[], seconds: number): number {
  let i = 0;
  while (i + 1 < starts.length && (starts[i + 1] ?? Infinity) <= seconds) i++;
  return i;
}
