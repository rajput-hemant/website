import {
  guardSurface,
  releaseLost,
  watchPress,
} from "@/flavors/nephele/components/site/press";
import {
  angleDelta,
  angleOf,
  groupAt,
  snap,
  turnTo,
} from "@/flavors/nephele/lib/wheel";

/**
 * Binds the register wheel: the disc turns under the pointer (drawn round
 * its centre), settles square on the nearest group when let go, and a tap
 * brings up the next group; the native slider turns it from the keyboard.
 * Whatever turns it, the reading shows the group in the window and its
 * row in the register is marked. A finger moving mostly up or down is left
 * to scroll the page. No frame loop: the settle is a CSS transition.
 * Returns the clean-up.
 */
export function bindWheel(wheel: HTMLElement): () => void {
  const dial = wheel.querySelector<HTMLElement>("[data-wheel-dial]");
  const range = wheel.querySelector<HTMLInputElement>("[data-wheel-range]");
  const readings = [
    ...wheel.querySelectorAll<HTMLElement>("[data-wheel-reading]"),
  ];
  const rows = [
    ...(wheel
      .closest("[data-register]")
      ?.querySelectorAll<HTMLElement>("tr[data-row]") ?? []),
  ];
  const count = Math.max(1, Number(wheel.dataset.count) || readings.length);
  if (!dial || !range) return () => {};

  let turn = 0;
  let shown = -1;

  const write = (next: number) => {
    turn = next;
    wheel.style.setProperty("--turn", `${next.toFixed(2)}deg`);
  };
  const show = (group: number) => {
    if (group === shown) return;
    shown = group;
    for (const r of readings)
      r.hidden = r.dataset.wheelReading !== String(group);
    for (const row of rows)
      row.toggleAttribute("data-current", row.dataset.row === String(group));
    range.value = String(group);
    const title = readings[group]?.querySelector("h3")?.textContent ?? "";
    const entries = readings[group]?.querySelectorAll("li").length ?? 0;
    range.setAttribute(
      "aria-valuetext",
      `${title}, ${entries === 1 ? "one entry" : `${entries} entries`}`
    );
  };
  const settleOn = (group: number) => {
    write(turnTo(group, count, turn));
    show(group);
  };

  const centre = () => {
    const r = dial.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  let press: {
    id: number;
    x: number;
    y: number;
    angle: number;
    on: boolean;
    touch: boolean;
  } | null = null;
  let unwatch = () => {};

  // Ends the press, however it ended. A turn always settles square on a
  // group; a tap brings up the next group only if it was let go on the
  // disc (`tapped`).
  const finish = (tapped: boolean) => {
    if (!press) return;
    const { id, on } = press;
    press = null;
    unwatch();
    unwatch = () => {};
    wheel.removeAttribute("data-turning");
    if (dial.hasPointerCapture(id)) dial.releasePointerCapture(id);
    if (on) {
      write(snap(turn, count));
      show(groupAt(turn, count));
    } else if (tapped) settleOn((groupAt(turn, count) + 1) % count);
  };

  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    finish(false);
    const c = centre();
    press = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      angle: angleOf(e.clientX - c.x, e.clientY - c.y),
      on: false,
      touch: e.pointerType === "touch",
    };
    unwatch = watchPress(
      e.pointerId,
      (up) => {
        const at = up.target;
        finish(at instanceof Node && dial.contains(at));
      },
      () => finish(false)
    );
  };
  const move = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id) return;
    if (!press.touch && releaseLost(e)) {
      finish(false);
      return;
    }
    const dx = e.clientX - press.x;
    const dy = e.clientY - press.y;
    if (!press.on) {
      if (Math.hypot(dx, dy) < (press.touch ? 10 : 4)) return;
      if (press.touch && Math.abs(dy) > Math.abs(dx)) {
        finish(false);
        return;
      }
      press.on = true;
      wheel.setAttribute("data-turning", "");
      dial.setPointerCapture(e.pointerId);
    }
    const c = centre();
    const angle = angleOf(e.clientX - c.x, e.clientY - c.y);
    write(turn + angleDelta(press.angle, angle));
    press.angle = angle;
    show(groupAt(turn, count));
  };
  const input = () => settleOn(Number(range.value));

  const unguard = guardSurface(dial);
  dial.addEventListener("pointerdown", down);
  dial.addEventListener("pointermove", move);
  range.addEventListener("input", input);
  show(0);
  return () => {
    dial.removeEventListener("pointerdown", down);
    dial.removeEventListener("pointermove", move);
    finish(false);
    unguard();
    range.removeEventListener("input", input);
    for (const row of rows) row.removeAttribute("data-current");
  };
}
