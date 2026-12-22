"use client";

import * as React from "react";
import { layTape, type TapeRole } from "@/flavors/surface/lib/tape";
import { cn } from "@/flavors/surface/lib/utils";

const subscribeNever = () => () => {};

/**
 * The tape's Today line. The server places it at the build date; after
 * hydration it moves to the visitor's today, so a page cached for weeks
 * still plays to now.
 */
export function Playhead({
  roles,
  built,
  vertical = false,
  className,
}: {
  roles: readonly TapeRole[];
  /** Where the build put it, so the first paint matches the server. */
  built: number;
  /** The tape runs top (today) to bottom: the line is horizontal. */
  vertical?: boolean;
  className?: string;
}) {
  const now = React.useSyncExternalStore(
    subscribeNever,
    () => layTape(roles, new Date()).now,
    () => built
  );
  return (
    <span
      className={cn(
        "absolute bg-signal",
        vertical ? "inset-x-0 h-px" : "inset-y-0 w-px",
        className
      )}
      style={
        vertical ? { top: `${(1 - now) * 100}%` } : { left: `${now * 100}%` }
      }
    />
  );
}
