/**
 * "Throw it again": the caption's button asks the scene to throw the pot
 * on show once more. A listener set, so the page never imports the scene.
 */
const listeners = new Set<() => void>();

export function rethrow() {
  for (const listener of listeners) listener();
}

export function onRethrow(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
