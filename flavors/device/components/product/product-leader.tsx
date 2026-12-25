"use client";

import * as React from "react";
import { VIEW_ANCHOR, type Feature } from "@/flavors/device/lib/features";
import { leaderPath } from "@/flavors/device/lib/leader";
import { pad2 } from "@/flavors/device/lib/product";
import type { AnchorId } from "@/flavors/device/lib/scene/model";
import { views } from "@/flavors/device/lib/scene/poses";
import {
  posterViewOf,
  type PosterView,
} from "@/flavors/device/lib/scene/poster-views";
import {
  resetStage,
  setExplode,
  setView,
  stageStore,
} from "@/flavors/device/lib/stage-store";
import { select } from "@/flavors/device/lib/unit-store";

import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

const subscribe = (listener: () => void) => stageStore.subscribe(listener);

/**
 * Where the leader meets the unit: the part's own anchor, except that a
 * logic board shut in its case is pointed to on the case's seam, not
 * through the plate to where the board lies under the display.
 */
const leaderAnchor = (anchor: AnchorId, explode: number | null): AnchorId =>
  anchor === "board" && explode === 0 ? "shell" : anchor;
const anchorNow = () => {
  const { view, explode } = stageStore.getState();
  return leaderAnchor(VIEW_ANCHOR[view ?? "front"], explode);
};
const anchorFirst = () => VIEW_ANCHOR.front;
const explodeNow = () => stageStore.getState().explode;
const explodeFirst = () => null;

/**
 * The point on the unit the leader starts from: a zero-sized mark inside
 * the scene's slot, which the live scene moves with the part (`--x`,
 * `--y`) only when the part moves on screen. The leader itself is drawn
 * outside the stage, so nothing the stage clips or the canvas covers.
 */
export function LeaderProbe() {
  const anchor = React.useSyncExternalStore(subscribe, anchorNow, anchorFirst);
  return (
    <span
      aria-hidden
      data-anchor={anchor}
      data-leader-probe
      className="pointer-events-none absolute top-(--y) left-(--x) size-0"
    />
  );
}

/**
 * The product page's one leader line. As each feature's text crosses the
 * reading line the unit turns to that feature's view, and the leader runs
 * from the part on the unit, out of the stage, to the edge of the text it
 * belongs to, level with the feature's label (on a phone, where the text
 * is below, down to the stage's foot). It is an overlay over the stage and
 * both text columns, above the canvas, so no part of it is ever clipped.
 * It is measured only when the part moves (a mutation of the probe), the
 * page scrolls or the overlay resizes, never per frame. Over the drawn
 * poster (no WebGL, or a scene that stepped down mid-page) it runs from
 * the part as the poster draws it, and the poster leans in on the part for
 * a close-up view, as the live unit's camera does. Decorative: each part's
 * name is in its section's heading.
 */
