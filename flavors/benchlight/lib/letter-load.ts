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
