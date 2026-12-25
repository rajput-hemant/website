import {
  scrubIntent,
  travelAt,
  valueAt,
} from "@/components/semantic/showcase/use-range-scrub";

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

/**
 * Lets a finger's upright swipe that starts on a native range scroll the
 * page instead of jumping the value to it. The range's own pointer input
 * is switched off (keys and assistive tech still drive it) and `host`, an
 * element holding it (its label), takes the pointer: a mouse or pen sets
 * the value from the press and drags it; a finger sets it on a tap or
 * once its move is past 8 px and mostly sideways, and a move mostly up or
 * down is left to the page. Only a press over the range's own track
 * counts, so a tap on the label's words does nothing. Each value it sets
 * is written to the range and announced with an `input` event, so the
 * instrument's binder answers it as it answers the keys. The press ends
 * on a release or cancel (on the window too), on lost capture and on a
 * move with no button held. Returns the clean-up.
 */
export function scrubRange(
  host: HTMLElement,
  range: HTMLInputElement,
  half = 8
): () => void {
  let press: { id: number; x: number; y: number; on: boolean } | null = null;
  let unwatch = () => {};
  const min = () => Number(range.min) || 0;
  const max = () => (range.max === "" ? 100 : Number(range.max));
  const step = () => Number(range.step) || 1;

  const set = (clientX: number) => {
    const box = range.getBoundingClientRect();
    const next = valueAt(
      travelAt(clientX, box.left, box.width, half),
      min(),
      max(),
      step()
    );
    if (String(next) === range.value) return;
    range.value = String(next);
    range.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const overTrack = (e: PointerEvent) => {
    const box = range.getBoundingClientRect();
    return (
      e.clientX >= box.left - 4 &&
      e.clientX <= box.right + 4 &&
      e.clientY >= box.top - 6 &&
      e.clientY <= box.bottom + 6
    );
  };
  const end = () => {
    if (!press) return;
    const { id } = press;
    press = null;
    unwatch();
    unwatch = () => {};
    document.documentElement.style.removeProperty("user-select");
    if (host.hasPointerCapture(id)) host.releasePointerCapture(id);
  };
  const capture = (id: number) => {
    try {
      host.setPointerCapture(id);
    } catch {
      // The pointer is already gone; the window listeners still end it.
    }
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || range.disabled || !overTrack(e)) return;
    end();
    const touch = e.pointerType === "touch";
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, on: !touch };
    document.documentElement.style.setProperty("user-select", "none");
    unwatch = watchPress(
      e.pointerId,
      (up) => {
        const p = press;
        if (
          p &&
          !p.on &&
          scrubIntent(up.clientX - p.x, up.clientY - p.y) === "wait"
        )
          set(up.clientX);
        end();
      },
      end
    );
    if (!touch) {
      e.preventDefault();
      capture(e.pointerId);
      range.focus({ preventScroll: true });
      set(e.clientX);
    }
  };
  const move = (e: PointerEvent) => {
    const p = press;
    if (!p || p.id !== e.pointerId) return;
    if (e.buttons === 0) return end();
    if (!p.on) {
      const intent = scrubIntent(e.clientX - p.x, e.clientY - p.y);
      if (intent === "scroll") return end();
      if (intent === "wait") return;
      p.on = true;
      capture(e.pointerId);
    }
    set(e.clientX);
  };
  const lost = () => {
    if (press?.on) end();
  };
  const noDrag = (e: Event) => e.preventDefault();

  range.style.pointerEvents = "none";
  host.style.touchAction = "pan-y";
  host.addEventListener("pointerdown", down);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointercancel", end);
  host.addEventListener("lostpointercapture", lost);
  host.addEventListener("dragstart", noDrag);
  return () => {
    end();
    host.removeEventListener("pointerdown", down);
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointercancel", end);
    host.removeEventListener("lostpointercapture", lost);
    host.removeEventListener("dragstart", noDrag);
    range.style.pointerEvents = "";
    host.style.touchAction = "";
  };
}
