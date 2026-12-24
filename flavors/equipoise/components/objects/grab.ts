/**
 * The pointer pattern every small object shares. A press that moves more
 * than 6 px sideways (more than it moves up or down) becomes a drag; one
 * that moves up or down is left to the browser, which scrolls (the objects
 * set `touch-action: pan-y` and never prevent a default or capture the
 * pointer). A press always ends: `pointerup` and `pointercancel` are heard
 * on the window, and a move with no button held counts as the lost
 * release. Only a mouse drag swallows the click that follows it; a touch
 * drag never does. `dragstart` is cancelled (and the objects set
 * `user-select: none`), so a drag that ends outside selects nothing.
 */

export type GrabHandlers = {
  /** The press became a drag, now `dx` px sideways from where it began. */
  drag: (dx: number, event: PointerEvent) => void;
  /** It ended: whether it had become a drag, and its sideways speed in px/s. */
  end: (dragged: boolean, vx: number) => void;
};

const THRESHOLD = 6;

export function attachGrab(
  el: HTMLElement,
  handlers: GrabHandlers
): () => void {
  let id: number | null = null;
  let type = "";
  let x0 = 0;
  let y0 = 0;
  let lastX = 0;
  let lastT = 0;
  let vx = 0;
  let dragging = false;
  let swallow = false;

  const finish = () => {
    if (id === null) return;
    id = null;
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", up);
    removeEventListener("pointercancel", up);
    if (dragging && type === "mouse") swallow = true;
    const was = dragging;
    dragging = false;
    handlers.end(was, vx);
  };

  const move = (event: PointerEvent) => {
    if (event.pointerId !== id) return;
    if (event.buttons === 0) {
      finish();
      return;
    }
    const dx = event.clientX - x0;
    const dy = event.clientY - y0;
    if (!dragging && Math.abs(dx) > THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
      dragging = true;
    }
    const dt = (event.timeStamp - lastT) / 1000;
    if (dt > 0) vx = 0.6 * vx + (0.4 * (event.clientX - lastX)) / dt;
    lastX = event.clientX;
    lastT = event.timeStamp;
    if (dragging) handlers.drag(dx, event);
  };

  const up = (event: PointerEvent) => {
    if (event.pointerId === id) finish();
  };

  const down = (event: PointerEvent) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (id !== null) finish();
    swallow = false;
    id = event.pointerId;
    type = event.pointerType;
    x0 = lastX = event.clientX;
    y0 = event.clientY;
    lastT = event.timeStamp;
    vx = 0;
    dragging = false;
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerup", up, { passive: true });
    addEventListener("pointercancel", up, { passive: true });
  };

  const click = (event: MouseEvent) => {
    if (!swallow) return;
    swallow = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  const dragstart = (event: Event) => event.preventDefault();

  el.addEventListener("pointerdown", down, { passive: true });
  el.addEventListener("click", click, { capture: true });
  el.addEventListener("dragstart", dragstart);
  return () => {
    el.removeEventListener("pointerdown", down);
    el.removeEventListener("click", click, { capture: true });
    el.removeEventListener("dragstart", dragstart);
    id = null;
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", up);
    removeEventListener("pointercancel", up);
  };
}
