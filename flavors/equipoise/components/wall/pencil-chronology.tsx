import { spans } from "@/flavors/equipoise/lib/span";
import { cn, cssVars } from "@/flavors/equipoise/lib/utils";

import type { Experience } from "@/lib/data/types";
import { formatTenure, monthIndex } from "@/lib/format";

/**
 * The career sketched in pencil on a sheet pinned beside the CV: a year
 * rule across the top, and every role a pencilled bar on that one scale,
 * hatched where it is still running, its company written above it.
 */
export function PencilChronology({
  roles,
  today,
  className,
}: {
  roles: readonly Experience[];
  today: Date;
  className?: string;
}) {
  const now = monthIndex(today);
  const { rows, years } = spans(
    roles.map((role) => ({
      start: monthIndex(role.startDate),
      end: role.endDate ? monthIndex(role.endDate) : null,
    })),
    now
  );
  if (roles.length === 0) return null;
  return (
    <div className={cn("eq-pencil-chrono", className)}>
      <div aria-hidden className="eq-pencil-years">
        {years.map((y) => (
          <span
            key={y.year}
            className="figures"
            style={cssVars({ "--at": `${y.at * 100}%` })}
          >
            {y.year}
          </span>
        ))}
      </div>
      <ol>
        {roles.map((role, i) => {
          const row = rows[i];
          if (!row) return null;
          return (
            <li
              key={role.id}
              style={cssVars({
                "--from": `${row.from * 100}%`,
                "--to": `${row.to * 100}%`,
              })}
              data-running={role.endDate ? undefined : ""}
            >
              <span className="eq-pencil-name caption">
                {role.company}
                <span className="sr-only">
                  , {role.title},{" "}
                  {formatTenure(role.startDate, role.endDate ?? today)}
                  {role.endDate ? "" : ", current"}
                </span>
              </span>
              <span aria-hidden className="eq-pencil-bar" />
            </li>
          );
        })}
      </ol>
    </div>
  );
}
