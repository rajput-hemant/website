import { kick } from "@/lib/scene/clock";
import { input } from "@/lib/scene/store";

type PointerState = {
  /** Frame position, 0..1 across and down. */
  u: number;
  v: number;
  /** A fine pointer is over the frame. */
  inside: boolean;
  /** performance.now() of the last move. */
  movedAt: number;
  /** A click landed on the frame and has not been handled yet. */
  clicked: boolean;
  /** A button or finger is down on the frame: moves push what they cross. */
  down: boolean;
  /** Pointer speed while down, frames per second (u across, v down). */
  vu: number;
  vv: number;
  /**
   * Movement since the scene last read it, in frames (u across, v down):
   * `push*` while pressed, `air*` while hovering. Summed per event, so a
   * fast drag that lands between two frames still gives its whole push.
   */
  pushU: number;
  pushV: number;
  airU: number;
  airV: number;
  /** Where the last press landed, and a count of presses. */
  downU: number;
  downV: number;
  presses: number;
  /** The last press was a finger's: a tap may land beside a narrow sheet. */
  touch: boolean;
  /** The frame element, for its cursor. */
  host: HTMLElement | null;
};

/**
 * The pointer over the mobile's frame, written by the slot's listeners
 * (scene-root.tsx) and read by the world each frame. Hovering is a breath
 * of air; pressing and dragging (a finger sideways, too) is a push. The
 * frame never captures the pointer or prevents a default, and its CSS
 * leaves vertical panning to the browser (`touch-action: pan-y`), so a
 * vertical swipe over it always scrolls the page.
 */
export const pointer: PointerState = {
  u: 0.5,
  v: 0.5,
  inside: false,
  movedAt: 0,
  clicked: false,
  down: false,
  vu: 0,
  vv: 0,
  pushU: 0,
  pushV: 0,
  airU: 0,
  airV: 0,
  downU: 0.5,
  downV: 0.5,
  presses: 0,
  touch: false,
  host: null,
};

/** Past this many px a press is a push, and the click it ends in is not a choice. */
const PUSH_SLOP = 6;

/**
 * Wakes the shared clock, which sleeps unless something moved lately. The
 * kick covers what no window pointer event announces, such as the pointer
 * leaving the window straight from the frame.
 */
function wake() {
  const now = performance.now();
  pointer.movedAt = now;
  input.movedAt = now;
  kick();
}

export function bindPointer(host: HTMLElement): () => void {
  pointer.host = host;
  let lastX = 0;
  let lastY = 0;
  let lastT = 0;
  let travel = 0;
  let pushed = false;
  const place = (e: PointerEvent | MouseEvent) => {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    pointer.u = (e.clientX - r.left) / r.width;
    pointer.v = (e.clientY - r.top) / r.height;
  };
  const down = (e: PointerEvent) => {
    if (e.button > 0) return;
    place(e);
    pointer.down = true;
    pointer.touch = e.pointerType === "touch";
    pointer.vu = 0;
    pointer.vv = 0;
    pointer.downU = pointer.u;
    pointer.downV = pointer.v;
    pointer.presses++;
    lastX = e.clientX;
    lastY = e.clientY;
    lastT = e.timeStamp;
    travel = 0;
    // A new press starts fresh: a finger's push never ends in a click, so
    // its flag must not eat this press's.
    pushed = false;
    // The release can land anywhere, even off the page's frame: listen on
    // the window until it comes.
    addEventListener("pointerup", up, { passive: true });
    addEventListener("pointercancel", up, { passive: true });
    wake();
  };
  const move = (e: PointerEvent) => {
    const touch = e.pointerType === "touch";
    // A mouse back over the frame with no button held lost its release
    // somewhere the page never heard: the push is over.
    if (!touch && pointer.down && e.buttons === 0) up();
    if (touch && !pointer.down) return;
    const fromU = pointer.u;
    const fromV = pointer.v;
    place(e);
    // Up to a frame's width at a time: one wild jump is not a gale.
    const stepU = Math.max(-1, Math.min(1, pointer.u - fromU));
    const stepV = Math.max(-1, Math.min(1, pointer.v - fromV));
    if (pointer.down) {
      pointer.pushU += stepU;
      pointer.pushV += stepV;
    } else if (pointer.inside) {
      pointer.airU += stepU;
      pointer.airV += stepV;
    }
    if (!touch) pointer.inside = true;
    if (pointer.down) {
      const dt = Math.max(4, e.timeStamp - lastT) / 1000;
      const r = host.getBoundingClientRect();
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      travel += Math.hypot(dx, dy);
      // Smoothed, so one jittery event is not a shove.
      pointer.vu = pointer.vu * 0.4 + (dx / Math.max(1, r.width) / dt) * 0.6;
      pointer.vv = pointer.vv * 0.4 + (dy / Math.max(1, r.height) / dt) * 0.6;
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = e.timeStamp;
      if (travel > PUSH_SLOP) pushed = true;
    }
    wake();
  };
  function up() {
    pointer.down = false;
    removeEventListener("pointerup", up);
    removeEventListener("pointercancel", up);
    wake();
  }
  const leave = (e: PointerEvent) => {
    if (e.pointerType !== "touch") pointer.inside = false;
    pointer.down = false;
    wake();
  };
  // A press here pushes the mobile: never a native drag of what it shows.
  const noNativeDrag = (e: DragEvent) => e.preventDefault();
  const click = (e: MouseEvent) => {
    // The end of a push is not a choice.
    if (pushed) {
      pushed = false;
      return;
    }
    place(e);
    pointer.clicked = true;
    wake();
  };
  host.addEventListener("pointerdown", down, { passive: true });
  host.addEventListener("pointermove", move, { passive: true });
  host.addEventListener("pointerleave", leave, { passive: true });
  host.addEventListener("dragstart", noNativeDrag);
  host.addEventListener("click", click);
  return () => {
    host.removeEventListener("pointerdown", down);
    host.removeEventListener("pointermove", move);
    removeEventListener("pointerup", up);
    removeEventListener("pointercancel", up);
    host.removeEventListener("pointerleave", leave);
    host.removeEventListener("dragstart", noNativeDrag);
    host.removeEventListener("click", click);
    host.style.cursor = "";
    if (pointer.host === host) pointer.host = null;
    pointer.inside = false;
    pointer.clicked = false;
    pointer.down = false;
  };
}
