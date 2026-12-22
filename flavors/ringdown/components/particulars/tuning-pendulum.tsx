"use client";

import * as React from "react";
import {
  bobAt,
  lengthText,
  notchLength,
  period,
  periodText,
} from "@/flavors/ringdown/lib/harmonograph/pendulum";
import { cn, cssVars } from "@/flavors/ringdown/lib/utils";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";
import { useMotionOn } from "@/components/semantic/use-root-data";

type Notch = { id: string; title: string; count: number };

/**
 * A pendulum the reader retunes: the brass bob slides along a steel rod
 * and stops at a notch, one notch for each group of skills. Setting it
 * lights that group in the particulars beside it, and the pendulum swings
 * a few times at the period its new length gives, then comes to rest. The
 * bob's place belongs to a native range input (up and down arrows move it
 * a notch); dragging the bob moves it with a mouse, or sideways with a
 * finger, so a vertical swipe still scrolls.
 */
export function TuningPendulum({
  notches,
  className,
}: {
  notches: readonly Notch[];
  className?: string;
}) {
  const n = notches.length;
  const top = Math.max(0, n - 1);
  const [notch, setNotch] = React.useState(0);
  const [swing, setSwing] = React.useState(0);
  const motion = useMotionOn();
  const { surfaceRef, inputProps, dragging } = useDragValue({
    min: 0,
    max: top,
    step: 1,
    // Up raises the bob: the range's top is the rod's first notch.
    value: top - notch,
    onChange: (v) => {
      setNotch(top - v);
      setSwing((s) => s + 1);
    },
    axis: "y",
    span: 320,
  });
  const length = notchLength(notch, n);
  const seconds = period(length);
  const current = notches[notch];

  // The group the bob is set at is lit in the particulars.
  React.useEffect(() => {
    for (const el of document.querySelectorAll<HTMLElement>("[data-group]")) {
      el.toggleAttribute("data-tuned", el.dataset.group === current?.id);
    }
  }, [current?.id]);

  // A notch in the particulars, chosen there, retunes the pendulum too.
  React.useEffect(() => {
    const pick = (e: Event) => {
      const t =
        e.target instanceof Element
          ? e.target.closest<HTMLElement>("[data-tune]")
          : null;
      if (!t) return;
      const i = notches.findIndex((g) => g.id === t.dataset.tune);
      if (i < 0) return;
      setNotch(i);
      setSwing((s) => s + 1);
    };
    document.addEventListener("click", pick);
    return () => document.removeEventListener("click", pick);
  }, [notches]);

  if (n === 0) return null;
  const id = `tune-${notches[0]?.id ?? "rod"}`;
  return (
    <figure
      className={cn("rd-tuning", className)}
      style={cssVars({
        "--bob": `${(bobAt(length) * 100).toFixed(2)}%`,
        "--period": `${seconds.toFixed(3)}s`,
      })}
    >
      <div className="rd-tuning-frame" aria-hidden>
        <span className="rd-tuning-bracket" />
        <span className="rd-tuning-scale">
          {notches.map((g, i) => (
            <span
              key={g.id}
              className="rd-tuning-notch"
              data-at={i === notch ? "" : undefined}
              style={cssVars({
                "--y": `${(bobAt(notchLength(i, n)) * 100).toFixed(2)}%`,
              })}
            >
              {g.title}
            </span>
          ))}
        </span>
        <div
          className="rd-tuning-swing"
          data-swing={
            motion && swing > 0 && !dragging
              ? swing % 2
                ? "a"
                : "b"
              : undefined
          }
        >
          <span className="rd-tuning-rod" />
          <span ref={surfaceRef} className="rd-tuning-bob">
            <span className="rd-tuning-screw" />
          </span>
        </div>
      </div>
      <figcaption className="rd-tuning-caption">
        <label htmlFor={id} className="label">
          Fig. 4. The bob, set at {current?.title}
        </label>
        <input
          id={id}
          {...inputProps}
          type="range"
          aria-valuetext={`${current?.title ?? ""}: length ${lengthText(length)}, period ${periodText(seconds)}`}
          data-voice="tap"
          className="rd-dial-input"
        />
        <span className="rd-tuning-read figures" aria-live="polite">
          <span>
            <abbr title="Working length" className="no-underline">
              L
            </abbr>{" "}
            {lengthText(length)}
          </span>
          <span>
            <abbr title="Period of one swing" className="no-underline">
              T
            </abbr>{" "}
            {periodText(seconds)}
          </span>
        </span>
        <span className="text-sm text-soft">
          Slide the bob to a notch to tune the pendulum to a group of skills.
        </span>
      </figcaption>
    </figure>
  );
}
