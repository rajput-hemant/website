import {
  guardSurface,
  releaseLost,
  scrubRange,
  watchPress,
} from "@/flavors/nephele/components/site/press";
import {
  CHART_H,
  heldAt,
  monthName,
  turnFor,
  yOf,
  type Span,
} from "@/flavors/nephele/lib/barograph";

/**
 * Binds the barograph: the range turns the drum to its month (the paper
 * rolls past the pen, the nib rides the trace, the panel lists the roles
 * held), and on a pointer the paper itself can be drawn sideways to wind
 * it. A finger moving mostly up or down is left to scroll the page.
 * Returns the clean-up.
 */
export function bindBarograph(baro: HTMLElement): () => void {
  const range = baro.querySelector<HTMLInputElement>("[data-baro-range]");
  const drum = baro.querySelector<HTMLElement>("[data-drum]");
  const when = baro.querySelector<HTMLElement>("[data-baro-when]");
  const none = baro.querySelector<HTMLElement>("[data-baro-none]");
  const items = [...baro.querySelectorAll<HTMLElement>("li[data-from]")];
  const start = Number(baro.dataset.start);
  const months = Math.max(1, Number(baro.dataset.months));
  const spans: Span[] = items.map((li, i) => ({
    id: String(i),
    from: Number(li.dataset.from),
    to: Number(li.dataset.to),
  }));
  if (!range || !drum) return () => {};

  const show = (month: number) => {
    const m = Math.max(0, Math.min(months, Math.round(month)));
    const held = heldAt(spans, m);
    baro.style.setProperty("--turn", `${turnFor(m, months).toFixed(2)}deg`);
    baro.style.setProperty("--pen", (yOf(held.length) / CHART_H).toFixed(3));
    const name = monthName(start + m);
    if (when) when.textContent = name;
    for (let i = 0; i < items.length; i++) {
      const s = spans[i];
      const item = items[i];
      if (s && item) item.hidden = !(s.from <= m && m <= s.to);
    }
    if (none) none.hidden = held.length > 0;
    range.setAttribute(
      "aria-valuetext",
      `${name}, ${held.length === 1 ? "one role" : `${held.length} roles`} held`
    );
  };
  const input = () => show(Number(range.value));

  let press: {
    id: number;
    x: number;
    y: number;
    from: number;
    on: boolean;
    touch: boolean;
  } | null = null;
  let unwatch = () => {};
  // Ends the press wherever and however it ended; the drum stays at the
  // month it was wound to.
  const end = () => {
    if (!press) return;
    const id = press.id;
    press = null;
    unwatch();
    unwatch = () => {};
    baro.removeAttribute("data-winding");
    if (drum.hasPointerCapture(id)) drum.releasePointerCapture(id);
  };
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    end();
    press = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      from: Number(range.value),
      on: false,
      touch: e.pointerType === "touch",
    };
    unwatch = watchPress(e.pointerId, end, end);
  };
  const move = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id) return;
    if (!press.touch && releaseLost(e)) {
      end();
      return;
    }
    const dx = e.clientX - press.x;
    const dy = e.clientY - press.y;
    if (!press.on) {
      if (Math.hypot(dx, dy) < (press.touch ? 10 : 4)) return;
      if (press.touch && Math.abs(dy) > Math.abs(dx)) {
        end();
        return;
      }
      press.on = true;
      baro.setAttribute("data-winding", "");
      drum.setPointerCapture(e.pointerId);
    }
    // The paper drawn left brings later months to the pen.
    const perMonth = (drum.getBoundingClientRect().width * 1.15) / months;
    const next = Math.max(
      0,
      Math.min(months, Math.round(press.from - dx / Math.max(1, perMonth)))
    );
    if (String(next) !== range.value) {
      range.value = String(next);
      show(next);
    }
  };

  drum.style.touchAction = "pan-y";
  const unguard = guardSurface(drum);
  const host = range.closest("label") ?? range.parentElement;
  const unscrub = host ? scrubRange(host, range) : () => {};
  range.addEventListener("input", input);
  drum.addEventListener("pointerdown", down);
  drum.addEventListener("pointermove", move);
  baro.setAttribute("data-bound", "");
  return () => {
    range.removeEventListener("input", input);
    unscrub();
    drum.removeEventListener("pointerdown", down);
    drum.removeEventListener("pointermove", move);
    end();
    unguard();
    drum.style.touchAction = "";
    baro.removeAttribute("data-bound");
  };
}
