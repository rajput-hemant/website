/**
 * Sliding an element into or out of the beam by hand, bound after idle.
 * The checkbox stays the control: a drag up past the beam ticks it, a drag
 * down unticks it, and the click that ends a drag is swallowed so it does
 * not toggle back. A finger's sideways swipe is left alone. Returns the
 * unbind.
 */
export function bindRail(root: ParentNode): () => void {
  const rail = root.querySelector<HTMLElement>("[data-rail]");
  if (!rail) return () => {};
  let carrier: HTMLElement | null = null;
  let input: HTMLInputElement | null = null;
  let id = -1;
  let startY = 0;
  let startX = 0;
  let dragging = false;
  let swallow = false;
  const LIMIT = 18;

  const down = (event: PointerEvent) => {
    if (id !== -1 || event.button !== 0 || !(event.target instanceof Element))
      return;
    carrier = event.target.closest<HTMLElement>("[data-rail-carrier]");
    input = carrier?.querySelector<HTMLInputElement>("input") ?? null;
    if (!carrier || !input) return;
    id = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    dragging = false;
  };
  const move = (event: PointerEvent) => {
    if (event.pointerId !== id || !carrier || !input) return;
    const dy = event.clientY - startY;
    const dx = event.clientX - startX;
    if (!dragging) {
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8) {
        id = -1;
        return;
      }
      if (Math.abs(dy) < 6) return;
      dragging = true;
      carrier.dataset.dragging = "";
      carrier.setPointerCapture(id);
    }
    const into = dy < -LIMIT;
    const out = dy > LIMIT;
    if ((into && !input.checked) || (out && input.checked)) {
      input.checked = into;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      startY = event.clientY;
    }
  };
  const up = (event: PointerEvent) => {
    if (event.pointerId !== id) return;
    id = -1;
    if (carrier) delete carrier.dataset.dragging;
    if (dragging) swallow = true;
    dragging = false;
  };
  const click = (event: MouseEvent) => {
    if (!swallow) return;
    swallow = false;
    event.preventDefault();
  };
  rail.addEventListener("pointerdown", down);
  rail.addEventListener("pointermove", move);
  rail.addEventListener("pointerup", up);
  rail.addEventListener("pointercancel", up);
  rail.addEventListener("click", click, true);
  return () => {
    rail.removeEventListener("pointerdown", down);
    rail.removeEventListener("pointermove", move);
    rail.removeEventListener("pointerup", up);
    rail.removeEventListener("pointercancel", up);
    rail.removeEventListener("click", click, true);
  };
}
