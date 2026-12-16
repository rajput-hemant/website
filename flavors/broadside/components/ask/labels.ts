/** "Question Nº 014": a thread's number on the sheet, counted from the first ever sent. */
export const requestLabel = (n: number) =>
  `Question Nº ${String(Math.max(1, n)).padStart(3, "0")}`;

export const visitorName = (authorName?: string) => authorName ?? "Anonymous";
