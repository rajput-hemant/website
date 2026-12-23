"use client";

import * as React from "react";
import { UnitPoster } from "@/flavors/device/components/unit/unit-poster";
import { anchorsFor } from "@/flavors/device/lib/scene/drawing";
import { isAnchorId } from "@/flavors/device/lib/scene/model";
import { poses } from "@/flavors/device/lib/scene/poses";
import { unitSound } from "@/flavors/device/lib/sound/voices";
import {
  resetStage,
  setExplode,
  stageStore,
} from "@/flavors/device/lib/stage-store";
import { cn } from "@/flavors/device/lib/utils";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";

const subscribe = (listener: () => void) => stageStore.subscribe(listener);
const opened = () => stageStore.getState().explode ?? poses.about.explode;

/** Below this opening (percent) the layers' balloons stand down. */
const CLOSED_BELOW = 25;

/** The drawn poster opens in tenths, so a drag redraws it at most ten times. */
const tenth = (value: number) => Math.round(value * 10) / 10;

/**
 * The poster for the teardown: the drawing at the lever's opening, for a
 * visitor without the 3D unit. The callouts follow it there too; over the
 * live unit the scene places them.
 */
export function TeardownPoster() {
  const explode = tenth(React.useSyncExternalStore(subscribe, opened, opened));
  const pose = React.useMemo(() => ({ ...poses.about, explode }), [explode]);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const slot = ref.current?.closest("[data-scene-slot]");
    if (!slot || slot.querySelector("[data-scene-live]")) return;
    const at = anchorsFor(pose);
    for (const el of slot.querySelectorAll<HTMLElement>("[data-anchor]")) {
      const id = el.dataset.anchor;
      if (!id || !isAnchorId(id)) continue;
      el.style.setProperty("--x", `${at[id].x}%`);
      el.style.setProperty("--y", `${at[id].y}%`);
    }
  }, [pose]);
  return (
    <div ref={ref} className="h-full w-full">
      <UnitPoster pose={pose} />
    </div>
  );
}

/**
 * The teardown's lever: a fader that opens the unit into its layers. A
 * native range input carries the value (arrows, Page keys, Home, End, a
 * screen reader); the cap drags along the track, and a finger's vertical
 * swipe still scrolls. Each layer's detent clicks as it passes.
 */
export function TeardownLever({
  layers,
  className,
}: {
  /** The layers' names, bottom up, as ticks along the track. */
  layers: readonly string[];
  className?: string;
}) {
  const id = React.useId();
  const last = React.useRef(100);
  // The track's own length, so the cap stays under the hand: 1 px of drag
  // is 1 px of travel, at any width.
  const [span, setSpan] = React.useState(280);
  const [track, setTrack] = React.useState<HTMLElement | null>(null);
  React.useEffect(() => {
    if (!track) return;
    const measure = () => setSpan(Math.max(1, track.clientWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [track]);
  const { value, fraction, dragging, setValue, surfaceRef, inputProps } =
    useDragValue({
      min: 0,
      max: 100,
      step: 1,
      defaultValue: 100,
      span,
      onChange: (next) => {
        setExplode(next / 100);
        const notch = (v: number) =>
          Math.round((v / 100) * (layers.length - 1));
        if (notch(next) !== notch(last.current)) unitSound("detent");
        last.current = next;
      },
    });
  React.useEffect(() => resetStage, []);

  // A click on the track (not a drag: the hook swallows the click a drag
  // ends in) moves the lever there, as a hardware slide's track does not
  // but a reader expects. A press that wandered is not a click on a spot.
  const pressAt = React.useRef<{ x: number; y: number } | null>(null);
  const jump = (e: React.MouseEvent) => {
    const from = pressAt.current;
    pressAt.current = null;
    if (!track || !from) return;
    if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 6) return;
    const r = track.getBoundingClientRect();
    if (r.width <= 0) return;
    const at = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    setValue(Math.round(at * 100));
  };

  // Near closed the layers' balloons would stack on one corner: the bench
  // hides them until the unit is open enough for each to point at its own.
  const rootRef = React.useRef<HTMLDivElement>(null);
  const closed = value < CLOSED_BELOW;
  React.useEffect(() => {
    const bench = rootRef.current?.closest<HTMLElement>(".teardown-bench");
    if (!bench) return;
    if (closed) bench.dataset.closed = "";
    else delete bench.dataset.closed;
  }, [closed]);

  return (
    <div ref={rootRef} className={cn("teardown-lever grid gap-3", className)}>
      <label htmlFor={id} className="flex items-center justify-between label">
        <span>Separation</span>
        <span className="figure text-ink">
          {String(value).padStart(3, "0")}%
        </span>
      </label>
      <div className="relative">
        <input
          id={id}
          {...inputProps}
          type="range"
          aria-valuetext={value === 0 ? "Assembled" : `${value} percent open`}
          className="peer sr-only"
        />
        <div
          ref={surfaceRef}
          aria-hidden
          onPointerDown={(e) => {
            pressAt.current = { x: e.clientX, y: e.clientY };
          }}
          onClick={jump}
          className="relative h-12 cursor-grab touch-pan-y rounded-[8px] select-none peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-focus active:cursor-grabbing"
        >
          <span
            ref={setTrack}
            className="absolute inset-x-3 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-sunk shadow-[inset_0_1px_1px_rgb(0_0_0/0.18)]"
          />
          {layers.map((layer, i) => (
            <span
              key={layer}
              style={{
                left: `calc(0.75rem + (100% - 1.5rem) * ${i / Math.max(1, layers.length - 1)})`,
              }}
              className="absolute top-[calc(50%+0.7rem)] h-1.5 w-px bg-line-strong"
            />
          ))}
          <span
            style={{
              left: `calc(0.75rem + (100% - 1.5rem) * ${fraction})`,
            }}
            className={cn(
              "hw-key absolute top-1/2 grid h-9 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center",
              !dragging &&
                "motion-safe:transition-[left] motion-safe:duration-200"
            )}
          >
            <span className="h-4 w-0.5 rounded-full bg-signal" />
          </span>
        </div>
      </div>
      <p aria-hidden className="flex justify-between label">
        <span>Assembled</span>
        <span>Exploded</span>
      </p>
    </div>
  );
}
