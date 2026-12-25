import { scrubRange } from "@/flavors/nephele/components/site/press";
import {
  exposed,
  FULL_MINUTES,
  minutesOf,
  noteOf,
  stepped,
} from "@/flavors/nephele/lib/cyanotype";

/** A press shorter than this is a tap: it gives a step, not a hold. */
const TAP_MS = 220;

/**
 * Binds the sun print: holding the button exposes the sheet for as long
 * as it is held (a frame loop that runs only while held and stops at a
 * full dose); a tap, or Enter or Space, gives a quarter; the slider sets
 * the minutes outright, back to none for a fresh sheet. With motion off a
 * hold is a step too, so nothing animates. At a full dose the sheet is
 * fixed and washed. Returns the clean-up.
 */
export function bindCyanotype(figure: HTMLElement): () => void {
  const button = figure.querySelector<HTMLButtonElement>("[data-cyan-expose]");
  const range = figure.querySelector<HTMLInputElement>("[data-cyan-range]");
  const note = figure.querySelector<HTMLElement>("[data-cyan-note]");
  if (!button || !range) return () => {};

  let dose = 0;
  let frame = 0;
  let hold: { id: number; at: number; from: number; last: number } | null =
    null;
  let written = "";

  const write = (next: number) => {
    dose = Math.max(0, Math.min(1, next));
    const text = dose.toFixed(3);
    if (text !== written) {
      written = text;
      figure.style.setProperty("--dose", text);
    }
    figure.toggleAttribute("data-fixed", dose >= 1);
    const minutes = String(minutesOf(dose));
    if (range.value !== minutes) range.value = minutes;
    const said = noteOf(dose);
    range.setAttribute("aria-valuetext", said);
    if (note && note.textContent !== said) note.textContent = said;
  };

  const stop = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    figure.removeAttribute("data-exposing");
  };
  const tick = (now: number) => {
    if (!hold) {
      frame = 0;
      return;
    }
    write(exposed(dose, now - hold.last));
    hold.last = now;
    if (dose >= 1) {
      stop();
      return;
    }
    frame = requestAnimationFrame(tick);
  };

  const live = () => document.documentElement.dataset.motion === "on";

  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const now = performance.now();
    hold = { id: e.pointerId, at: now, from: dose, last: now };
    button.setPointerCapture(e.pointerId);
    if (!live()) return;
    figure.setAttribute("data-exposing", "");
    if (!frame) frame = requestAnimationFrame(tick);
  };
  const up = (e: PointerEvent) => {
    if (!hold || e.pointerId !== hold.id) return;
    const short = performance.now() - hold.at < TAP_MS;
    const from = hold.from;
    hold = null;
    stop();
    if (button.hasPointerCapture(e.pointerId))
      button.releasePointerCapture(e.pointerId);
    if (short || !live()) write(Math.max(dose, stepped(from)));
  };
  const cancel = () => {
    hold = null;
    stop();
  };
  // A click from the keyboard (no pointer press before it) gives a step.
  const click = (e: MouseEvent) => {
    if (e.detail === 0) write(stepped(dose));
  };
  const input = () => write(Number(range.value) / FULL_MINUTES);
  const menu = (e: Event) => e.preventDefault();

  button.addEventListener("pointerdown", down);
  button.addEventListener("pointerup", up);
  button.addEventListener("pointercancel", cancel);
  button.addEventListener("lostpointercapture", cancel);
  button.addEventListener("click", click);
  button.addEventListener("contextmenu", menu);
  const host = range.closest("label") ?? range.parentElement;
  const unscrub = host ? scrubRange(host, range) : () => {};
  range.addEventListener("input", input);
  return () => {
    stop();
    button.removeEventListener("pointerdown", down);
    button.removeEventListener("pointerup", up);
    button.removeEventListener("pointercancel", cancel);
    button.removeEventListener("lostpointercapture", cancel);
    button.removeEventListener("click", click);
    button.removeEventListener("contextmenu", menu);
    range.removeEventListener("input", input);
    unscrub();
  };
}
