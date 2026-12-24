"use client";

import * as React from "react";
import { useScrub } from "@/flavors/broadside/components/interaction/use-scrub";
import { linkClass } from "@/flavors/broadside/components/ui/link-class";
import {
  billAt,
  monthAtShare,
  monthLabel,
  runIn,
  sayBill,
  type Billing,
} from "@/flavors/broadside/lib/season";
import { cssVars, pad2 } from "@/flavors/broadside/lib/utils";

/**
 * Tonight's bill: a date slug on the season's own axis, scrubbed to any
 * month (drag or tap the strip, or the range's keys: arrows a month, Page
 * keys a year, Home and End the ends), and the bill for that month, every
 * engagement then playing with the part and how long it had run, each a
 * link that unfolds its bill below. The bars on the bill are ringed on the
 * season above. Built from the roles' dates alone. It draws only when the
 * month changes; nothing runs at rest. On paper it goes (every bill prints
 * unfolded below).
 */
export function SeasonBill({
  list,
  first,
  months,
  initial,
  lanes,
}: {
  list: readonly Billing[];
  /** The season's lanes above, so the slug's rule rises through all of them. */
  lanes: number;
  first: number;
  months: number;
  initial: number;
}) {
  const [month, setMonth] = React.useState(initial);
  const ref = React.useRef<HTMLDivElement>(null);
  const last = first + months - 1;
  const on = billAt(list, month);
  const onKey = on.map((b) => b.id).join(" ");
  const scrub = useScrub((share) =>
    setMonth(monthAtShare(share, first, months))
  );

  React.useEffect(() => {
    const root = ref.current;
    root?.setAttribute("data-bound", "");
    return () => root?.removeAttribute("data-bound");
  }, []);

  // Ring the bars on the bill in the season above.
  React.useEffect(() => {
    const ids = new Set(onKey.split(" "));
    const section = ref.current?.closest("section");
    for (const bar of section?.querySelectorAll<HTMLElement>(
      "[data-season-bar]"
    ) ?? []) {
      bar.toggleAttribute(
        "data-on",
        ids.has(bar.getAttribute("data-season-bar") ?? "")
      );
    }
  }, [onKey]);

  if (months <= 0) return null;
  const share = (month - first + 0.5) / months;

  return (
    <div
      ref={ref}
      data-print="hide"
      className="season-bill"
      style={cssVars({
        "--at": `${(share * 100).toFixed(3)}%`,
        "--s": share.toFixed(4),
        "--lanes": String(lanes),
      })}
    >
      <div {...scrub} data-cursor="Scrub the season" className="season-scrub">
        <span aria-hidden className="season-slug">
          <span className="season-tag">{monthLabel(month)}</span>
        </span>
        <input
          type="range"
          min={first}
          max={last}
          step={1}
          value={month}
          onChange={(e) => setMonth(Number(e.currentTarget.value))}
          aria-label="Tonight's bill: a month of the season"
          aria-valuetext={sayBill(list, month)}
          className="season-range"
        />
      </div>
      <div className="season-board">
        <p className="meta text-ink">
          Tonight&rsquo;s bill <span aria-hidden>·</span> {monthLabel(month)}
        </p>
        {on.length > 0 ? (
          <ul className="season-acts">
            {on.map((b) => (
              <li key={b.id} className="season-act">
                <span className="season-act-n figure">
                  {pad2(list.length - list.indexOf(b))}
                </span>
                <a
                  href={`#${b.id}`}
                  data-cursor="Unfold"
                  className={`season-act-company ${linkClass}`}
                >
                  {b.company}
                </a>
                <span className="season-act-part">
                  {b.title} <span aria-hidden>·</span> {runIn(b, month)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="season-dark">
            The house is dark: no engagement on the bill this month.
          </p>
        )}
      </div>
    </div>
  );
}
