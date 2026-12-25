/**
 * What the page asks of the live bath from its buttons (the keyboard's and
 * the screen reader's way in; the pointer works the bath directly): a drop
 * of ink, a line of the stylus, a pass of the comb, or the sheet pulled
 * again from a clean bath.
 * The bath takes a request on its next frame.
 */
export type BathRequest = "drop" | "line" | "comb" | "again" | "pull";

let pending: BathRequest | null = null;
const listeners = new Set<() => void>();

export function request(what: BathRequest) {
  pending = what;
  for (const listener of listeners) listener();
}

/** The waiting request, once: taking it clears it. */
export function takeRequest(): BathRequest | null {
  const what = pending;
  pending = null;
  return what;
}

export function onRequest(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
