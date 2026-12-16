"use client";

import * as React from "react";

/**
 * Calls `onDwell(value)` once the pointer or focus has rested on an item for
 * `ms`, so sweeping across a list does not restart a growth for every row
 * it crosses. The pending timer is cleared on leave and on unmount.
 */
export function useDwell<T>(onDwell: (value: T) => void, ms = 220) {
  const timer = React.useRef<number | undefined>(undefined);
  React.useEffect(() => () => window.clearTimeout(timer.current), []);
  const enter = (value: T) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => onDwell(value), ms);
  };
  const leave = () => window.clearTimeout(timer.current);
  return { enter, leave };
}
