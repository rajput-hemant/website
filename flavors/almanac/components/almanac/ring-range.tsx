"use client";

import * as React from "react";
import { cn } from "@/flavors/almanac/lib/utils";

import {
  useRangeScrub,
  valueAt,
} from "@/components/semantic/showcase/use-range-scrub";

type RingRangeProps = Omit<React.ComponentProps<"input">, "type"> & {
  min: number;
  max: number;
  step?: number;
  /** A value the pointer chose on the track (keys still use `onChange`). */
  onValue: (value: number) => void;
};

/** Half the ring range's thumb (0.875rem wide), in CSS px. */
const THUMB_HALF = 7;

/**
 * The almanac's ticked range, under a pointer that reads like a scale: a
 * mouse or pen sets the value from the press on, a finger only on a tap or
 * once it moves sideways, so an upright swipe that starts on the range
 * scrolls the page and leaves the value alone. The input itself keeps the
 * keys and assistive tech.
 */
export function RingRange({
  onValue,
  className,
  min,
  max,
  step = 1,
  ...props
}: RingRangeProps) {
  const input = React.useRef<HTMLInputElement>(null);
  const scrub = useRangeScrub({
    half: THUMB_HALF,
    onScrub: (share) => {
      // A disabled range (or one in a disabled fieldset) takes nothing.
      if (!input.current || input.current.matches(":disabled")) return;
      onValue(valueAt(share, min, max, step));
    },
  });
  return (
    <span {...scrub} className="block cursor-pointer touch-pan-y">
      <input
        {...props}
        ref={input}
        type="range"
        min={min}
        max={max}
        step={step}
        className={cn("ring-range pointer-events-none", className)}
      />
    </span>
  );
}
