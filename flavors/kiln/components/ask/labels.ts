/** "Enquiry 014": a thread's number in the studio's enquiry book, counted from the first ever sent. */
export const enquiryLabel = (n: number) =>
  `Enquiry ${String(Math.max(1, n)).padStart(3, "0")}`;

export { visitorName } from "@/lib/ask/format";
