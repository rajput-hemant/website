import Link from "next/link";
import { hangPlan } from "@/flavors/enfilade/lib/gallery";

import type { Experience } from "@/lib/data/types";
import { formatMonthYear } from "@/lib/format";

const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

/**
 * The chronology strip a biography wall carries at dado height: one rail
 * of years, each role a bar laid on its own lane, the current one in
 * bronze. On a phone the strip keeps its scale and scrolls sideways inside
 * itself; the page never does.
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
  return (
    <div className="[scrollbar-width:thin] overflow-x-auto overscroll-x-contain">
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
            <span className="absolute bottom-0 left-1.5 smallcaps">{year}</span>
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
  );
}
