/** "Letter 014": a thread's number in the correspondence, counted from the first ever sent. */
export const requestLabel = (n: number) =>
  `Letter ${String(Math.max(1, n)).padStart(3, "0")}`;
