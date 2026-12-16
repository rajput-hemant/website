/** "Letter 014": a thread's number in the correspondence file, counted from the first ever sent. */
export const letterLabel = (n: number) =>
  `Letter ${String(Math.max(1, n)).padStart(3, "0")}`;

export const visitorName = (authorName?: string) => authorName ?? "Anonymous";
