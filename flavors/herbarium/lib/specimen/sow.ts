/**
 * Asks the live scene to grow the specimen on show again from seed. The
 * sheet's "Sow again" button calls `sow()`; the scene listens while it is
 * mounted. Nothing listens without the scene, so the button is shown only
 * once the scene is live.
 */
const listeners = new Set<() => void>();

export function sow() {
  for (const listener of listeners) listener();
}

export function onSow(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
