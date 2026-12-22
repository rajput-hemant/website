import { easeLift, RESTING, tissueBends } from "@/flavors/nephele/lib/tissue";

/** How long the button's lift or lowering takes, ms. */
const TURN_MS = 760;

/**
 * Binds the tissue guard over a plate: the button beside the plate lifts
 * it off and lays it back, and on a pointer the sheet itself can be drawn
 * toward the spine by its free edge (a tap lifts or lowers it too). A
 * finger moving mostly up or down is left to scroll the page. Raised, the
 * tissue lets the pointer through to the sky beneath, where it is the
 * wind. With motion off the sheet goes straight to where it is sent.
 * Returns the clean-up.
 */
export function bindTissue(tissue: HTMLElement): () => void {
  const strips = [...tissue.querySelectorAll<HTMLElement>("[data-strip]")];
  const verso = tissue.closest(".nf-verso");
  const button = verso?.querySelector<HTMLButtonElement>(
    "[data-tissue-toggle]"
  );
  if (strips.length === 0) return () => {};

  let lift = RESTING;
  let frame = 0;
  let written: string[] = [];

  const apply = (next: number) => {
    lift = Math.max(0, Math.min(1, next));
    const bends = tissueBends(lift, strips.length);
    for (let k = 0; k < strips.length; k++) {
      const text = `${(bends[k] ?? 0).toFixed(1)}deg`;
      if (written[k] === text) continue;
      written[k] = text;
      strips[k]?.style.setProperty("--b", text);
    }
    const raised = lift > 0.5;
    tissue.toggleAttribute("data-lifted", raised);
    button?.setAttribute("aria-pressed", raised ? "true" : "false");
  };

  const animate = (to: number) => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (document.documentElement.dataset.motion !== "on") {
      apply(to);
      return;
    }
    const from = lift;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / TURN_MS);
      apply(easeLift(from, to, t));
      frame = t < 1 ? requestAnimationFrame(step) : 0;
    };
    frame = requestAnimationFrame(step);
  };

  const toggle = () => animate(lift > 0.5 ? RESTING : 1);

  let press: {
    id: number;
    x: number;
    y: number;
    from: number;
    dragging: boolean;
    touch: boolean;
  } | null = null;

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || lift > 0.5) return;
    press = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      from: lift,
      dragging: false,
      touch: e.pointerType === "touch",
    };
  };
  const move = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id) return;
    const dx = e.clientX - press.x;
    const dy = e.clientY - press.y;
    if (!press.dragging) {
      const threshold = press.touch ? 10 : 4;
      if (Math.hypot(dx, dy) < threshold) return;
      if (press.touch && Math.abs(dy) > Math.abs(dx)) {
        press = null;
        return;
      }
      press.dragging = true;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      tissue.setPointerCapture(e.pointerId);
    }
    const width = tissue.getBoundingClientRect().width || 1;
    apply(press.from + dx / (width * 0.85));
  };
  const up = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id) return;
    const dragged = press.dragging;
    press = null;
    if (tissue.hasPointerCapture(e.pointerId))
      tissue.releasePointerCapture(e.pointerId);
    if (dragged) animate(lift > 0.4 ? 1 : RESTING);
    else toggle();
  };
  const cancel = () => {
    if (press?.dragging) animate(RESTING);
    press = null;
  };

  tissue.style.touchAction = "pan-y";
  tissue.addEventListener("pointerdown", down);
  tissue.addEventListener("pointermove", move);
  tissue.addEventListener("pointerup", up);
  tissue.addEventListener("pointercancel", cancel);
  button?.addEventListener("click", toggle);
  tissue.setAttribute("data-bound", "");

  return () => {
    if (frame) cancelAnimationFrame(frame);
    tissue.removeEventListener("pointerdown", down);
    tissue.removeEventListener("pointermove", move);
    tissue.removeEventListener("pointerup", up);
    tissue.removeEventListener("pointercancel", cancel);
    button?.removeEventListener("click", toggle);
    tissue.style.touchAction = "";
    tissue.removeAttribute("data-bound");
    written = [];
  };
}
