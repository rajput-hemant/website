/** "Entry 014": a thread's number in the visitor book, counted from the first ever written. */
export const entryLabel = (n: number) =>
  `Entry ${String(Math.max(1, n)).padStart(3, "0")}`;

export const visitorName = (authorName?: string) => authorName ?? "Anonymous";
