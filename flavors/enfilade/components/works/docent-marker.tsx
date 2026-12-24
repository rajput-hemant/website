"use client";

import * as React from "react";
import { linkClass } from "@/flavors/enfilade/components/primitives/link-class";
import { capital, spell } from "@/flavors/enfilade/lib/gallery";
import {
  markerAt,
  monthName,
  openAt,
  yearStep,
  type MarkerRole,
} from "@/flavors/enfilade/lib/objects";
import { cssVars } from "@/flavors/enfilade/lib/utils";

import { useScrub } from "./use-scrub";

/** Half the marker's thumb, in px: the range's travel starts and ends this far in. */
const HALF = 12;

/**
 * The docent's marker on the chronology wall: a brass pointer stood on the
 * year rail and slid along it month by month. Wherever it stands a plumb
 * line drops through every role, the roles open that month light in
 * patina, and the reading beside names the month and each open role with
 * how far into it the month falls. A native range carries it (keys, Page
 * Up and Down by the year, a screen reader), and a pointer goes through
 * `useScrub`, so a finger's upright swipe scrolls the page. The lit roles
 * are pure CSS from one custom property on the wall, so nothing runs at
 * rest and there is no motion to reduce.
 */
export function DocentMarker({
  start,
  end,
  roles,
}: {
  start: number;
  end: number;
  roles: readonly MarkerRole[];
}) {
  const [month, setMonth] = React.useState(end);
  const ref = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  const span = { start, end };
  const open = openAt(roles, month);
  const summary =
    open.length === 0
      ? "between roles"
      : `${spell(open.length)} ${open.length === 1 ? "role" : "roles"} open`;

  React.useEffect(() => {
    const wall = ref.current?.closest<HTMLElement>("[data-chronology]");
    wall?.style.setProperty("--at", String(markerAt(span, month)));
  });

  const scrub = useScrub(
    (t) => setMonth(start + Math.round(t * (end - start))),
    HALF
  );
  const length = Math.max(1, end + 1 - start);
  // Room for the most roles ever open at once, so the wall below holds still.
  let most = 0;
  for (let m = start; m <= end; m++)
    most = Math.max(most, openAt(roles, m).length);

  return (
    <div
      ref={ref}
      data-print="hide"
      className="marker grid gap-x-6 gap-y-4 border-b border-line py-5 md:grid-cols-[40%_minmax(0,1fr)] md:items-start"
    >
      <div className="grid content-start gap-1">
        <label htmlFor={`${id}-month`} className="smallcaps">
          The docent&rsquo;s marker <span aria-hidden>·</span> stand at a month
        </label>
        <p className="font-display text-[clamp(1.75rem,1.3rem+1.4vw,2.5rem)] leading-tight">
          {monthName(month)}
        </p>
        <p className="text-sm text-soft">{capital(summary)}</p>
        <ul
          className="marker-open mt-2 grid content-start gap-1 text-sm"
          style={cssVars({ "--most": String(most) })}
        >
          {open.map(({ role, month: m, of }) => (
            <li key={role.id}>
              <a href={`#${role.id}`} className={`text-ink ${linkClass}`}>
                {role.company}
              </a>
              <span className="text-soft">
                , {role.title}, month {m} of {of}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="grid gap-2">
        <div className="marker-host" {...scrub}>
          <input
            id={`${id}-month`}
            type="range"
            min={start}
            max={end}
            step={1}
            value={month}
            aria-valuetext={`${monthName(month)}, ${summary}`}
            className="marker-range"
            style={cssVars({
              "--lead": String((0.5 / length) * 100),
              "--span": String(((end - start) / length) * 100),
            })}
            onChange={(e) => setMonth(Number(e.currentTarget.value))}
            onKeyDown={(e) => {
              if (e.key !== "PageUp" && e.key !== "PageDown") return;
              e.preventDefault();
              setMonth((m) => yearStep(span, m, e.key === "PageUp" ? 1 : -1));
            }}
          />
        </div>
        <p className="text-sm text-soft">
          Slide the marker along the rail, or focus it and use the arrow keys
          (Page Up and Page Down go by the year).
        </p>
      </div>
    </div>
  );
}
