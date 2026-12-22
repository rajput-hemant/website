import type { Experience } from "@/lib/data/types";
import { monthIndex } from "@/lib/format";

export type RoleBar = {
  id: string;
  company: string;
  title: string;
  /** Month indexes (year * 12 + month - 1); `end` is exclusive. */
  start: number;
  end: number;
  /** Row on the drawing, 0 at the top; overlapping tenures stack. */
  lane: number;
  current: boolean;
};

export type RolesElevation = {
  bars: RoleBar[];
  lanes: number;
  /** The axis: first month to one past the last. */
  from: number;
  to: number;
  /** Each January on the axis, as its year and month index. */
  years: { year: number; at: number }[];
};

/**
 * Lays the roles on one month axis as an elevation: each role a bar from its
 * start to its end month (the current month for a current role), and roles
 * that overlap stacked in lanes (greedy, earliest start first, so the oldest
 * sits lowest and the chain reads upward in time like the page below it).
 */
export function rolesElevation(
  roles: Pick<
    Experience,
    "id" | "company" | "title" | "startDate" | "endDate"
  >[],
  now: Date
): RolesElevation {
  const nowMonth = monthIndex(now);
  const spans = roles
    .map((role) => ({
      id: role.id,
      company: role.company,
      title: role.title,
      start: monthIndex(role.startDate),
      end: (role.endDate ? monthIndex(role.endDate) : nowMonth) + 1,
      current: !role.endDate,
    }))
    .sort((a, b) => a.start - b.start || b.end - a.end);

  const laneEnds: number[] = [];
  const placed = spans.map((span) => {
    let lane = laneEnds.findIndex((end) => end <= span.start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(span.end);
    } else {
      laneEnds[lane] = span.end;
    }
    return { ...span, lane };
  });
  const lanes = laneEnds.length;
  // Oldest lowest: lane 0 is drawn at the bottom.
  const bars = placed.map((bar) => ({ ...bar, lane: lanes - 1 - bar.lane }));

  const from = Math.min(...spans.map((s) => s.start), nowMonth);
  const to = Math.max(...spans.map((s) => s.end), nowMonth + 1);
  const years: { year: number; at: number }[] = [];
  for (let y = Math.ceil(from / 12); y * 12 < to; y++) {
    years.push({ year: y, at: y * 12 });
  }
  return { bars, lanes, from, to, years };
}
