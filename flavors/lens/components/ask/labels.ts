/** "Question 014": a thread's number in the correspondence, counted from the first ever sent. */
export const questionLabel = (n: number) =>
  `Question ${String(Math.max(1, n)).padStart(3, "0")}`;
