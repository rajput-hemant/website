import * as React from "react";
import {
  CHART_H,
  FACETS,
  heldAt,
  monthName,
  turnFor,
  yOf,
  type Trace,
} from "@/flavors/nephele/lib/barograph";
import { cssVars } from "@/flavors/nephele/lib/utils";

import { formatMonthYear } from "@/lib/format";

import type { Role } from "./chart";
import { LazyChart } from "./lazy-chart";

/** One role held, as the panel names it. */
function HeldRole({ role }: { role: Role }) {
  return (
    <>
      <span className="nf-baro-company">{role.company}</span>
      <span className="text-sm text-soft">
        {role.title}, {formatMonthYear(role.startDate)} to{" "}
        {role.endDate ? formatMonthYear(role.endDate) : "now"}
      </span>
    </>
  );
}

/**
 * The barograph: the record wound on a drum of `FACETS` faces of paper
 * (real 3D in CSS, each face a slice of one chart), turned to a month by
 * the range under it or by drawing the paper sideways. The pen stands at
 * the front and the roles held that month are listed beside it. The
 * drum is drawn turned to today.
 */
export function Drum({
  record,
  roles,
}: {
  record: Trace;
  roles: readonly Role[];
}) {
  const now = record.months;
  const held = heldAt(record.spans, now);
  // Every distinct set of roles as large as the drum ever holds at once.
  const sets = Array.from({ length: now + 1 }, (_, m) =>
    heldAt(record.spans, m)
  );
  const most = Math.max(...sets.map((s) => s.length));
  const fullest = [
    ...new Map(
      sets
        .filter((s) => s.length === most)
        .map((s) => [s.map((span) => span.id).join(), s])
    ).values(),
  ];
  const label = `${monthName(record.start + now)}, ${held.length === 1 ? "one role" : `${held.length} roles`} held`;
  return (
    <div
      className="nf-baro"
      data-barograph
      data-start={record.start}
      data-months={record.months}
      data-held={record.held.join(",")}
      style={cssVars({
        "--turn": `${turnFor(now, record.months).toFixed(2)}deg`,
        "--pen": (yOf(held.length) / CHART_H).toFixed(3),
      })}
    >
      <div aria-hidden className="nf-drum-window" data-drum>
        <div className="nf-drum">
          {Array.from({ length: FACETS }, (_, k) => (
            <svg
              key={k}
              viewBox={`${k * 100} 0 100 ${CHART_H}`}
              focusable="false"
              className="nf-facet"
              style={cssVars({ "--k": String(k) })}
            >
              <LazyChart record={record} roles={roles} />
            </svg>
          ))}
        </div>
        <span className="nf-pen">
          <span className="nf-pen-nib" />
        </span>
      </div>
      <div className="nf-baro-controls">
        <label className="nf-baro-range">
          <span className="label">Wind the drum to a month</span>
          <input
            type="range"
            min={0}
            max={now}
            step={1}
            defaultValue={now}
            aria-valuetext={label}
            data-baro-range
          />
        </label>
        <div className="nf-baro-panel" data-baro-panel>
          <div aria-live="polite">
            <p className="nf-baro-when" data-baro-when>
              {monthName(record.start + now)}
            </p>
            <ul className="nf-baro-held">
              {record.spans.map((span, i) => {
                const role = roles[i];
                if (!role) return null;
                const on = span.from <= now && now <= span.to;
                return (
                  <li
                    key={span.id}
                    data-from={span.from}
                    data-to={span.to}
                    hidden={!on}
                  >
                    <a href={`#${role.id}`}>
                      <HeldRole role={role} />
                    </a>
                  </li>
                );
              })}
            </ul>
            <p
              data-baro-none
              className="text-sm text-soft"
              hidden={held.length > 0}
            >
              No role on the drum this month.
            </p>
          </div>
          {fullest.map((set, n) => (
            <div key={n} aria-hidden inert className="nf-baro-ghost">
              <p className="nf-baro-when">{monthName(record.start + now)}</p>
              <ul className="nf-baro-held">
                {set.map((span) => {
                  const role = roles[record.spans.indexOf(span)];
                  return role ? (
                    <li key={span.id}>
                      <span>
                        <HeldRole role={role} />
                      </span>
                    </li>
                  ) : null;
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
