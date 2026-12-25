import {
  guardSurface,
  releaseLost,
  scrubRange,
  watchPress,
} from "@/flavors/nephele/components/site/press";
import { monthName } from "@/flavors/nephele/lib/barograph";
import {
  GROOVES,
  monthAtX,
  readingOf,
  WIDE,
  xAt,
  type Burn,
  type Geometry,
} from "@/flavors/nephele/lib/sunshine";

type Figure = {
  svg: SVGSVGElement;
  geo: Geometry;
  glass: SVGGElement | null;
  clip: SVGRectElement | null;
  embers: SVGCircleElement[];
  marks: SVGElement[];
};

/**
 * Binds the sunshine card: the glass moves along the card to a month,
 * from the slider (the keyboard's way), by drawing it along the card, or
 * by a tap where it should stand. Wherever it stands the card shows only
 * what had burned by then, an ember glows on each burn under the glass,
 * the panel lists them and the sheet marks their rows. A finger moving
 * mostly up or down is left to scroll the page. Nothing animates: each
 * move is one write, so the page is still between them. Returns the
 * clean-up.
 */
export function bindSunshine(root: HTMLElement): () => void {
  const figures: Figure[] = [
    ...root.querySelectorAll<SVGSVGElement>("[data-sun-card]"),
  ].map((svg) => ({
    svg,
    geo: {
      w: Number(svg.dataset.w) || WIDE.w,
      x0: Number(svg.dataset.x0) || WIDE.x0,
      x1: Number(svg.dataset.x1) || WIDE.x1,
    },
    glass: svg.querySelector<SVGGElement>("[data-sun-glass]"),
    clip: svg.querySelector<SVGRectElement>("[data-sun-clip]"),
    embers: [...svg.querySelectorAll<SVGCircleElement>("[data-sun-ember]")],
    marks: [...svg.querySelectorAll<SVGElement>("[data-sun-mark]")],
  }));
  const surface = root.querySelector<HTMLElement>("[data-sun-surface]");
  const range = root.querySelector<HTMLInputElement>("[data-sun-range]");
  const when = root.querySelector<HTMLElement>("[data-sun-when]");
  const none = root.querySelector<HTMLElement>("[data-sun-none]");
  const items = [...root.querySelectorAll<HTMLLIElement>("li[data-from]")];
  const start = Number(root.dataset.start);
  const now = Number(root.dataset.now);
  if (figures.length === 0 || !surface || !range || !Number.isFinite(start))
    return () => {};
  const card = { start, now };

  const burns: Burn[] = items.map((li) => ({
    id: li.dataset.cvRef ?? "",
    groove: GROOVES.find((g) => g === li.dataset.groove) ?? "work",
    row: 0,
    from: Number(li.dataset.from),
    to: Number(li.dataset.to),
    pin: false,
  }));
  // The sheet's rows for each entry: one row may answer to several burns.
  const rowsOf = new Map<string, HTMLElement[]>();
  for (const row of document.querySelectorAll<HTMLElement>("[data-cv]")) {
    const id = row.dataset.cv ?? "";
    rowsOf.set(id, [...(rowsOf.get(id) ?? []), row]);
  }

  // When each entry on the sheet first burns.
  const firstOf = new Map<string, number>();
  for (const b of burns)
    firstOf.set(b.id, Math.min(firstOf.get(b.id) ?? Infinity, b.from));

  let month = now;
  const show = (next: number) => {
    month = Math.min(now, Math.max(start, Math.round(next)));
    for (const f of figures) {
      const x = xAt(month, card, f.geo).toFixed(1);
      f.glass?.setAttribute("transform", `translate(${x} 0)`);
      f.clip?.setAttribute("width", x);
      for (const m of f.marks)
        m.toggleAttribute("data-unburnt", Number(m.dataset.sunMark) > month);
    }
    range.value = String(month - start);
    if (when) when.textContent = monthName(month);
    const lit = new Set<string>();
    let count = 0;
    items.forEach((li, i) => {
      const b = burns[i];
      const on = b !== undefined && b.from <= month && month <= b.to;
      li.hidden = !on;
      for (const f of figures) f.embers[i]?.toggleAttribute("data-on", on);
      if (on) {
        count++;
        lit.add(li.dataset.cvRef ?? "");
      }
    });
    // On the sheet: the rows the glass stands over burn, and the rows
    // that had not begun by that month fade back, as the card is unburnt
    // past the glass.
    for (const [id, rows] of rowsOf) {
      const begun = firstOf.get(id);
      for (const row of rows) {
        row.toggleAttribute("data-current", lit.has(id));
        row.toggleAttribute(
          "data-future",
          month < now && begun !== undefined && begun > month
        );
      }
    }
    if (none) none.hidden = count > 0;
    range.setAttribute("aria-valuetext", readingOf(burns, month));
  };

  /** The month under a pointer's position across the card shown (one is hidden). */
  const monthAt = (clientX: number) => {
    for (const f of figures) {
      const r = f.svg.getBoundingClientRect();
      if (r.width === 0) continue;
      const x = ((clientX - r.left) / r.width) * f.geo.w;
      return monthAtX(x, card, f.geo);
    }
    return month;
  };

  let press: {
    id: number;
    x: number;
    y: number;
    on: boolean;
    touch: boolean;
  } | null = null;
  let unwatch = () => {};

  // Ends the press, however it ended. A press let go on the card without
  // moving sets the glass where it was let go; one let go off it does not.
  const finish = (up: PointerEvent | null) => {
    if (!press) return;
    const { id, on } = press;
    press = null;
    unwatch();
    unwatch = () => {};
    root.removeAttribute("data-moving");
    if (surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
    if (on || !up) return;
    const at = up.target;
    if (at instanceof Node && surface.contains(at)) show(monthAt(up.clientX));
  };

  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    finish(null);
    press = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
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
      root.setAttribute("data-moving", "");
      surface.setPointerCapture(e.pointerId);
    }
    show(monthAt(e.clientX));
  };
  const input = () => show(start + Number(range.value));

  const unguard = guardSurface(surface);
  surface.addEventListener("pointerdown", down);
  surface.addEventListener("pointermove", move);
  const host = range.closest("label") ?? range.parentElement;
  const unscrub = host ? scrubRange(host, range) : () => {};
  range.addEventListener("input", input);
  show(now);
  return () => {
    surface.removeEventListener("pointerdown", down);
    surface.removeEventListener("pointermove", move);
    finish(null);
    unguard();
    range.removeEventListener("input", input);
    unscrub();
    for (const rows of rowsOf.values())
      for (const row of rows) {
        row.removeAttribute("data-current");
        row.removeAttribute("data-future");
      }
  };
}
