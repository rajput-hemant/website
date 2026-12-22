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
  className,
}: {
  roles: readonly TapeRole[];
  /** Where the build put it, so the first paint matches the server. */
  built: number;
  className?: string;
}) {
  const now = React.useSyncExternalStore(
    subscribeNever,
    () => layTape(roles, new Date()).now,
    () => built
  );
  return (
    <span
      className={cn("absolute inset-y-0 w-px bg-signal", className)}
      style={{ left: `${now * 100}%` }}
    />
  );
}
