"use client";

import * as React from "react";
import {
  currentHour,
  heldHour,
  subscribeHour,
} from "@/flavors/raking/lib/garden/hour";

const subscribe = (onChange: () => void) => {
  const off = subscribeHour(onChange);
  // The visitor's own hour moves on by itself.
  const timer = setInterval(onChange, 60_000);
  return () => {
    off();
    clearInterval(timer);
  };
};

/** The hour the garden is lit at, and whether the dial holds it; -1 during SSR. */
export function useHour(): { hour: number; held: boolean } {
  const hour = React.useSyncExternalStore(
    subscribe,
    () => Math.round(currentHour() * 4) / 4,
    () => -1
  );
  const held = React.useSyncExternalStore(
    subscribe,
    () => heldHour() !== null,
    () => false
  );
  return { hour, held };
}
