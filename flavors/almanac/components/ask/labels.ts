/** "Letter No. 014": a thread's number in the correspondence, counted from the first ever sent. */
export const letterLabel = (n: number) =>
  `Letter No. ${String(Math.max(1, n)).padStart(3, "0")}`;

export const visitorName = (authorName?: string) => authorName ?? "Anonymous";
