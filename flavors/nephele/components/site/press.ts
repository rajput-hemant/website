/**
 * Watches one press until it really ends, wherever the pointer is let go.
 * A press that leaves its surface before it is captured would send its
 * pointerup elsewhere and stay "held", so the release and the cancel are
 * heard on the window. `up` gets the release (its target says where it
 * landed), `cancel` a cancelled press. Either one stops the watch; the
 * returned function stops it early (the binder's clean-up or a lost
 * release). Nothing is left listening once the press is over.
 */
export function watchPress(
  id: number,
  up: (event: PointerEvent) => void,
  cancel: () => void
): () => void {
  const stop = () => {
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
  };
  function onUp(event: PointerEvent) {
    if (event.pointerId !== id) return;
    stop();
    up(event);
  }
  function onCancel(event: PointerEvent) {
    if (event.pointerId !== id) return;
    stop();
    cancel();
  }
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
  return stop;
}

/**
 * True when a move says the button was let go without a release reaching
 * us (outside the window, or swallowed): no button is down any more. A
 * finger in contact reports its button down, so this is a mouse or a pen.
 */
export const releaseLost = (event: PointerEvent) => event.buttons === 0;

/**
 * Makes a drag surface a surface: a press on it never starts a text
 * selection or a native drag and drop, either of which would take the
 * pointer's later events. Returns the clean-up.
 */
export function guardSurface(surface: HTMLElement): () => void {
  const noDrag = (event: DragEvent) => event.preventDefault();
  surface.style.userSelect = "none";
  surface.style.webkitUserSelect = "none";
  surface.addEventListener("dragstart", noDrag);
  return () => {
    surface.removeEventListener("dragstart", noDrag);
    surface.style.userSelect = "";
    surface.style.webkitUserSelect = "";
  };
}
