import { dialogOpen } from "@/flavors/lens/lib/scene/dialog";

import { kick } from "@/lib/scene/clock";
import { createSessionScene } from "@/lib/scene/session";
import { input } from "@/lib/scene/store";

import { World } from "./world";

const clamp = (v: number) => Math.min(1, Math.max(-1, v));

/**
 * The pointer anywhere on the page, relative to the bench: the glass leans
 * toward it. Mouse and pen only; a finger is scrolling, not pointing; and
 * not over an open dialog.
 */
function bindLean(host: HTMLElement) {
  // The bench's box, read once and kept until a scroll, a resize or a
  // change of layout moves it.
  let box: DOMRect | null = null;
  const forget = () => {
    box = null;
  };
  const resized = new ResizeObserver(forget);
  resized.observe(host);
  resized.observe(document.body);
  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    // With a dialog open (the command menu, Customize) the glass is behind a
    // blurred backdrop: leaning it would redraw the scene, and the blur
    // over it, on every move, for nothing anyone can see.
    if (dialogOpen()) return;
    const r = (box ??= host.getBoundingClientRect());
    input.px = clamp((e.clientX - (r.left + r.width / 2)) / (innerWidth / 2));
    input.py = clamp(-(e.clientY - (r.top + r.height / 2)) / (innerHeight / 2));
    input.inside = true;
    input.movedAt = performance.now();
  };
  const leave = () => {
    input.inside = false;
    input.movedAt = performance.now();
    // Leaving the window sends no pointermove, so wake the clock here: the
    // glass has to settle back.
    kick();
  };
  addEventListener("pointermove", move, { passive: true });
  addEventListener("scroll", forget, { passive: true, capture: true });
  addEventListener("resize", forget);
  document.documentElement.addEventListener("pointerleave", leave);
  return () => {
    removeEventListener("pointermove", move);
    removeEventListener("scroll", forget, { capture: true });
    removeEventListener("resize", forget);
    resized.disconnect();
    document.documentElement.removeEventListener("pointerleave", leave);
    leave();
  };
}

/**
 * The lazy scene chunk: one piece of glass for the whole session, drawn as
 * view 0 of the fixed viewport canvas over whichever bench is on the page.
 * z-10 keeps it over the page's type (the glass must cover the plate it
 * refracts) and below the header (z-20) and every overlay. The canvas takes
 * no pointer events and is transparent everywhere but the glass.
 */
export const { mountScene, enableTilt } = createSessionScene({
  world: () => <World />,
  camera: { fov: 26, position: [0, 0, 6] },
  antialias: "wide",
  // An idle page runs no frame callback at all: the lean, scroll, the
  // bench's own changes, the route, store and theme wake the clock.
  sleepWhenIdle: true,
  bindInput: bindLean,
  viewport: { zIndex: 10, transitionName: "lens-canvas" },
});
