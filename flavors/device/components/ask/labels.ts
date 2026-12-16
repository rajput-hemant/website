/** "Ticket 014": a thread's number in the support log, counted from the first ever filed. */
export const ticketLabel = (n: number) =>
  `Ticket ${String(Math.max(1, n)).padStart(3, "0")}`;

export const visitorName = (authorName?: string) => authorName ?? "Anonymous";
