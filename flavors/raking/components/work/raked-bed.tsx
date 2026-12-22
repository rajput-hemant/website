import { cn, cssVars } from "@/flavors/raking/lib/utils";

import type { Experience } from "@/lib/data/types";
import { formatTenure, monthIndex } from "@/lib/format";

const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

/**
 * The years as a bed of gravel, raked one groove per role: time runs left
 * to right, each role is three tines drawn from the month it began to the
 * month it ended, with a stone set where it stopped (red while it runs).
 * Each groove links to the role in full below.
 */
export function RakedBed({
  roles,
  today,
  className,
}: {
  roles: readonly Experience[];
  today: Date;
  className?: string;
}) {
  const now = monthIndex(today);
  const rows = roles.map((role) => {
    const start = monthIndex(role.startDate);
    const end = role.endDate ? monthIndex(role.endDate) : now;
    return { role, start, end: Math.max(start + 1, end) };
  });
  if (rows.length === 0) return null;
  const first = Math.min(...rows.map((r) => r.start));
  const last = Math.max(now, ...rows.map((r) => r.end));
  const span = Math.max(1, last - first);
  const at = (month: number) => (month - first) / span;
  const firstYear = Math.floor(first / 12);
  const lastYear = Math.floor(last / 12);
  const years: number[] = [];
  for (let y = firstYear + 1; y <= lastYear; y++) years.push(y);

  return (
    <div className={cn("rl-bed", className)}>
      <div aria-hidden className="rl-bed-years">
        {years.map((year) => (
          <span
            key={year}
            className="rl-bed-year figures"
            style={cssVars({ "--x": pct(at(year * 12)) })}
          >
            {year}
          </span>
        ))}
      </div>
      <ol className="rl-bed-rows">
        {rows.map(({ role, start, end }) => {
          const running = !role.endDate;
          return (
            <li
              key={role.id}
              className="rl-bed-row"
              style={cssVars({
                "--from": pct(at(start)),
                "--to": pct(at(end)),
              })}
            >
              <a href={`#${role.id}`} className="rl-bed-link">
                <span className="rl-bed-label">
                  <span className="font-display text-[1.0625rem]">
                    {role.company}
                  </span>
                  <span className="text-sm text-soft">
                    {" "}
                    {formatTenure(role.startDate, role.endDate ?? today)}
                    {running ? ", running" : ""}
                  </span>
                </span>
                <span aria-hidden className="rl-bed-groove" />
                <span
                  aria-hidden
                  className="rl-bed-stone"
                  data-running={running ? "" : undefined}
                />
              </a>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
