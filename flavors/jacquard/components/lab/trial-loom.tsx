import * as React from "react";
import { cn } from "@/flavors/jacquard/lib/utils";

import type { LabStatus } from "@/content/lab";

/** How much warp still hangs loose below the piece, by where the trial stands. */
export const fringe: Record<LabStatus, { ends: number; length: string }> = {
  live: { ends: 9, length: "0.75rem" },
  "in-progress": { ends: 15, length: "3.25rem" },
  archived: { ends: 6, length: "0.5rem" },
};

/**
 * A trial piece on its own small loom: a warp beam across the top, the warp
 * running down into the woven piece (the poster), and the ends left below
 * it. A finished trial is tied off short; one still in progress hangs long
 * and loose, with the shuttle resting on the fell; an archived one is
 * knotted and faded.
 */
export function TrialLoom({
  status,
  children,
  className,
}: {
  status: LabStatus;
  children: React.ReactNode;
  className?: string;
}) {
  const { ends, length } = fringe[status];
  return (
    <div
      data-loom-status={status}
      className={cn(
        "trial-loom relative px-3 pt-5 pb-1",
        status === "archived" && "opacity-75 saturate-50",
        className
      )}
    >
      <i
        aria-hidden
        className="absolute inset-x-0 top-0 h-2.5 rounded-full bg-rule-strong shadow-[0_2px_0_rgb(0_0_0/0.18)]"
      />
      <i aria-hidden className="trial-warp absolute inset-x-5 top-2.5 h-2.5" />
      <div className="relative overflow-hidden rounded-[2px] bg-panel shadow-card">
        {children}
      </div>
      <div
        aria-hidden
        className="relative mx-2 flex justify-between"
        style={{ height: length }}
      >
        {Array.from({ length: ends }, (_, i) => (
          <i
            key={i}
            className={cn(
              "trial-end block w-px origin-top bg-ink-faint",
              status === "archived" &&
                "after:block after:size-1 after:-translate-x-[1.5px] after:rounded-full after:bg-ink-faint"
            )}
            style={{
              height: `${100 - ((i * 37) % 5) * 9}%`,
              rotate:
                status === "in-progress"
                  ? `${((i * 53) % 7) - 3}deg`
                  : undefined,
            }}
          />
        ))}
        {status === "in-progress" ? (
          <i className="absolute top-1 left-1/2 h-2.5 w-16 -translate-x-1/2 rounded-full bg-walnut shadow-card" />
        ) : null}
      </div>
    </div>
  );
}