export function ProductLeader({
  features,
  home,
  posterAnchors,
}: {
  features: readonly Feature[];
  /** The page's program, from 0: a part's control that showed another comes back to it. */
  home: number;
  /** Where each part sits on each of the poster's drawings, in percent of it. */
  posterAnchors: Readonly<
    Record<PosterView, Readonly<Record<AnchorId, { x: number; y: number }>>>
  >;
}) {
  const ids = React.useMemo(() => features.map((f) => f.id), [features]);
  // "Close the case" on the board: the drawn unit closes too.
  const explode = React.useSyncExternalStore(
    subscribe,
    explodeNow,
    explodeFirst
  );
  const { current } = useSectionProgress(ids, { line: 0.55 });
  const index = Math.max(
    0,
    features.findIndex((f) => f.id === current)
  );
  const feature = features[index];
  const rootRef = React.useRef<HTMLDivElement>(null);
  const lineRef = React.useRef<SVGPolylineElement>(null);
  const dotRef = React.useRef<SVGCircleElement>(null);
  const labelRef = React.useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    if (feature) setView(feature.view);
    // Moving on from a part puts back what its controls changed: the
    // page's own program on the display, the case as the view has it.
    select(home);
    setExplode(null);
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) continue;
      if (id === feature?.id) el.dataset.current = "";
      else delete el.dataset.current;
    }
  }, [feature, ids, home]);

  React.useEffect(() => resetStage, []);

  React.useEffect(() => {
    const root = rootRef.current;
    const product = root?.parentElement;
    const probe = product?.querySelector<HTMLElement>("[data-leader-probe]");
    const slot = probe?.closest<HTMLElement>("[data-scene-slot]");
    const section = feature ? document.getElementById(feature.id) : null;
    const line = lineRef.current;
    const dot = dotRef.current;
    const label = labelRef.current;
    if (!root || !probe || !slot || !section || !line || !dot || !label) {
      return;
    }
    const eyebrow = section.querySelector<HTMLElement>("[data-part-label]");
    const side = feature?.side ?? "left";
    const anchor = leaderAnchor(feature?.anchor ?? "display", explode);
    const wide = matchMedia("(min-width: 64rem)");
    // The drawing this feature needs: turned over for the underside, half
    // opened for the board (shut again once its case is closed), else the
    // front view.
    const posterView = posterViewOf(feature?.view ?? null, explode);
    const poster = slot.querySelector<HTMLElement>("[data-scene-poster]");
    if (poster) poster.dataset.view = posterView;
    const drawings = poster
      ? Array.from(poster.querySelectorAll<SVGSVGElement>(":scope > svg"))
      : [];
    const drawing =
      drawings.find((svg) => svg.dataset.posterView === posterView) ??
      drawings[0] ??
      null;
    for (const svg of drawings) if (svg !== drawing) svg.style.scale = "";
    // A close-up leans the poster in on its part, less than the camera
    // does (a drawing enlarged is only larger); the overview and the views
    // that turn the unit over keep it whole.
    const view = views[feature?.view ?? "front"];
    const lean =
      view.elevation < 0
        ? 1
        : Math.min(
            1.6,
            Math.max(1, views.front.distance / view.distance / 1.4)
          );
    let frame = 0;

    /**
     * The part on the poster, on screen, and where the poster leans from.
     * Worked from the poster's own box and the drawing's fit in it (centred,
     * whole), never from the drawing's box on screen, which the lean moves.
     */
    const posterPoint = () => {
      const frame = drawing?.parentElement;
      const box = drawing?.viewBox.baseVal;
      if (!frame || !box || box.width === 0 || box.height === 0) return null;
      const r = frame.getBoundingClientRect();
      const fit = Math.min(r.width / box.width, r.height / box.height);
      const at = posterAnchors[posterView][anchor];
      const ox =
        (r.width - box.width * fit) / 2 + (at.x / 100) * box.width * fit;
      const oy =
        (r.height - box.height * fit) / 2 + (at.y / 100) * box.height * fit;
      return { x: r.left + ox, y: r.top + oy, ox, oy };
    };

    const measure = () => {
      frame = 0;
      const o = root.getBoundingClientRect();
      if (o.width === 0) return;
      const live = slot.querySelector("[data-scene-live]") !== null;
      let p: { left: number; top: number };
      if (live) {
        if (drawing) drawing.style.scale = "";
        // The probe has never been placed by the scene.
        if (!probe.style.getPropertyValue("--x")) return;
        p = probe.getBoundingClientRect();
      } else {
        const at = posterPoint();
        if (!at || !drawing) return;
        drawing.style.transformOrigin = `${at.ox.toFixed(1)}px ${at.oy.toFixed(1)}px`;
        drawing.style.scale = String(lean);
        p = { left: at.x, top: at.y };
      }
      const s = slot.getBoundingClientRect();
      // The label's own extent, not its full-width row.
      let left = Infinity;
      let right = -Infinity;
      let mid = 0;
      for (const child of eyebrow?.children ?? []) {
        const r = child.getBoundingClientRect();
        left = Math.min(left, r.left);
        right = Math.max(right, r.right);
        mid = r.top + r.height / 2;
      }
      if (!eyebrow || left === Infinity) return;
      const path = leaderPath({
        wide: wide.matches,
        side,
        part: { x: p.left - o.left, y: p.top - o.top },
        stage: {
          left: s.left - o.left,
          top: s.top - o.top,
          right: s.right - o.left,
          bottom: s.bottom - o.top,
        },
        text: { left: left - o.left, right: right - o.left, y: mid - o.top },
        label: { width: label.offsetWidth, height: label.offsetHeight },
      });
      line.setAttribute("points", path.points);
      dot.setAttribute("cx", path.dot.x.toFixed(1));
      dot.setAttribute("cy", path.dot.y.toFixed(1));
      label.style.translate = `${path.label.x.toFixed(1)}px ${path.label.y.toFixed(1)}px`;
      root.dataset.ready = "";
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    // The scene writes the probe's point only when the part moves on screen.
    const moved = new MutationObserver(schedule);
    moved.observe(probe, { attributes: true, attributeFilter: ["style"] });
    // The scene going live over the poster, or stepping down to it.
    const handed = new MutationObserver(schedule);
    handed.observe(slot, {
      attributes: true,
      subtree: true,
      childList: true,
      attributeFilter: ["data-scene-live"],
    });
    const resized = new ResizeObserver(schedule);
    resized.observe(root);
    addEventListener("scroll", schedule, { passive: true });
    wide.addEventListener("change", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      moved.disconnect();
      handed.disconnect();
      resized.disconnect();
      removeEventListener("scroll", schedule);
      wide.removeEventListener("change", schedule);
    };
  }, [feature, posterAnchors, explode]);

  // The poster stands back up when the page is left.
  React.useEffect(
    () => () => {
      const poster = rootRef.current?.parentElement?.querySelector<HTMLElement>(
        "[data-scene-poster]"
      );
      if (!poster) return;
      delete poster.dataset.view;
      for (const svg of poster.querySelectorAll<SVGElement>(":scope > svg")) {
        svg.style.scale = "";
      }
    },
    []
  );

  if (!feature) return null;
  return (
    <div
      ref={rootRef}
      aria-hidden
      data-side={feature.side}
      data-anchor={feature.anchor}
      className="product-leader"
    >
      <svg className="product-leader-svg">
        <polyline ref={lineRef} className="product-leader-line" points="" />
        <circle ref={dotRef} r="5" className="product-leader-dot" />
      </svg>
      <span ref={labelRef} className="product-leader-label">
        <span className="text-signal-ink">{pad2(index + 1)}</span>{" "}
        {feature.part}
      </span>
    </div>
  );
}
