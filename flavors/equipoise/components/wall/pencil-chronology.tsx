import { Plumb } from "@/flavors/equipoise/components/objects/plumb";
import { spans } from "@/flavors/equipoise/lib/span";
import { cssVars } from "@/flavors/equipoise/lib/utils";

import type { Experience } from "@/lib/data/types";
import { formatTenure, monthIndex } from "@/lib/format";

/**
 * The career sketched in pencil on a sheet pinned beside the CV: a year
 * rule across the top, and every role a pencilled bar on that one scale,
 * hatched where it is still running, its company written above it, and a
 * plumb line hung over it (`Plumb`) that says which roles ran together.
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
  const months = roles.map((role) => ({
    start: monthIndex(role.startDate),
    end: role.endDate ? monthIndex(role.endDate) : null,
  }));
  const { rows, years, first } = spans(months, now);
  if (roles.length === 0) return null;
  return (
    <Plumb
      roles={roles.map((role, i) => ({
        company: role.company,
        start: months[i]?.start ?? now,
        end: months[i]?.end ?? null,
      }))}
      first={first}
      now={now}
      className={className}
    >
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
    </Plumb>
  );
}
