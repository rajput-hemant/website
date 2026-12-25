import type { Line } from "./panel";

/**
 * The length of the letter on the counter's order pad, for the test panel
 * beside it. The new-letter composer writes it; nothing else does.
 */
let length = 0;
const listeners = new Set<() => void>();

export const letterLoad = {
  get: () => length,
  set: (next: number) => {
    if (next === length) return;
    length = next;
    for (const listener of listeners) listener();
  },
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

/**
 * The line from the pad to the counter, for the panel's line meter: the
 * new-letter composer throws it on Send and sets it from the site's answer.
 */
let line: Line = "off";
const lineListeners = new Set<() => void>();

export const counterLine = {
  get: (): Line => line,
  set: (next: Line) => {
    if (next === line) return;
    line = next;
    for (const listener of lineListeners) listener();
  },
  subscribe: (listener: () => void) => {
    lineListeners.add(listener);
    return () => {
      lineListeners.delete(listener);
    };
  },
};
