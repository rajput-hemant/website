import { formatTenure } from "@/flavors/drawing-set/lib/dates";
import { cssVars } from "@/flavors/drawing-set/lib/utils";

import type { Experience } from "@/lib/data/types";
import { formatMonthYear, monthIndex } from "@/lib/format";

import { rolesElevation } from "./roles-elevation-model";

const pct = (n: number) => `${(Math.round(n * 1000) / 10).toFixed(1)}%`;

/**
 * Sheet 02's drawing: the roles as a dimensioned elevation across the full
 * width of the sheet. One month axis, each role a member drawn from its start
 * to its end (overlapping tenures stacked, oldest lowest), each with its own
 * dimension line and tenure, January grid lines with the years, and a "Now"
 * datum. A member is a link to the role's notes below (its detail callout,
 * opened by the fragment). Wider than a phone, so it scrolls sideways inside
 * its own frame there.
 */
export function RolesElevation({
  roles,
  now = new Date(),
}: {
  roles: Experience[];
  now?: Date;
}) {
  const drawing = rolesElevation(roles, now);
  const span = Math.max(1, drawing.to - drawing.from);
  const x = (month: number) => (month - drawing.from) / span;
  const nowAt = x(monthIndex(now) + 1);

  return (
    <figure className="mt-12 border-y border-line-strong">
      <p
        data-print="hide"
        className="px-1 pt-2 font-mono text-mono-xs tracking-[0.08em] text-ink-faint uppercase md:hidden"
      >
        Swipe the drawing sideways to see every year
      </p>
      <div className="roles-elevation-scroller">
        <div
          className="roles-elevation"
          style={cssVars({ "--lanes": String(drawing.lanes) })}
        >
          {drawing.years.map((year) => (
            <span
              key={year.year}
              aria-hidden
              className="roles-year"
              style={{ left: pct(x(year.at)) }}
            >
              <span>{year.year}</span>
            </span>
          ))}
          <span aria-hidden className="roles-now" style={{ left: pct(nowAt) }}>
            <span>Now</span>
          </span>
          <ol className="contents">
            {drawing.bars.map((bar) => {
              const role = roles.find((r) => r.id === bar.id);
              const tenure = role
                ? formatTenure(role.startDate, role.endDate ?? now)
                : "";
              return (
                <li
                  key={bar.id}
                  className="roles-member"
                  data-current={bar.current || undefined}
                  style={{
                    left: pct(x(bar.start)),
                    width: pct((bar.end - bar.start) / span),
                    ...cssVars({ "--lane": String(bar.lane) }),
                  }}
                >
                  <a href={`#${bar.id}`} className="roles-bar">
                    <span className="roles-bar-company">{bar.company}</span>
                    <span className="roles-bar-title">{bar.title}</span>
                    <span className="sr-only">
                      ,{" "}
                      {role
                        ? `${formatMonthYear(role.startDate)} to ${role.endDate ? formatMonthYear(role.endDate) : "present"}`
                        : ""}
                    </span>
                  </a>
                  <span aria-hidden className="roles-dim">
                    <span>{tenure}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <figcaption className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-line px-1 py-2.5 font-mono text-mono-xs tracking-[0.08em] text-ink-faint uppercase">
        <span>
          <span className="text-ink-soft">Elevation 1</span> · Roles on one
          month axis, overlaps stacked
        </span>
        <span>Select a member for its notes</span>
      </figcaption>
    </figure>
  );
}
