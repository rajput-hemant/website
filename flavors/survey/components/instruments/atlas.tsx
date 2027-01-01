"use client";

import * as React from "react";
import { clipLettering } from "@/flavors/survey/lib/clip-lettering";
import { onLoupe } from "@/flavors/survey/lib/loupe";
import { SHEET } from "@/flavors/survey/lib/relief";
import { instruments } from "@/flavors/survey/lib/scene/instruments";

import { kick } from "@/lib/scene/clock";
import { clearHovered, setHovered } from "@/lib/scene/store";
import {
  usePanZoom,
  type PanZoom,
} from "@/components/semantic/showcase/use-pan-zoom";

const MAX = 4;

/** Which way an arrow key points, on screen. */
const DIRECTIONS: Record<string, [number, number] | undefined> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const centreOf = (el: Element) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

/**
 * The site in `dir` from `from` that is nearest, favouring the straight line:
 * how a reader steps pillar to pillar across the sheet with the arrow keys.
 */
function nextSite(from: Element, links: Element[], dir: [number, number]) {
  const a = centreOf(from);
  let best: Element | null = null;
  let bestScore = Infinity;
  for (const link of links) {
    if (link === from) continue;
    const b = centreOf(link);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const along = dx * dir[0] + dy * dir[1];
    if (along <= 4) continue;
    const across = Math.abs(dx * dir[1] - dy * dir[0]);
    const score = along + across * 2.5;
    if (score < bestScore) {
      bestScore = score;
      best = link;
    }
  }
  return best;
}

/**
 * The atlas: pan and zoom the whole sheet (drag, pinch, Ctrl or Cmd plus
 * wheel, `+` `-` `0`), step from site to site with the arrow keys, and the
 * relief camera follows the same window, so the lettering stays on the
 * ground. A plain wheel and a vertical swipe still scroll the page.
 */
