"use client";

import * as React from "react";
import {
  BEND_START,
  bent,
  bentWhole,
  onBend,
  setBent,
} from "@/flavors/benchlight/lib/neon/bend";
import { setPower } from "@/flavors/benchlight/lib/neon/power";
import { cn } from "@/flavors/benchlight/lib/utils";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";

const subscribe = (listener: () => void) => onBend(listener);
const serverBent = () => BEND_START;

/**
 * The burner's feed on a bending bench: how much of the sign is bent.
 * A native range owns the value (keys, a screen reader); dragging across
 * the bench itself feeds the tube through the burner (a finger drags
 * sideways only, so the page still scrolls). The stage takes the value
 * as `--bn-bent` and, once the whole sign is bent, `data-done`; finishing
 * the last bend throws the switch, so the sign strikes. Leaving the page
 * puts the work back where the bender left it.
 */
export function BendControl({
  label,
  className,
}: {
  /** What is being bent, for the control's name: "the name". */
  label: string;
  className?: string;
}) {
  const id = React.useId();
  const ref = React.useRef<HTMLDivElement>(null);
  const value = React.useSyncExternalStore(subscribe, bent, serverBent);
  const percent = Math.round(value * 100);
  const drag = useDragValue({
    min: 0,
    max: 100,
    step: 1,
    value: percent,
    span: 520,
    onChange: (next) => {
      const was = bentWhole();
      setBent(next / 100);
      if (!was && bentWhole()) setPower("on");
      else if (was && !bentWhole()) setPower("auto");
    },
  });
  const { surfaceRef } = drag;

  // The stage is the surface the reader drags across.
  React.useEffect(() => {
    const stage = ref.current
      ?.closest(".bn-bench")
      ?.querySelector<HTMLElement>(".bn-stage");
    surfaceRef(stage ?? null);
    return () => surfaceRef(null);
  }, [surfaceRef]);

  React.useEffect(() => {
    const stage = ref.current
      ?.closest(".bn-bench")
      ?.querySelector<HTMLElement>(".bn-stage");
    if (!stage) return;
    stage.style.setProperty("--bn-bent", String(value));
    if (bentWhole(value)) stage.dataset.done = "";
    else delete stage.dataset.done;
  }, [value]);

  React.useEffect(
    () => () => {
      setBent(BEND_START);
    },
    []
  );

  return (
    <div ref={ref} className={cn("bn-feed", className)}>
      <label htmlFor={id} className="label">
        Bend {label}
      </label>
      <input
        id={id}
        {...drag.inputProps}
        type="range"
        aria-valuetext={
          bentWhole(value) ? "Bent whole, and lit" : `${percent} percent bent`
        }
        className="bn-feed-range"
      />
      <span aria-hidden className="bn-feed-read figures">
        {bentWhole(value) ? "Bent, pumped, lit" : `${percent}% bent`}
      </span>
    </div>
  );
}
