"use client";

import { nowAt } from "@/flavors/mission/lib/flight";
import { useToday } from "@/flavors/mission/lib/today";

import type { IsoDate } from "@/lib/data/types";
import { formatTenure } from "@/lib/format";

/**
 * Readings that count to today. The page prints the build's reading; after
 * hydration these read the real day (same words, so no layout moves).
 */

/** How long a role still in flight has run: `2 yrs 3 mos`. */
export function LiveTenure({
  start,
  initial,
}: {
  start: IsoDate;
  /** The build's reading, for the HTML. */
  initial: string;
}) {
  const today = useToday();
  return <>{today ? formatTenure(start, today) : initial}</>;
}

/** The inclination of the orbit still in flight: whole months served x 4. */
export function LiveInclination({
  t0,
  a,
  initial,
}: {
  t0: number;
  a: number;
  initial: number;
}) {
  const today = useToday();
  if (!today) return <>{initial}°</>;
  const now = nowAt(t0, today);
  return <>{Math.round(Math.max(0, now - a)) * 4}°</>;
}
