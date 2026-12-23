"use client";

import * as React from "react";
import { VIEW_ANCHOR, type Feature } from "@/flavors/device/lib/features";
import { leaderPath } from "@/flavors/device/lib/leader";
import { pad2 } from "@/flavors/device/lib/product";
import {
  resetStage,
  setView,
  stageStore,
} from "@/flavors/device/lib/stage-store";

import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

const subscribe = (listener: () => void) => stageStore.subscribe(listener);
const anchorNow = () => VIEW_ANCHOR[stageStore.getState().view ?? "front"];
const anchorFirst = () => VIEW_ANCHOR.front;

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
 * page scrolls or the overlay resizes, never per frame, and shows only over
 * the live unit, since the drawn poster keeps one pose. Decorative: each
 * part's name is in its section's heading.
 */
export function ProductLeader({ features }: { features: readonly Feature[] }) {
  const ids = React.useMemo(() => features.map((f) => f.id), [features]);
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
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) continue;
      if (id === feature?.id) el.dataset.current = "";
      else delete el.dataset.current;
    }
  }, [feature, ids]);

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
    const wide = matchMedia("(min-width: 64rem)");
    let frame = 0;

    const measure = () => {
      frame = 0;
      const o = root.getBoundingClientRect();
      // Not laid out yet, or the probe has never been placed by the scene.
      if (o.width === 0 || !probe.style.getPropertyValue("--x")) return;
      const p = probe.getBoundingClientRect();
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
    const resized = new ResizeObserver(schedule);
    resized.observe(root);
    addEventListener("scroll", schedule, { passive: true });
    wide.addEventListener("change", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      moved.disconnect();
      resized.disconnect();
      removeEventListener("scroll", schedule);
      wide.removeEventListener("change", schedule);
    };
  }, [feature]);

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
