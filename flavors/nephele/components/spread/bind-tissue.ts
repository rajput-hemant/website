import {
  easeLift,
  flatStrips,
  poseVars,
  RESTING,
  tissuePoses,
} from "@/flavors/nephele/lib/tissue";

/** How long the button's lift or lowering takes, ms. */
const TURN_MS = 760;

type PoseKey = keyof ReturnType<typeof poseVars>;
const KEYS: readonly PoseKey[] = ["--x", "--z", "--b", "--o", "--i", "--s"];

/**
 * Binds the tissue guard over a plate: the button beside the plate lifts
 * it off and lays it back, and on a pointer the sheet itself can be drawn
 * toward the spine by its free edge (a tap lifts it too). The pointer is
 * taken by the sheet's flat hit surface, never by the turned strips, so
 * the sheet answers the same after any number of lifts. A finger moving
 * mostly up or down is left to scroll the page. Raised, the tissue lets
 * the pointer through to the sky beneath, where it is the wind. With
 * motion off the sheet goes straight to where it is sent. Returns the
 * clean-up.
 */
export function bindTissue(tissue: HTMLElement): () => void {
  const strips = [...tissue.querySelectorAll<HTMLElement>("[data-strip]")];
  const hit = tissue.querySelector<HTMLElement>("[data-tissue-hit]");
  const verso = tissue.closest(".nf-verso");
  const button = verso?.querySelector<HTMLButtonElement>(
    "[data-tissue-toggle]"
  );
  if (strips.length === 0 || !hit) return () => {};

  let lift = RESTING;
  let frame = 0;
  let lying = -1;
  const written: string[][] = strips.map(() => []);

  const apply = (next: number) => {
    lift = Math.max(0, Math.min(1, next));
    const poses = tissuePoses(lift, strips.length);
    for (let k = 0; k < strips.length; k++) {
      const pose = poses[k];
      const strip = strips[k];
      const was = written[k];
      if (!pose || !strip || !was) continue;
      const vars = poseVars(pose);
      for (let j = 0; j < KEYS.length; j++) {
        const key = KEYS[j];
        if (!key) continue;
        const text = vars[key];
        if (was[j] === text) continue;
        was[j] = text;
        strip.style.setProperty(key, text);
      }
    }
    // The strips still lying on the plate are drawn as one whole sheet,
    // so no seam crosses them; only the curl is strips.
    const flat = flatStrips(poses);
    if (flat !== lying) {
      lying = flat;
      tissue.style.setProperty("--flat-n", String(flat));
      for (let k = 0; k < strips.length; k++)
        strips[k]?.toggleAttribute("data-under", k < flat);
    }
    tissue.toggleAttribute("data-flat", flat >= strips.length);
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
      hit.setPointerCapture(e.pointerId);
    }
    const width = hit.getBoundingClientRect().width || 1;
    apply(press.from + dx / (width * 0.85));
  };
  const up = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id) return;
    const dragged = press.dragging;
    press = null;
    if (hit.hasPointerCapture(e.pointerId))
      hit.releasePointerCapture(e.pointerId);
    if (dragged) animate(lift > 0.4 ? 1 : RESTING);
    else toggle();
  };
  const cancel = () => {
    if (press?.dragging) animate(RESTING);
    press = null;
  };

  hit.addEventListener("pointerdown", down);
  hit.addEventListener("pointermove", move);
  hit.addEventListener("pointerup", up);
  hit.addEventListener("pointercancel", cancel);
  button?.addEventListener("click", toggle);

  return () => {
    if (frame) cancelAnimationFrame(frame);
    hit.removeEventListener("pointerdown", down);
    hit.removeEventListener("pointermove", move);
    hit.removeEventListener("pointerup", up);
    hit.removeEventListener("pointercancel", cancel);
    button?.removeEventListener("click", toggle);
  };
}
