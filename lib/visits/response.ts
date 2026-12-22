import { isRecord } from "@/lib/guards";

/** The body of every successful `/api/visits` response. Client-safe. */
export type VisitsResponse = { visitors: number };

export function parseVisitsResponse(value: unknown): VisitsResponse | null {
  if (!isRecord(value)) return null;
  const { visitors } = value;
  return typeof visitors === "number" &&
    Number.isSafeInteger(visitors) &&
    visitors >= 0
    ? { visitors }
    : null;
}
