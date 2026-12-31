import {
  benchReadout,
  placeOf,
  rayPath,
  SLIDE,
  traceBench,
  type BenchLens,
} from "@/flavors/lens/lib/bench";

/** How long an element takes to stand up or fold down (the CSS transition). */
const SETTLE_MS = 540;
/** One arrow key slides an element this share of its slot. */
const KEY_STEP = 0.07;
/** Pixels of vertical drag that stand an element up or fold it down. */
const LIMIT = 18;

/**
 * The bench's hands, bound after idle. The checkbox stays the control for
 * in and out: a drag up past the beam ticks it, a drag down unticks it, and
 * the click that ends a drag is swallowed so it does not toggle back. A
 * drag sideways (or the arrow keys on a focused element) slides it along
 * the bar instead. Whatever moves, the beam is traced again through the
 * elements in it and drawn, the caustic set where it comes to a point and
 * the spot on the image plane sized by how far off focus it is.
 *
 * Nothing runs at rest: the beam is redrawn on a change, and while an
 * element stands up or folds down a short frame loop follows it, then
 * stops. Returns the unbind.
 */
export function bindRail(root: ParentNode): () => void {
  const rail = root.querySelector<HTMLElement>("[data-rail]");
  if (!rail) return () => {};
  const items = [...rail.querySelectorAll<HTMLElement>(".rail-element")];
  const inputs = items.map((item) => item.querySelector("input"));
  const rays = [...rail.querySelectorAll<SVGPathElement>("[data-rail-ray]")];
  const focusEl = rail.querySelector<HTMLElement>("[data-rail-focus]");
  const spotEl = rail.querySelector<HTMLElement>("[data-rail-spot]");
  const readout = rail.querySelector<HTMLElement>("[data-rail-readout]");
  const shifts = items.map(() => 0);
  const count = items.length;
  /* How far each element stands in the beam, 0 folded to 1 upright: its power follows. */
  const stand: number[] = inputs.map((box) => (box?.checked ? 1 : 0));

  const lenses = (): BenchLens[] => {
    const out: BenchLens[] = [];
    items.forEach((item, i) => {
      const k = stand[i] ?? 0;
      if (k <= 0) return;
      out.push({
        x: placeOf(i, count, shifts[i] ?? 0),
        f: (Number(item.dataset.focal) || 1) / k,
      });
    });
    return out;
  };

  /** Traces and draws the beam; `say` also updates the spoken readout. */
  const draw = (say: boolean) => {
    const inBeam = lenses();
    const trace = traceBench(inBeam);
    const upright = inputs.filter((box) => box?.checked).length;
    trace.rays.forEach((points, i) =>
      rays[i]?.setAttribute("d", rayPath(points))
    );
    if (focusEl) {
      focusEl.hidden = trace.focus === null;
      if (trace.focus) {
        focusEl.style.setProperty("--fx", String(trace.focus[0]));
      }
    }
    spotEl?.style.setProperty("--spot", trace.spot.toFixed(3));
    if (say && readout) {
      const text = benchReadout(trace, upright);
      if (readout.textContent !== text) readout.textContent = text;
    }
  };

  /*
   * A short loop while an element stands up or folds down, so the beam bends
   * as the glass rises into it; then it stops. With motion off it snaps.
   */
  let frame = 0;
  let last = 0;
  const still = () =>
    document.documentElement.dataset.motion !== "on" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  const settle = (now: number) => {
    const step = (now - last) / SETTLE_MS;
    last = now;
    let moving = false;
    inputs.forEach((box, i) => {
      const goal = box?.checked ? 1 : 0;
      const k = stand[i] ?? goal;
      const next =
        goal > k ? Math.min(goal, k + step) : Math.max(goal, k - step);
      stand[i] = next;
      if (next !== goal) moving = true;
    });
    return moving;
  };
  const follow = () => {
    if (still()) {
      inputs.forEach((box, i) => (stand[i] = box?.checked ? 1 : 0));
      draw(true);
      return;
    }
    if (frame) return;
    last = performance.now();
    const tick = (now: number) => {
      const moving = settle(now);
      draw(false);
      frame = moving ? requestAnimationFrame(tick) : 0;
      if (!moving) draw(true);
    };
    frame = requestAnimationFrame(tick);
  };

  const slide = (i: number, shift: number) => {
    const next = Math.min(SLIDE, Math.max(-SLIDE, shift));
    if (next === shifts[i]) return false;
    shifts[i] = next;
    items[i]?.style.setProperty("--shift", next.toFixed(4));
    return true;
  };

  let carrier: HTMLElement | null = null;
  let input: HTMLInputElement | null = null;
  let index = -1;
  let id = -1;
  let startY = 0;
  let startX = 0;
  let startShift = 0;
  let slotWidth = 1;
  let onGlass = false;
  let mode: "none" | "lift" | "slide" = "none";
  let swallow = false;

  const down = (event: PointerEvent) => {
    // A new press means any click a drag left behind has come or never will
    // (a finger's drag is followed by none), so it can no longer be eaten.
    swallow = false;
    if (id !== -1 || event.button !== 0 || !(event.target instanceof Element))
      return;
    carrier = event.target.closest<HTMLElement>("[data-rail-carrier]");
    input = carrier?.querySelector<HTMLInputElement>("input") ?? null;
    const item = carrier?.closest<HTMLElement>(".rail-element") ?? null;
    index = item ? items.indexOf(item) : -1;
    if (!carrier || !input || !item || index < 0) return;
    id = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    startShift = shifts[index] ?? 0;
    slotWidth = Math.max(1, item.getBoundingClientRect().width);
    // The checkbox lies over the glass, so ask where the glass is.
    const glass = item.querySelector(".rail-glass")?.getBoundingClientRect();
    onGlass =
      glass !== undefined &&
      event.clientX >= glass.left &&
      event.clientX <= glass.right &&
      event.clientY >= glass.top - 24 &&
      event.clientY <= glass.bottom;
    mode = "none";
    // The release may land off the bench (a press that leaves before it is
    // captured), so hear it on the window until the gesture ends.
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };
  const move = (event: PointerEvent) => {
    if (event.pointerId !== id || !carrier || !input) return;
    // No button held: the release was lost, so this is a hover, not a drag.
    if (event.pointerType !== "touch" && event.buttons === 0) {
      up(event);
      return;
    }
    const dy = event.clientY - startY;
    const dx = event.clientX - startX;
    if (mode === "none") {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      mode = Math.abs(dx) > Math.abs(dy) ? "slide" : "lift";
      // Off the glass, a finger's vertical swipe is the page's scroll.
      if (mode === "lift" && event.pointerType === "touch" && !onGlass) {
        id = -1;
        mode = "none";
        return;
      }
      carrier.dataset.dragging = "";
      items[index]?.toggleAttribute("data-sliding", mode === "slide");
      try {
        carrier.setPointerCapture(id);
      } catch {
        // The pointer is already gone; the drag ends on its own.
      }
    }
    if (mode === "slide") {
      if (slide(index, startShift + dx / slotWidth)) draw(false);
      return;
    }
    const into = dy < -LIMIT;
    const out = dy > LIMIT;
    if ((into && !input.checked) || (out && input.checked)) {
      input.checked = into;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      startY = event.clientY;
    }
  };
  function up(event: PointerEvent) {
    if (event.pointerId !== id) return;
    id = -1;
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    if (carrier) delete carrier.dataset.dragging;
    items[index]?.removeAttribute("data-sliding");
    // Only a mouse or pen release is followed by a click to swallow.
    if (mode !== "none")
      swallow = event.type === "pointerup" && event.pointerType !== "touch";
    if (mode === "slide") draw(true);
    mode = "none";
  }
  const noNativeDrag = (event: DragEvent) => event.preventDefault();
  const click = (event: MouseEvent) => {
    if (!swallow) return;
    swallow = false;
    event.preventDefault();
  };
  const change = (event: Event) => {
    if (!(event.target instanceof HTMLInputElement)) return;
    if (!inputs.includes(event.target)) return;
    follow();
  };
  const key = (event: KeyboardEvent) => {
    if (!(event.target instanceof HTMLInputElement)) return;
    const i = inputs.indexOf(event.target);
    if (i < 0) return;
    const step =
      event.key === "ArrowRight"
        ? KEY_STEP
        : event.key === "ArrowLeft"
          ? -KEY_STEP
          : 0;
    if (step === 0) return;
    event.preventDefault();
    if (slide(i, (shifts[i] ?? 0) + step)) draw(true);
  };

  rail.addEventListener("pointerdown", down);
  rail.addEventListener("pointermove", move);
  rail.addEventListener("click", click, true);
  rail.addEventListener("dragstart", noNativeDrag);
  rail.addEventListener("change", change);
  rail.addEventListener("keydown", key);
  // The browser may have restored the checkboxes before this bound.
  draw(true);
  // Bound: the rail's hands answer from here on (tests wait on it).
  rail.toggleAttribute("data-rail-bound", true);
  return () => {
    rail.removeAttribute("data-rail-bound");
    cancelAnimationFrame(frame);
    frame = 0;
    rail.removeEventListener("pointerdown", down);
    rail.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    rail.removeEventListener("click", click, true);
    rail.removeEventListener("dragstart", noNativeDrag);
    rail.removeEventListener("change", change);
    rail.removeEventListener("keydown", key);
  };
}