export function Atlas({ host }: { host: HTMLElement }) {
  const atlas = host.closest<HTMLElement>("[data-atlas]");
  const slot = atlas?.querySelector<HTMLElement>("[data-scene-slot]") ?? null;
  const overlay =
    atlas?.querySelector<HTMLElement>("[data-atlas-layer]") ?? null;
  const poster =
    atlas?.querySelector<SVGSVGElement>("[data-scene-poster] svg") ?? null;
  const [scale, setScale] = React.useState(1);

  const follow = (t: Readonly<PanZoom>) => {
    if (poster) {
      poster.style.transformOrigin = "0 0";
      poster.style.transform = `translate3d(${t.x}px, ${t.y}px, 0) scale(${t.scale})`;
    }
    // The drawing may be wider than the slot (a phone shows a square of it,
    // offset by `left`): the window is what of the drawing the slot shows.
    const box = slot?.getBoundingClientRect();
    if (box?.width && overlay?.offsetWidth) {
      const k = (overlay.offsetWidth / SHEET.W) * t.scale;
      const w = box.width / k;
      const h = box.height / k;
      const left = -(overlay.offsetLeft + t.x) / k;
      const top = -(overlay.offsetTop + t.y) / k;
      instruments.view =
        t.scale === 1 && t.x === 0 && t.y === 0
          ? null
          : { cx: left + w / 2, cy: top + h / 2, w, h };
    }
    kick();
    clipRef.current?.();
    setScale((s) => (Math.abs(s - t.scale) > 0.01 ? t.scale : s));
  };

  const pz = usePanZoom({
    minScale: 1,
    maxScale: MAX,
    bounds: (s) => {
      const box = slot?.getBoundingClientRect();
      const w = box?.width ?? 0;
      const h = box?.height ?? 0;
      const ox = overlay?.offsetLeft ?? 0;
      const oy = overlay?.offsetTop ?? 0;
      const cw = overlay?.offsetWidth || w;
      const ch = overlay?.offsetHeight || h;
      return {
        minX: w - ox - cw * s,
        maxX: -ox,
        minY: h - oy - ch * s,
        maxY: -oy,
      };
    },
    onChange: follow,
  });
  const { viewportRef, contentRef } = pz;

  React.useEffect(() => {
    if (!slot || !overlay) return;
    viewportRef(slot);
    contentRef(overlay);
    slot.setAttribute("data-atlas-live", "");
    return () => {
      viewportRef(null);
      contentRef(null);
      slot.removeAttribute("data-atlas-live");
      overlay.style.removeProperty("transform");
      poster?.style.removeProperty("transform");
      instruments.view = null;
      kick();
    };
  }, [slot, overlay, poster, viewportRef, contentRef]);

  // Folded to a square (a phone), the frame cuts the drawing: lettering it
  // would cut is left off until wholly in view, as on the home strip. One
  // pass per frame, only while the sheet, its frame or the lens moves.
  const clipRef = React.useRef<(() => void) | null>(null);
  React.useEffect(() => {
    if (!slot || !overlay) return;
    let raf = 0;
    const clip = () => {
      raf = 0;
      clipLettering(slot, overlay, overlay.offsetWidth > slot.clientWidth + 1);
    };
    const schedule = () => {
      raf ||= requestAnimationFrame(clip);
    };
    clipRef.current = schedule;
    const observer = new ResizeObserver(schedule);
    observer.observe(slot);
    const offLoupe = onLoupe(schedule);
    return () => {
      clipRef.current = null;
      cancelAnimationFrame(raf);
      offLoupe();
      observer.disconnect();
      for (const text of overlay.querySelectorAll("text[data-cut]")) {
        text.removeAttribute("data-cut");
      }
    };
  }, [slot, overlay]);

  // The condition key filters the gazetteer's rows; the map follows it by
  // dimming every site whose condition is not shown (the relief sinks their
  // markers to match).
  React.useEffect(() => {
    if (!atlas || !overlay) return;
    const rows = [...atlas.querySelectorAll<HTMLElement>("[data-status]")];
    const sites = [...overlay.querySelectorAll("[data-site-status]")];
    const sync = () => {
      const shown = new Set(
        rows.filter((row) => !row.hidden).map((row) => row.dataset.status)
      );
      const every = rows.every((row) => !row.hidden);
      for (const site of sites) {
        site.toggleAttribute(
          "data-dim",
          !every && !shown.has(site.getAttribute("data-site-status") ?? "")
        );
      }
    };
    sync();
    const watch = new MutationObserver(sync);
    for (const row of rows) {
      watch.observe(row, { attributes: true, attributeFilter: ["hidden"] });
    }
    return () => {
      watch.disconnect();
      for (const site of sites) site.removeAttribute("data-dim");
    };
  }, [atlas, overlay]);

  // Arrow keys step from site to site; the window pans to keep it in view.
  const keys = React.useEffectEvent((event: KeyboardEvent) => {
    if (!slot || !overlay) return;
    if (event.key === "+" || event.key === "=") pz.zoomBy(1.25);
    else if (event.key === "-" || event.key === "_") pz.zoomBy(0.8);
    else if (event.key === "0") pz.reset();
    else {
      const dir = DIRECTIONS[event.key];
      if (!dir || !(event.target instanceof Element)) return;
      const links = [
        // A dimmed site is out of the key's selection: the arrows step over it.
        ...overlay.querySelectorAll(
          'a[data-scene-item^="site:"]:not([data-dim])'
        ),
      ];
      const from = event.target.closest('a[data-scene-item^="site:"]');
      const to = from ? nextSite(from, links, dir) : links[0];
      if (!(to instanceof SVGElement)) return;
      to.focus();
      const box = slot.getBoundingClientRect();
      const at = centreOf(to);
      const t = pz.get();
      const pad = 48;
      let dx = 0;
      let dy = 0;
      if (at.x < box.left + pad) dx = box.left + pad - at.x;
      if (at.x > box.right - pad) dx = box.right - pad - at.x;
      if (at.y < box.top + pad) dy = box.top + pad - at.y;
      if (at.y > box.bottom - pad) dy = box.bottom - pad - at.y;
      if (dx || dy) pz.set({ x: t.x + dx, y: t.y + dy });
    }
    event.preventDefault();
  });
  React.useEffect(() => {
    if (!slot) return;
    const onKey = (event: KeyboardEvent) => keys(event);
    slot.addEventListener("keydown", onKey);
    return () => slot.removeEventListener("keydown", onKey);
  }, [slot]);

  // The gazetteer under the map points the loupe at its site, as the map does.
  React.useEffect(() => {
    const list = atlas?.querySelector<HTMLElement>("[data-project-list]");
    if (!list) return;
    const idOf = (target: EventTarget | null) => {
      const row =
        target instanceof Element
          ? target.closest<HTMLElement>("[data-slug]")
          : null;
      return row?.dataset.slug ? `site:${row.dataset.slug}` : null;
    };
    const over = (event: Event) => {
      const id = idOf(event.target);
      if (id) setHovered(id);
    };
    const out = (event: Event) => {
      const id = idOf(event.target);
      if (id) clearHovered(id);
    };
    list.addEventListener("pointerover", over);
    list.addEventListener("pointerout", out);
    list.addEventListener("focusin", over);
    list.addEventListener("focusout", out);
    return () => {
      list.removeEventListener("pointerover", over);
      list.removeEventListener("pointerout", out);
      list.removeEventListener("focusin", over);
      list.removeEventListener("focusout", out);
    };
  }, [atlas]);

  // Zoomed, names run past the window's edge: it fades them out (styles.css).
  const zoomed = scale >= 1.05;
  React.useEffect(() => {
    slot?.toggleAttribute("data-atlas-zoomed", zoomed);
    return () => slot?.removeAttribute("data-atlas-zoomed");
  }, [slot, zoomed]);

  if (!slot || !overlay) return null;
  const button =
    "press caps inline-flex min-h-11 min-w-11 items-center justify-center border border-rule-strong bg-sheet px-3 text-ink transition-colors duration-150 disabled:text-ink-faint fine:hover:text-water";
  return (
    <div
      role="group"
      aria-label="Zoom the sheet"
      className="flex flex-wrap items-center gap-2"
    >
      <button
        type="button"
        className={button}
        aria-label="Zoom in"
        disabled={scale >= MAX - 0.01}
        onClick={() => pz.zoomBy(1.4)}
      >
        +
      </button>
      <button
        type="button"
        className={button}
        aria-label="Zoom out"
        disabled={scale <= 1.01}
        onClick={() => pz.zoomBy(1 / 1.4)}
      >
        −
      </button>
      <button
        type="button"
        className={button}
        disabled={scale <= 1.01}
        onClick={pz.reset}
      >
        Whole sheet
      </button>
      <span className="caps text-ink-faint tabular-nums" aria-live="polite">
        {scale < 1.05 ? "As drawn" : `Enlarged ${scale.toFixed(1)} times`}
      </span>
    </div>
  );
}
