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

/**
 * The time clock by the rack: every card's shift punched along one paper
 * tape, month by month, and the clock's hand over it. Drag the hand along
 * the tape, or click a month on it (or use the range: arrows step a
 * month), and the cards that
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
  const months = span.last - span.first + 1;
  const surfaceRef = useTape(span.first, months, setMonth);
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
        type="range"
        min={span.first}
        max={span.last}
        step={1}
        value={month}
        onChange={(e) => setMonth(Number(e.currentTarget.value))}
        aria-valuetext={line}
        className="bn-clock-range"
      />
    </div>
  );
}

/** Pixels a finger must move sideways before it reads the tape, not scrolls. */
const TOUCH_SLOP = 10;

/**
 * The tape read where the pointer is: a mouse or pen press sets the month
 * under it at once and follows it; a finger reads it on a tap, or once it
 * moves sideways (a vertical swipe stays the page's scroll, the tape is
 * `touch-action: pan-y`). The release is heard on the window, and a move
 * with no button held is a release never heard. No click is swallowed:
 * the tape has none.
 */
function useTape(first: number, months: number, set: (month: number) => void) {
  const [el, setEl] = React.useState<HTMLElement | null>(null);
  const onSet = React.useEffectEvent(set);
  React.useEffect(() => {
    if (!el) return;
    let press: { id: number; x: number; y: number; touch: boolean } | null =
      null;
    let reading = false;
    const at = (clientX: number) => {
      const r = el.getBoundingClientRect();
      // The tape's months run inside its 0.75rem margins.
      const pad = parseFloat(getComputedStyle(el).paddingLeft) || 0;
      const k = (clientX - r.left - pad) / Math.max(1, r.width - pad * 2);
      const m = Math.floor(Math.min(0.9999, Math.max(0, k)) * months);
      onSet(first + m);
    };
    const end = () => {
      press = null;
      reading = false;
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", end);
    };
    function move(e: PointerEvent) {
      if (!press || e.pointerId !== press.id) return;
      if (e.buttons === 0 && !press.touch) {
        end();
        return;
      }
      if (!reading) {
        const dx = Math.abs(e.clientX - press.x);
        const dy = Math.abs(e.clientY - press.y);
        if (dx < TOUCH_SLOP && dy < TOUCH_SLOP) return;
        if (dy > dx) {
          end();
          return;
        }
        reading = true;
      }
      at(e.clientX);
    }
    function up(e: PointerEvent) {
      if (!press || e.pointerId !== press.id) return;
      // A finger that never moved has tapped a month.
      if (press.touch && !reading) at(e.clientX);
      end();
    }
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      end();
      const touch = e.pointerType === "touch";
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, touch };
      if (!touch) {
        reading = true;
        at(e.clientX);
      }
      addEventListener("pointermove", move, { passive: true });
      addEventListener("pointerup", up);
      addEventListener("pointercancel", end);
    };
    const noDrag = (e: Event) => e.preventDefault();
    el.addEventListener("pointerdown", down);
    el.addEventListener("dragstart", noDrag);
    return () => {
      end();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("dragstart", noDrag);
    };
  }, [el, first, months]);
  return setEl;
}
