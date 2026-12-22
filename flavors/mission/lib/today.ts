"use client";

import * as React from "react";

/**
 * Today, on the client. Every route is prerendered, so the server's reading
 * of the mission clock is the build's; this store gives the client the real
 * day after hydration (the server snapshot is null, so the first client
 * render matches the HTML) and moves it on once an hour and when the tab
 * comes back. Text only: no frames, no layout.
 */
const HOUR = 3_600_000;

let today: Date | null = null;
const listeners = new Set<() => void>();
let timer = 0;

function refresh() {
  const next = new Date();
  // Same calendar day: keep the snapshot, so nothing re-renders.
  if (today && today.toDateString() === next.toDateString()) return;
  today = next;
  for (const listener of listeners) listener();
}

const onVisible = () => {
  if (document.visibilityState === "visible") refresh();
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    refresh();
    timer = window.setInterval(refresh, HOUR);
    document.addEventListener("visibilitychange", onVisible);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    }
  };
}

const snapshot = () => {
  today ??= new Date();
  return today;
};
const serverSnapshot = () => null;

/** The client's today after hydration; null on the server and while hydrating. */
export function useToday(): Date | null {
  return React.useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
