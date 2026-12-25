import {
  guardSurface,
  releaseLost,
  scrubRange,
  watchPress,
} from "@/flavors/nephele/components/site/press";
import {
  condensed,
  EXP_MAX,
  EXP_MIN,
  EXP_REST,
  EXP_THRESHOLD,
  ratioOf,
  stateOf,
} from "@/flavors/nephele/lib/chamber";

/** Hundredths of expansion for drawing the whole width of the jar. */
const SPAN = 60;

/**
 * Binds the cloud chamber: the piston is the slider (the keyboard's way)
 * or a sideways draw across the jar, right to expand, left to relax.
 * Expanding past the threshold condenses the tracks; while they form
 * they come up from the source outward (each droplet's own delay, a CSS
 * transition, so no frame loop). A tap on the jar or "Expand again"
 * relaxes it at once and expands it to rest, so the tracks form again.
 * Hovering or focusing a study's case marks its track. A finger moving
 * mostly up or down is left to scroll. Returns the clean-up.
 */
export function bindChamber(root: HTMLElement): () => void {
  const surface = root.querySelector<HTMLElement>("[data-ch-surface]");
  const range = root.querySelector<HTMLInputElement>("[data-ch-range]");
  const ratio = root.querySelector<HTMLElement>("[data-ch-ratio]");
  const state = root.querySelector<HTMLElement>("[data-ch-state]");
  const again = root.querySelector<HTMLButtonElement>("[data-ch-expand]");
  if (!surface || !range) return () => {};

  let exp = Number(root.dataset.exp) || EXP_REST;
  let timer = 0;

  // The register's works caught on this expansion: relaxing the chamber
  // below the threshold clears it, and the next expansion catches the
  // next few (they are switched while nothing shows, so they condense).
  const crossings = [
    ...root.querySelectorAll<SVGGElement>("[data-round], [data-label-round]"),
  ];
  const caught = [...root.querySelectorAll<HTMLElement>("[data-ch-caught]")];
  const count = root.querySelector<HTMLElement>("[data-ch-round]");
  const rounds = Number(
    root.querySelector<HTMLElement>("[data-ch-rounds]")?.dataset.chRounds ?? 0
  );
  let round = 0;
  const showRound = (next: number) => {
    round = next;
    for (const g of crossings)
      g.toggleAttribute(
        "data-on",
        Number(g.dataset.round ?? g.dataset.labelRound) === round
      );
    for (const li of caught) li.hidden = Number(li.dataset.chCaught) !== round;
    if (count) count.textContent = String(round + 1);
  };

  const write = (next: number, forming: boolean) => {
    const was = exp;
    exp = Math.min(EXP_MAX, Math.max(EXP_MIN, Math.round(next)));
    // The wave from the source only when the vapour starts to condense.
    root.toggleAttribute(
      "data-forming",
      forming || (was < EXP_THRESHOLD && exp >= EXP_THRESHOLD)
    );
    if (rounds > 1 && was >= EXP_THRESHOLD && exp < EXP_THRESHOLD)
      showRound((round + 1) % rounds);
    root.dataset.exp = String(exp);
    root.style.setProperty("--c", String(condensed(exp)));
    range.value = String(exp);
    range.setAttribute("aria-valuetext", `${ratioOf(exp)}, ${stateOf(exp)}`);
    if (ratio) ratio.textContent = ratioOf(exp);
    if (state) state.textContent = stateOf(exp);
  };

  /** Relaxes the chamber at once, then expands it to rest on the next frame's style. */
  const expandAgain = () => {
    window.clearTimeout(timer);
    root.setAttribute("data-snap", "");
    write(EXP_MIN, false);
    // Reading a box flushes the relaxed style, so the expansion transitions from it.
    void root.getBoundingClientRect();
    root.removeAttribute("data-snap");
    timer = window.setTimeout(() => write(EXP_REST, true), 60);
  };

  let press: {
    id: number;
    x: number;
    y: number;
    from: number;
    on: boolean;
    touch: boolean;
  } | null = null;
  let unwatch = () => {};

  const finish = (up: PointerEvent | null) => {
    if (!press) return;
    const { id, on } = press;
    press = null;
    unwatch();
    unwatch = () => {};
    root.removeAttribute("data-drawing");
    if (surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
    if (on || !up) return;
    const at = up.target;
    if (at instanceof Node && surface.contains(at)) expandAgain();
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    finish(null);
    press = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      from: exp,
      on: false,
      touch: e.pointerType === "touch",
    };
    unwatch = watchPress(
      e.pointerId,
      (up) => finish(up),
      () => finish(null)
    );
  };
  const move = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id) return;
    if (!press.touch && releaseLost(e)) {
      finish(null);
      return;
    }
    const dx = e.clientX - press.x;
    const dy = e.clientY - press.y;
    if (!press.on) {
      if (Math.hypot(dx, dy) < (press.touch ? 10 : 4)) return;
      if (press.touch && Math.abs(dy) > Math.abs(dx)) {
        finish(null);
        return;
      }
      press.on = true;
      root.setAttribute("data-drawing", "");
      surface.setPointerCapture(e.pointerId);
    }
    const w = Math.max(1, surface.getBoundingClientRect().width);
    write(press.from + (dx / w) * SPAN, false);
  };
  const input = () => write(Number(range.value), false);
  const click = () => expandAgain();

  // A study's case marks its track while it is hovered or focused.
  const cases = [...document.querySelectorAll<HTMLElement>("[data-track-for]")];
  const mark = (slug: string, on: boolean) => {
    for (const t of root.querySelectorAll<SVGGElement>(
      "[data-track], [data-track-label]"
    ))
      if ((t.dataset.track ?? t.dataset.trackLabel) === slug)
        t.toggleAttribute("data-hover", on);
  };
  const offs = cases.map((c) => {
    const slug = c.dataset.trackFor ?? "";
    const enter = () => mark(slug, true);
    const leave = () => mark(slug, false);
    c.addEventListener("pointerenter", enter);
    c.addEventListener("pointerleave", leave);
    c.addEventListener("focusin", enter);
    c.addEventListener("focusout", leave);
    return () => {
      c.removeEventListener("pointerenter", enter);
      c.removeEventListener("pointerleave", leave);
      c.removeEventListener("focusin", enter);
      c.removeEventListener("focusout", leave);
      leave();
    };
  });

  const unguard = guardSurface(surface);
  surface.addEventListener("pointerdown", down);
  surface.addEventListener("pointermove", move);
  const host = range.closest("label") ?? range.parentElement;
  const unscrub = host ? scrubRange(host, range) : () => {};
  range.addEventListener("input", input);
  again?.addEventListener("click", click);
  return () => {
    window.clearTimeout(timer);
    surface.removeEventListener("pointerdown", down);
    surface.removeEventListener("pointermove", move);
    finish(null);
    unguard();
    range.removeEventListener("input", input);
    unscrub();
    again?.removeEventListener("click", click);
    for (const off of offs) off();
    root.removeAttribute("data-forming");
  };
}
