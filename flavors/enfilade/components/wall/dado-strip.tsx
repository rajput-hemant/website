import Link from "next/link";
import { hangPlan } from "@/flavors/enfilade/lib/gallery";

import type { Experience } from "@/lib/data/types";
import { formatMonthYear } from "@/lib/format";

const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

/**
 * The chronology strip a biography wall carries at dado height: one rail
 * of years, each role a bar laid on its own lane, the current one in
 * bronze. On a phone the rail turns upright: the same roles, newest at
 * the top, each a bar as long as its share of the years, so nothing is cut
 * at the edge of the screen and nothing scrolls sideways.
 */
export function DadoStrip({
  experience,
}: {
  experience: readonly Experience[];
}) {
  const { rows, years } = hangPlan(experience, new Date());
  if (rows.length === 0) return null;
  // Oldest at the bottom, as a strip is read upward from the skirting.
  const lanes = [...rows].reverse();
  const newest = [...rows].sort((a, b) => b.from - a.from);
  return (
    <>
      <ol aria-label="Chronology" className="grid gap-4 sm:hidden">
        {newest.map(({ role, from, to, current }) => (
          <li key={role.id}>
            <Link
              href={`/work#${role.id}`}
              data-current={current ? "" : undefined}
              className="group grid min-h-11 gap-1.5"
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-medium group-data-current:text-patina">
                  {role.company}
                </span>
                <span className="smallcaps">
                  {role.startDate.slice(0, 4)}
                  {" to "}
                  {role.endDate ? role.endDate.slice(0, 4) : "now"}
                </span>
              </span>
              <span aria-hidden className="relative block h-[3px] bg-line">
                <span
                  className="absolute inset-y-0 bg-ink/70 group-data-current:bg-patina"
                  style={{
                    left: pct(from),
                    width: pct(Math.max(0.02, to - from)),
                  }}
                />
              </span>
              <span className="sr-only">
                , {role.title}, {formatMonthYear(role.startDate)} to{" "}
                {role.endDate ? formatMonthYear(role.endDate) : "now"}
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <div className="[scrollbar-width:thin] overflow-x-auto overscroll-x-contain max-sm:hidden">
        <ol
          aria-label="Chronology"
          className="relative min-w-[44rem] pt-1 pb-8"
          style={{ height: `${lanes.length * 2.75 + 3}rem` }}
        >
          {years.map(({ year, at }) => (
            <li
              key={year}
              aria-hidden
              style={{ left: pct(at) }}
              className="absolute inset-y-0 border-l border-line"
            >
              <span className="absolute bottom-0 left-1.5 smallcaps">
                {year}
              </span>
            </li>
          ))}
          {lanes.map(({ role, from, to, current }, i) => (
            <li
              key={role.id}
              style={{
                left: pct(from),
                width: pct(Math.max(0.02, to - from)),
                bottom: `${i * 2.75 + 2.25}rem`,
              }}
              className="absolute"
            >
              <Link
                href={`/work#${role.id}`}
                data-current={current ? "" : undefined}
                className="group block min-h-11 border-t-[3px] border-ink/70 pt-1 data-current:border-patina fine:hover:border-patina"
              >
                <span className="block truncate text-sm font-medium transition-colors duration-(--duration-ui) fine:group-hover:text-patina">
                  {role.company}
                </span>
                <span className="sr-only">
                  , {role.title}, {formatMonthYear(role.startDate)} to{" "}
                  {role.endDate ? formatMonthYear(role.endDate) : "now"}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
