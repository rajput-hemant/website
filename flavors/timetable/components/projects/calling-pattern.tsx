"use client";

import * as React from "react";
import { SceneView } from "@/flavors/timetable/components/site/scene-view";
import {
  calledAt,
  type CallingPoint,
} from "@/flavors/timetable/lib/stop-names";
import { cn } from "@/flavors/timetable/lib/utils";

import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

/** How far through the last section counts as the end of the ride. */
const RIDE_DONE = 0.95;

export type CallingRide = {
  /** The ride's section ids in order, then the terminus id. */
  ids: string[];
  /** Per stop, where the ride's text first names it (`callingPoints`). */
  points: (CallingPoint | null)[];
};

/** The stop the ride named last, by where it was named; -1 for none. */
function latest(
  points: readonly (CallingPoint | null)[],
  called: readonly boolean[]
): number {
  let best = -1;
  let bestKey = -1;
  points.forEach((point, i) => {
    if (!called[i] || !point) return;
    const key = point.section + point.at;
    if (key >= bestKey) {
      best = i;
      bestKey = key;
    }
  });
  return best;
}

/**
 * A project's stack as the stops a service calls at, top to bottom: the main
 * platform first, the last stop last. A real list; the line is decoration.
 * With `ride`, the stops light as the case study's text names them (each
 * at the word that names it, in reading order), the one named last is
 * "calling" and the 3D bogie (`bogie`) runs to it; at the end of the ride
 * every stop has been called at. Only colours change, so nothing shifts.
 */
export function CallingPattern({
  stops,
  bogie,
  ride,
  className,
}: {
  stops: string[];
  bogie?: boolean;
  ride?: CallingRide | undefined;
  className?: string;
}) {
  const ids = React.useMemo(() => ride?.ids ?? [], [ride]);
  const { index, progress } = useSectionProgress(ids);
  const sections = Math.max(0, ids.length - 1);
  const done =
    ride !== undefined &&
    (index >= sections || (index === sections - 1 && progress >= RIDE_DONE));
  const called = ride
    ? calledAt(ride.points, index, progress, done)
    : stops.map(() => false);
  const now = !ride
    ? -1
    : done
      ? stops.length - 1
      : latest(ride.points, called);

  return (
    <div className={cn("relative", className)}>
      <ol
        data-calling
        data-ride-at={ride ? Math.max(0, now) : undefined}
        className="relative"
      >
        {stops.map((stop, i) => {
          const end = i === 0 || i === stops.length - 1;
          const lit = ride !== undefined && called[i] === true;
          return (
            <li
              key={stop}
              data-called={lit ? "" : undefined}
              data-now={i === now ? "" : undefined}
              className="group/stop relative grid min-h-11 grid-cols-[2rem_minmax(0,1fr)] items-center gap-3 print:min-h-6"
            >
              <span aria-hidden className="relative flex h-full justify-center">
                <span
                  className={cn(
                    "absolute w-[5px] bg-ink",
                    i === 0 ? "top-1/2 bottom-0" : "top-0",
                    i === stops.length - 1 ? "bottom-1/2" : "bottom-0"
                  )}
                />
                <span
                  className={cn(
                    "relative self-center rounded-full border-[3px] border-ink bg-ground transition-colors duration-(--duration-ui)",
                    end ? "size-4" : "size-3",
                    ride && "group-data-called/stop:bg-ink",
                    ride &&
                      "group-data-now/stop:bg-signal group-data-now/stop:shadow-[0_0_0_3px_var(--color-ground),0_0_0_5px_var(--color-signal)]"
                  )}
                />
              </span>
              <span
                className={cn(
                  "flex min-w-0 items-baseline justify-between gap-3 pt-0.5 leading-tight transition-colors duration-(--duration-ui)",
                  end ? "text-lead font-extrabold" : "text-base font-medium",
                  ride && "text-ink-soft group-data-called/stop:text-ink"
                )}
              >
                <span className="min-w-0">
                  {stop}
                  {i === 0 ? (
                    <span className="ml-2 font-mono text-mono-xs font-semibold tracking-[0.08em] text-ink-soft uppercase">
                      Platform
                    </span>
                  ) : null}
                </span>
                {ride ? (
                  <span
                    aria-hidden
                    className="flex-none rounded-sm bg-board px-1.5 py-0.5 font-mono text-mono-xs font-semibold tracking-[0.1em] text-signal uppercase opacity-0 transition-opacity duration-(--duration-ui) group-data-now/stop:opacity-100 print:hidden"
                  >
                    Calling
                  </span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ol>
      {bogie ? (
        <SceneView
          id="bogie"
          className="pointer-events-none absolute inset-y-0 left-0 w-8"
        />
      ) : null}
    </div>
  );
}
