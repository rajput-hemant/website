"use client";

import * as React from "react";
import {
  crossing,
  monthAt,
  monthWords,
  plumbWords,
  shareOf,
  throughWords,
  type PlumbRole,
} from "@/flavors/equipoise/lib/plumb";
import { makeSwing, settle, stepSwing } from "@/flavors/equipoise/lib/swing";
import { cn, cssVars } from "@/flavors/equipoise/lib/utils";

import { attachGrab } from "./grab";
import { motionOn, useSettle } from "./settle";

/** The bob's swing: a period of about 1.4 s, ringing a few times. */
const OMEGA = 4.4;
const ZETA = 0.09;
/** A change of the clip's speed of 1 px/s kicks the bob this many rad/s. */
const KICK = 1 / 240;

/**
 * The plumb line on the pencil chronology (`lib/plumb.ts`): a clip riding
 * the year rule, a thread and a bob. Wherever it hangs it falls through
 * the roles running that month, marks their bars and says which. Drag it
 * sideways (anywhere on the sheet; it follows the hand and the bob lags and
 * swings behind it), tap or click a month to send it there, or move its
 * clip with the arrow keys (a month), Page Up and Down (a year), Home and
 * End. The bob's swing runs only while it moves (`useSettle`); with motion
 * off it hangs plumb and the clip goes straight to the month.
 */
export function Plumb({
  roles,
  first,
  now,
  className,
  children,
}: {
  roles: readonly PlumbRole[];
  first: number;
  now: number;
  className?: string | undefined;
  children: React.ReactNode;
}) {
  const [month, setMonth] = React.useState(now);
  const host = React.useRef<HTMLDivElement>(null);
  const thread = React.useRef<HTMLSpanElement>(null);
  const swing = React.useRef(
    makeSwing({ omega: OMEGA, zeta: ZETA, limit: 0.7 })
  );
  const at = React.useRef(now);
  const speed = React.useRef({ x: 0, t: 0, u: 0 });

  const draw = React.useCallback(() => {
    const deg = (swing.current.angle * 180) / Math.PI;
    thread.current?.style.setProperty("--swing", `${deg.toFixed(2)}deg`);
  }, []);

  const wake = useSettle((steps) => {
    const s = swing.current;
    for (let i = 0; i < steps; i += 1) stepSwing(s);
    const resting = settle(s);
    draw();
    return !resting;
  });

  const kick = React.useCallback(
    (dv: number) => {
      if (!motionOn()) return;
      swing.current.velocity += Math.max(-2.5, Math.min(2.5, dv));
      wake();
    },
    [wake]
  );

  const go = React.useCallback(
    (next: number) => {
      const m = Math.min(now, Math.max(first, next));
      at.current = m;
      setMonth(m);
      return m;
    },
    [first, now]
  );

  // Mark the bars the line falls through.
  React.useEffect(() => {
    const through = new Set(crossing(roles, month, now));
    host.current
      ?.querySelectorAll<HTMLElement>("ol > li")
      .forEach((li, i) => li.toggleAttribute("data-plumb", through.has(i)));
  }, [roles, month, now]);

  React.useEffect(() => {
    const el = host.current;
    if (!el) return;
    const shareAt = (clientX: number) => {
      const box = el.getBoundingClientRect();
      return box.width > 0 ? (clientX - box.left) / box.width : 1;
    };
    return attachGrab(el, {
      drag(_dx, event) {
        el.setAttribute("data-dragging", "");
        go(monthAt(shareAt(event.clientX), first, now));
        // The bob lags the clip: a change in the clip's speed kicks it back.
        const sp = speed.current;
        const dt = (event.timeStamp - sp.t) / 1000;
        if (sp.t > 0 && dt > 0) {
          const u = 0.5 * sp.u + (0.5 * (event.clientX - sp.x)) / dt;
          kick(-(u - sp.u) * KICK);
          sp.u = u;
        }
        sp.x = event.clientX;
        sp.t = event.timeStamp;
      },
      end(dragged) {
        el.removeAttribute("data-dragging");
        const sp = speed.current;
        if (dragged) kick(sp.u * KICK);
        speed.current = { x: 0, t: 0, u: 0 };
      },
    });
  }, [first, now, go, kick]);

  const share = shareOf(month, first, now);
  const words = plumbWords(roles, month, now);

  return (
    <div className={cn("eq-plumb", className)}>
      <div
        ref={host}
        className="eq-pencil-chrono eq-object"
        onClick={(event) => {
          // A tap or click on the sheet sends the line to that month.
          const box = event.currentTarget.getBoundingClientRect();
          if (box.width <= 0) return;
          const before = at.current;
          const m = go(
            monthAt((event.clientX - box.left) / box.width, first, now)
          );
          const jump =
            (shareOf(m, first, now) - shareOf(before, first, now)) * box.width;
          kick(-Math.sign(jump) * Math.min(1.4, Math.abs(jump) / 160));
        }}
      >
        {children}
        <div
          aria-hidden
          className="eq-plumb-line"
          style={cssVars({ "--at": `${(share * 100).toFixed(2)}%` })}
        >
          <span ref={thread} className="eq-plumb-thread">
            <span className="eq-plumb-bob" />
          </span>
        </div>
        <span
          role="slider"
          tabIndex={0}
          aria-label="Plumb line"
          aria-valuemin={first}
          aria-valuemax={now}
          aria-valuenow={month}
          aria-valuetext={words}
          aria-orientation="horizontal"
          className="eq-plumb-clip"
          style={cssVars({ "--at": `${(share * 100).toFixed(2)}%` })}
          onKeyDown={(event) => {
            const step: Record<string, number> = {
              ArrowRight: 1,
              ArrowUp: 1,
              ArrowLeft: -1,
              ArrowDown: -1,
              PageUp: 12,
              PageDown: -12,
            };
            let next: number | null = null;
            if (event.key in step) next = at.current + (step[event.key] ?? 0);
            if (event.key === "Home") next = first;
            if (event.key === "End") next = now;
            if (next === null) return;
            event.preventDefault();
            const before = at.current;
            const m = go(next);
            if (m !== before) kick(m > before ? -0.5 : 0.5);
          }}
        />
      </div>
      <p className="eq-plumb-read mt-3 text-sm">
        <span className="label figures">Plumb at {monthWords(month)}</span>
        <span className="mt-1 block text-soft">
          {throughWords(roles, month, now)}
        </span>
      </p>
    </div>
  );
}
