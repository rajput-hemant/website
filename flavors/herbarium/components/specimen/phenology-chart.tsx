import { cn } from "@/flavors/herbarium/lib/utils";

import type { Experience } from "@/lib/data/types";
import { formatDateRange, monthIndex } from "@/lib/format";

/**
 * The field record as a flora's phenology chart: one row per role, a bar
 * for the months it ran, set against the years. The role still running is
 * drawn in the stamp's violet and left open at its end, like a flowering
 * period that has not closed. A table underneath carries the same facts for
 * assistive tech; the chart itself is hidden from it.
 */
export function PhenologyChart({
  roles,
  today,
  hrefFor,
  className,
}: {
  /** Newest first, as the data layer returns them. */
  roles: readonly Experience[];
  today: Date;
  hrefFor?: (role: Experience) => string;
  className?: string;
}) {
  const end = monthIndex(today);
  const first = Math.min(end, ...roles.map((r) => monthIndex(r.startDate)));
  const startYear = Math.floor(first / 12);
  const endYear = Math.floor(end / 12) + 1;
  const from = startYear * 12;
  const span = endYear * 12 - from;
  const years = Array.from(
    { length: endYear - startYear },
    (_, i) => startYear + i
  );
  const at = (m: number) => `${((m - from) / span) * 100}%`;
  const rows = [...roles].reverse();

  return (
    <div className={className}>
      <div
        aria-hidden
        className="grid grid-cols-[minmax(0,1fr)] gap-y-0 md:grid-cols-[14rem_minmax(0,1fr)]"
      >
        <div className="max-md:hidden" />
        <div className="relative h-7 border-b border-line-strong">
          {years.map((year, i) => (
            <span
              key={year}
              className={cn(
                "absolute bottom-1.5 label figures",
                i % 2 === 1 && "max-sm:hidden"
              )}
              style={{ left: at(year * 12) }}
            >
              <span className="pl-1.5">{year}</span>
            </span>
          ))}
        </div>
        {rows.map((role) => {
          const s = monthIndex(role.startDate);
          const e = role.endDate ? monthIndex(role.endDate) + 1 : end + 1;
          const open = !role.endDate;
          const label = (
            <>
              <span className="block text-[1.0625rem] leading-tight text-pretty text-ink">
                {role.company}
              </span>
              <span className="block text-sm text-pretty text-soft">
                {role.title}
                {open ? (
                  <>
                    {" "}
                    <span className="whitespace-nowrap text-accent">
                      &middot; in flower
                    </span>
                  </>
                ) : null}
              </span>
            </>
          );
          return (
            <div key={role.id} className="contents">
              <div className="border-b border-line pt-3 pb-1 md:py-3 md:pr-4 print:py-1">
                {hrefFor ? (
                  <a href={hrefFor(role)} tabIndex={-1} className="block">
                    {label}
                  </a>
                ) : (
                  label
                )}
              </div>
              <div className="relative min-h-10 border-b border-line max-md:-mt-px max-md:border-t-0 print:min-h-7">
                {years.map((year) => (
                  <span
                    key={year}
                    className="absolute inset-y-0 w-px bg-line"
                    style={{ left: at(year * 12) }}
                  />
                ))}
                <span
                  className={cn(
                    "absolute top-1/2 h-2.5 -translate-y-1/2 border",
                    open
                      ? "border-r-0 border-accent bg-[color-mix(in_srgb,var(--color-accent)_22%,transparent)]"
                      : "border-ink bg-[color-mix(in_srgb,var(--color-leaf)_38%,transparent)]"
                  )}
                  style={{ left: at(s), width: `calc(${at(e)} - ${at(s)})` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      {/* A table ignores sr-only's 1px box, so a div clips it. */}
      <div className="sr-only">
        <table>
          <caption>Roles and the months they ran</caption>
          <thead>
            <tr>
              <th scope="col">Company</th>
              <th scope="col">Role</th>
              <th scope="col">Dates</th>
            </tr>
          </thead>
          <tbody>
            {roles.map((role) => (
              <tr key={role.id}>
                <td>{role.company}</td>
                <td>{role.title}</td>
                <td>{formatDateRange(role.startDate, role.endDate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
