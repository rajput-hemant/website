"use client";

import * as React from "react";
import {
  barOf,
  clockLine,
  monthName,
  onClock,
  tapeSpan,
  type Shift,
} from "@/flavors/benchlight/lib/clock";
import { cssVars } from "@/flavors/benchlight/lib/utils";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";

/**
 * The time clock by the rack: every card's shift punched along one paper
 * tape, month by month, and the clock's hand over it. Drag the hand along
 * the tape (or use the range: arrows step a month) and the cards that
 * were on the clock that month are pulled up out of the rack and stamped
 * (`data-on` on each card), so the overlaps a rack hides show at once. It
 * opens on today. The tape is drawn; the range is the control.
 */
export function TimeClock({
  shifts,
  today,
}: {
  shifts: readonly Shift[];
  /** This month's index, from the server, so both agree on "today". */
  today: number;
}) {
  const id = React.useId();
  const span = tapeSpan(shifts, today);
  const [month, setMonth] = React.useState(span.last);
  const drag = useDragValue({
    min: span.first,
    max: span.last,
    step: 1,
    value: month,
    onChange: setMonth,
    span: 640,
  });
  const { surfaceRef } = drag;
  const months = span.last - span.first + 1;
  const at = (month - span.first + 0.5) / months;
  const line = clockLine(shifts, month, today);

  React.useEffect(() => {
    for (const shift of shifts) {
      const card = document.getElementById(shift.id);
      if (!card) continue;
      if (onClock(shift, month, today)) card.dataset.on = "";
      else delete card.dataset.on;
    }
  }, [shifts, month, today]);

  React.useEffect(
    () => () => {
      for (const shift of shifts)
        delete document.getElementById(shift.id)?.dataset.on;
    },
    [shifts]
  );

  const years: number[] = [];
  for (let m = span.first; m <= span.last; m++) if (m % 12 === 0) years.push(m);

  return (
    <div className="bn-clock" data-print="hide">
      <div className="bn-clock-head">
        <label htmlFor={id} className="bn-clock-label">
          Punch the clock
        </label>
        <output htmlFor={id} className="bn-clock-read" aria-live="polite">
          {line}
        </output>
      </div>
      <div
        ref={surfaceRef}
        aria-hidden
        className="bn-tape"
        style={cssVars({ "--bn-at": at.toFixed(4) })}
      >
        {years.map((m) => (
          <span
            key={m}
            className="bn-tape-year"
            style={cssVars({
              "--bn-x": ((m - span.first) / months).toFixed(4),
            })}
          >
            {Math.floor(m / 12)}
          </span>
        ))}
        <ol className="bn-tape-rows">
          {shifts.map((shift) => {
            const bar = barOf(shift, span, today);
            return (
              <li
                key={shift.id}
                data-on={onClock(shift, month, today) ? "" : undefined}
                className="bn-tape-row"
              >
                <span
                  className="bn-tape-bar"
                  style={cssVars({
                    "--bn-x": bar.left.toFixed(4),
                    "--bn-w": bar.width.toFixed(4),
                  })}
                >
                  <span className="bn-tape-name">{shift.company}</span>
                </span>
              </li>
            );
          })}
        </ol>
        <span className="bn-tape-hand">
          <span className="bn-tape-stamp">{monthName(month)}</span>
        </span>
      </div>
      <input
        id={id}
        {...drag.inputProps}
        type="range"
        aria-valuetext={line}
        className="bn-clock-range"
      />
    </div>
  );
}
