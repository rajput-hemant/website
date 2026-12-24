import type { Experience } from "@/lib/data/types";
import { monthIndex, parseIsoDate } from "@/lib/format";

/** One role as a bar on the career line: where it starts and how long it runs, 0 to 1 of the axis. */
export type Bar = {
  id: string;
  company: string;
  title: string;
  left: number;
  width: number;
  /** 0 is the top lane; overlapping roles take the next free one. */
  lane: number;
  current: boolean;
};

export type CareerLine = {
  bars: Bar[];
  lanes: number;
  /** A year label at each January that falls on the axis. */
  ticks: { year: number; at: number }[];
  firstYear: number;
  /** Whole years from the first role to `now`. */
  years: number;
  /** The axis's first month, as a month index (`year * 12 + month - 1`). */
  first: number;
  /** How many months the axis runs. */
  months: number;
};

/**
 * The roles laid on one month axis, packed into as few lanes as their
 * overlaps allow. Pure: `now` is passed in, so a build-time date never ends
 * an ongoing role early.
 */
export function careerLine(
  roles: readonly Experience[],
  now: Date
): CareerLine {
  if (roles.length === 0) {
    return {
      bars: [],
      lanes: 0,
      ticks: [],
      firstYear: now.getFullYear(),
      years: 0,
      first: monthIndex(now),
      months: 0,
    };
  }
  const today = monthIndex(now);
  const spans = roles.map((role) => ({
    role,
    from: monthIndex(role.startDate),
    to: Math.max(
      monthIndex(role.startDate) + 1,
      role.endDate === undefined ? today + 1 : monthIndex(role.endDate) + 1
    ),
  }));
  const first = Math.min(...spans.map((span) => span.from));
  const last = Math.max(...spans.map((span) => span.to));
  const length = Math.max(1, last - first);

  const laneEnds: number[] = [];
  const bars: Bar[] = [...spans]
    .sort((a, b) => a.from - b.from || b.to - a.to)
    .map(({ role, from, to }) => {
      let lane = laneEnds.findIndex((end) => end <= from);
      if (lane === -1) lane = laneEnds.length;
      laneEnds[lane] = to;
      return {
        id: role.id,
        company: role.company,
        title: role.title,
        left: (from - first) / length,
        width: (to - from) / length,
        lane,
        current: role.endDate === undefined,
      };
    });

  const firstYear = Math.floor(first / 12);
  const lastYear = Math.floor((last - 1) / 12);
  const ticks: CareerLine["ticks"] = [];
  for (let year = firstYear + 1; year <= lastYear; year++) {
    ticks.push({ year, at: (year * 12 - first) / length });
  }
  return {
    bars,
    lanes: laneEnds.length,
    ticks,
    firstYear,
    years: Math.floor(length / 12),
    first,
    months: length,
  };
}

/** The roles' first and last year as a label: "2019 to now", or a single year. */
export function careerRange(line: CareerLine, now: Date): string {
  if (line.bars.length === 0) return "";
  const end = now.getFullYear();
  return line.firstYear === end ? String(end) : `${line.firstYear} to ${end}`;
}

/** "2021 to now": the years a role spans, for a row's margin. */
export function roleYears(
  role: Pick<Experience, "startDate" | "endDate">
): string {
  const from = parseIsoDate(role.startDate).year;
  if (role.endDate === undefined) return `${from} to now`;
  const to = parseIsoDate(role.endDate).year;
  return from === to ? String(from) : `${from} to ${to}`;
}
