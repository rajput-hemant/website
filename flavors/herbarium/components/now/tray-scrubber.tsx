"use client";

import * as React from "react";
import { monthLabel, stageAt, yearTicks } from "@/flavors/herbarium/lib/tray";
import { cssVars } from "@/flavors/herbarium/lib/utils";

/**
 * The tray's season scrubber: a native range of months from the first
 * sowing to this season. Moving it sets each cell's stage (`data-stage` and
 * `--s`, read by the tray's CSS, which eases the parts in and out), and
 * says how many were sown by then. Arrows step a month, Home and End go to
 * the first sowing and back to now; a finger slides it sideways, and a
 * vertical swipe over it scrolls the page.
 */
export function TrayScrubber({
  from,
  to,
  total,
  children,
}: {
  from: number;
  to: number;
  total: number;
  children: React.ReactNode;
}) {
  const id = React.useId();
  const trayRef = React.useRef<HTMLDivElement>(null);
  const [asOf, setAsOf] = React.useState(to);
  const [sown, setSown] = React.useState(total);
  const span = Math.max(1, to - from);

  const turn = (month: number) => {
    setAsOf(month);
    let count = 0;
    for (const cell of trayRef.current?.querySelectorAll<HTMLElement>(
      "[data-sown]"
    ) ?? []) {
      const stage = stageAt(Number(cell.dataset.sown), month);
      if (stage > 0) count += 1;
      cell.dataset.stage = String(stage);
      cell.style.setProperty("--s", String(stage));
    }
    setSown(count);
  };

  // Paper shows the tray as it stands this season, wherever it was turned to.
  const turnNow = React.useEffectEvent(() => turn(to));
  React.useEffect(() => {
    const now = () => turnNow();
    window.addEventListener("beforeprint", now);
    return () => window.removeEventListener("beforeprint", now);
  }, []);

  return (
    <div ref={trayRef} className="tray">
      {children}
      {to > from ? (
        <div className="tray-scrub" data-print="hide">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <label htmlFor={id} className="label">
              Turn the season back
            </label>
            <output htmlFor={id} className="label text-ink figures">
              {monthLabel(asOf)} &middot; {sown} of {total} sown
            </output>
          </div>
          <input
            id={id}
            type="range"
            min={from}
            max={to}
            step={1}
            value={asOf}
            aria-valuetext={monthLabel(asOf)}
            data-voice="none"
            onChange={(event) => turn(Number(event.currentTarget.value))}
            className="tray-scrub__range"
          />
          <ol aria-hidden className="tray-scrub__years">
            {yearTicks(from, to).map((month) => (
              <li
                key={month}
                style={cssVars({ "--at": `${((month - from) / span) * 100}%` })}
              >
                {Math.floor(month / 12)}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  );
}
