/**
 * Tonight's bill on Experience: any month of the season, and the
 * engagements that were playing in it. Months are month indexes
 * (`year * 12 + month - 1`) on the career line's own axis, so the scrub,
 * the bars and the tests read the same numbers. Built only from the roles'
 * own dates.
 */

import type { Experience } from "@/lib/data/types";
import { formatMonthYear, formatTenure, monthIndex } from "@/lib/format";

/** A role as the bill needs it: who, what part, and the months it ran. */
export type Billing = {
  id: string;
  company: string;
  title: string;
  startDate: string;
  /** First month on the bill. */
  from: number;
  /** The month after the last on the bill. */
  to: number;
  current: boolean;
};

/** The roles as billings, with an ongoing one running through `now`'s month (as the career line has it). */
export function billings(roles: readonly Experience[], now: Date): Billing[] {
  const today = monthIndex(now);
  return roles.map((role) => {
    const from = monthIndex(role.startDate);
    return {
      id: role.id,
      company: role.company,
      title: role.title,
      startDate: role.startDate,
      from,
      to: Math.max(
        from + 1,
        role.endDate === undefined ? today + 1 : monthIndex(role.endDate) + 1
      ),
      current: role.endDate === undefined,
    };
  });
}

/** The roles on the bill in `month`, the latest to open first. */
export function billAt(list: readonly Billing[], month: number): Billing[] {
  return list
    .filter((b) => b.from <= month && month < b.to)
    .sort((a, b) => b.from - a.from);
}

/**
 * One month for each different company on the bill across the axis (the one
 * that says the most), so the board can be sized to the tallest of them.
 */
export function distinctBills(
  list: readonly Billing[],
  first: number,
  months: number
): number[] {
  const best = new Map<string, { month: number; length: number }>();
  for (let month = first; month < first + months; month++) {
    const on = billAt(list, month);
    const key = on.map((b) => b.id).join(" ");
    const length = on.reduce((n, b) => n + runIn(b, month).length, 0);
    const held = best.get(key);
    if (!held || length > held.length) best.set(key, { month, length });
  }
  return [...best.values()].map((b) => b.month);
}

/** A month index as an ISO date on its first day. */
export function monthIso(month: number): string {
  const year = Math.floor(month / 12);
  const m = month - year * 12 + 1;
  return `${year}-${String(m).padStart(2, "0")}-01`;
}

/** "March 2023". */
export const monthLabel = (month: number): string =>
  formatMonthYear(monthIso(month));

/** How long a billing had run by `month`, counting that month: "1 yr 4 mos in", or "its first month". */
export function runIn(b: Billing, month: number): string {
  if (month <= b.from) return "its first month";
  return `${formatTenure(b.startDate, monthIso(month))} in`;
}

/** The month a share (0 to 1) across an axis of `months` months falls in, from the axis's `first` month. */
export function monthAtShare(
  share: number,
  first: number,
  months: number
): number {
  if (!(months > 0)) return first;
  const s = Number.isFinite(share) ? Math.min(1, Math.max(0, share)) : 0;
  return first + Math.min(months - 1, Math.floor(s * months));
}

/** What the scrub says for a month: the date and who is on the bill. */
export function sayBill(list: readonly Billing[], month: number): string {
  const on = billAt(list, month);
  const when = monthLabel(month);
  if (on.length === 0) return `${when}: no engagement on the bill`;
  return `${when}: ${on.map((b) => `${b.company}, ${b.title}`).join("; ")}`;
}
