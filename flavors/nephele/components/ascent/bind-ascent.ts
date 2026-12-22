import {
  altitudeAt,
  bandAt,
  CEILING,
  etageAt,
  positionIn,
  reading,
  sinkOf,
} from "@/flavors/nephele/lib/ascent";
import { cloudItem } from "@/flavors/nephele/lib/atlas/board";
import {
  endClimb,
  setClimb,
  startClimb,
} from "@/flavors/nephele/lib/atlas/climb";
import { setPageHover } from "@/flavors/nephele/lib/atlas/hover";

const numbers = (text: string | undefined) =>
  (text ?? "")
    .split(",")
    .filter((s) => s !== "")
    .map(Number);

/** Where the reading line sits: mid-window beside the column, or below the window on a phone. */
const WIDE = "(min-width: 64rem)";

/**
 * Binds the ascent (Projects) to the page's scroll: the band the reading
 * line is in becomes the band in hand (its cloud forms in the window, its
 * marks show, its ring on the tape lights), the altimeter reads the
 * altitude between the bands' levels, the column's sky deepens with it and
 * the cloud sinks as the reader climbs past. Scroll stays the page's own:
 * this only reads it, once a frame at most, while the column is near. With
 * motion off it steps from band to band (the altimeter reads each band's
 * level and nothing sinks). Returns the clean-up.
 */
export function bindAscent(section: HTMLElement): () => void {
  const column = section.querySelector<HTMLElement>("[data-ascent-column]");
  const stage = column?.querySelector<HTMLElement>("[data-scene-slot]") ?? null;
  const items = [...section.querySelectorAll<HTMLElement>("li[data-project]")];
  const order = numbers(section.dataset.order);
  const levels = numbers(section.dataset.levels);
  const n = Math.min(items.length, order.length, levels.length);
  if (!column || n === 0) return () => {};
  const readout = column.querySelector<HTMLElement>("[data-ascent-reading]");
  const etage = column.querySelector<HTMLElement>("[data-ascent-etage]");
  const rings = new Map<number, HTMLElement>();
  for (const el of column.querySelectorAll<HTMLElement>("[data-plate]")) {
    rings.set(Number(el.dataset.plate), el);
  }
  const tops = new Float64Array(n);
  const bottoms = new Float64Array(n);
  const wide = window.matchMedia(WIDE);
  const root = document.documentElement;

  let frame = 0;
  let near = false;
  let band = -1;
  let altText = "";
  let sinkText = "";
  let readText = "";
  let marked: Element[] = [];

  const mark = (next: number) => {
    if (next === band) return;
    const before = items[band];
    if (before) before.removeAttribute("data-current");
    const ringBefore = rings.get(order[band] ?? -1);
    if (ringBefore) ringBefore.removeAttribute("data-current");
    for (const el of marked) el.removeAttribute("data-hover");
    band = next;
    const cloud = order[band] ?? -1;
    items[band]?.setAttribute("data-current", "");
    rings.get(cloud)?.setAttribute("data-current", "");
    marked =
      cloud >= 0
        ? [
            ...column.querySelectorAll(
              `.nf-mark[data-scene-item="${cloudItem(cloud)}"]`
            ),
          ]
        : [];
    for (const el of marked) el.setAttribute("data-hover", "");
    setPageHover(cloud);
  };

  const line = () => {
    const vh = window.innerHeight;
    if (wide.matches) return vh * 0.5;
    const bottom = Math.max(0, column.getBoundingClientRect().bottom);
    return bottom + (vh - bottom) * 0.35;
  };

  const update = () => {
    frame = 0;
    for (let i = 0; i < n; i++) {
      const r = items[i]?.getBoundingClientRect();
      tops[i] = r?.top ?? 0;
      bottoms[i] = r?.bottom ?? 0;
    }
    const pos = positionIn(tops, bottoms, line());
    const stepped = root.dataset.motion !== "on";
    const now = bandAt(pos, n);
    mark(now);
    const alt = stepped
      ? pos < 0
        ? 0
        : (levels[now] ?? 0)
      : altitudeAt(pos, levels);
    const nextAlt = alt.toFixed(2);
    if (nextAlt !== altText) {
      altText = nextAlt;
      column.style.setProperty("--alt-km", nextAlt);
      column.style.setProperty("--alt", Math.min(1, alt / CEILING).toFixed(3));
      const text = reading(alt);
      if (text !== readText) {
        readText = text;
        if (readout) readout.textContent = text;
        if (etage)
          etage.textContent = alt < 0.05 ? "The station" : etageAt(alt);
      }
    }
    const sink = stepped ? "0" : sinkOf(pos, now).toFixed(3);
    if (sink !== sinkText) {
      sinkText = sink;
      stage?.style.setProperty("--nf-sink", sink);
    }
    setClimb(stepped ? now + 0.5 : pos);
  };

  const request = () => {
    if (!near || frame) return;
    frame = requestAnimationFrame(update);
  };

  const io = new IntersectionObserver(
    (entries) => {
      near = entries.some((entry) => entry.isIntersecting);
      request();
    },
    { rootMargin: "200px 0px" }
  );
  io.observe(section);
  const motion = new MutationObserver(() => {
    near = true;
    request();
  });
  motion.observe(root, { attributes: true, attributeFilter: ["data-motion"] });

  startClimb(order.slice(0, n), 0);
  section.setAttribute("data-climbing", "");
  near = true;
  update();
  near = false;
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", request, { passive: true });
  wide.addEventListener("change", request);

  return () => {
    removeEventListener("scroll", request);
    removeEventListener("resize", request);
    wide.removeEventListener("change", request);
    io.disconnect();
    motion.disconnect();
    if (frame) cancelAnimationFrame(frame);
    for (const el of marked) el.removeAttribute("data-hover");
    for (const item of items) item.removeAttribute("data-current");
    for (const ring of rings.values()) ring.removeAttribute("data-current");
    section.removeAttribute("data-climbing");
    stage?.style.removeProperty("--nf-sink");
    setPageHover(-1);
    endClimb();
  };
}
