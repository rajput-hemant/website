"use client";

import * as React from "react";
import { cn } from "@/flavors/timetable/lib/utils";

/** Holes a stub takes before the inspector starts a fresh one (the 3D ticket's `HOLES`). */
export const PUNCH_HOLES = 6;

/** The next punch count: one more hole, or a fresh stub once it is full. */
export function nextPunch(count: number): number {
  return count >= PUNCH_HOLES ? 1 : count + 1;
}

/**
 * The stub's punch: each press takes one more hole out of the row on the
 * stub (the ground shows through), the way an inspector clips a ticket, and
 * the button says how many it has had. The 3D ticket listens for the same
 * press (`[data-ticket-punch]`) and drops the chad. A full row starts again.
 */
export function PunchButton() {
  const [count, setCount] = React.useState(0);
  return (
    <div className="grid gap-3">
      <div aria-hidden data-ticket-holes className="flex gap-1.5">
        {Array.from({ length: PUNCH_HOLES }, (_, i) => (
          <span
            key={i}
            data-punched={i < count ? "" : undefined}
            className={cn(
              "size-3 rounded-full border-[1.5px] border-dashed border-[#1b1a16]/45",
              i < count &&
                "border-solid border-[#1b1a16] bg-ground shadow-[inset_0_1px_1px_rgb(0_0_0/0.35)]"
            )}
          />
        ))}
      </div>
      <button
        type="button"
        data-ticket-punch
        onClick={() => setCount(nextPunch)}
        className={cn(
          "min-h-11 rounded-md border-2 border-[#1b1a16] px-3 font-mono text-mono-xs font-bold tracking-[0.08em] uppercase fine:hover:bg-[#1b1a16] fine:hover:text-[#f1e7cc]",
          count > 0 && "bg-[#1b1a16] text-[#f1e7cc]"
        )}
      >
        {count === 0
          ? "Punch the ticket"
          : `Punched ${count} of ${PUNCH_HOLES}`}
      </button>
    </div>
  );
}
