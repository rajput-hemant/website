"use client";

import * as React from "react";
import {
  tipOf,
  viewPath,
  type Fit,
  type TrackPoints,
} from "@/flavors/fiducial/lib/chamber/recon-view";
import { cn } from "@/flavors/fiducial/lib/utils";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";
import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";
import {
  useMediaQuery,
  usePrefersReducedMotion,
} from "@/components/semantic/use-media-query";
import { useMotionOn } from "@/components/semantic/use-root-data";

export type ReaderSection = { id: string; label: string; name: string };

export type ReaderGeometry = {
  width: number;
  height: number;
  fit: Fit;
  /** How far the camera slides either way along the base, chamber units. */
  reach: number;
  beam: TrackPoints;
  marks: TrackPoints[];
  tracks: { id: string; points: TrackPoints }[];
};

/** Camera positions on the range, per side. */
const STEPS = 40;

/**
 * Reads the event track by track. The section under the reading line (or
 * the one chosen with a track button, or by tapping a track) is lit on the
 * reconstruction, and its bubbles form along it again. Dragging across the
 * picture slides the camera along the chamber's base (a range input
 * underneath, so keys and screen readers can too): near and far tracks
 * part, the vertex holds still. The stereo pair shows the outer cameras side
 * by side. Every redraw is on a change; a still page draws nothing.
 */
export function ReconReader({
  sections,
  geometry,
  stereo,
  children,
}: {
  sections: readonly ReaderSection[];
  geometry: ReaderGeometry;
  /** The two outer cameras, side by side. */
  stereo: React.ReactNode;
  /** The middle camera's picture, drawn live. */
  children: React.ReactNode;
}) {
  const motionOn = useMotionOn();
  const reduced = usePrefersReducedMotion();
  const motion = motionOn && !reduced;
  const ids = React.useMemo(() => sections.map((s) => s.id), [sections]);
  // Below lg the picture is pinned over the top of the page: read lower.
  const wide = useMediaQuery("(min-width: 64rem)");
  const { current } = useSectionProgress(ids, { line: wide ? 0.35 : 0.62 });
  const [forced, setForced] = React.useState<string | null>(null);
  const [pair, setPair] = React.useState(false);
  const stage = React.useRef<HTMLDivElement>(null);
  const picked = forced ?? current ?? ids[0] ?? null;

  const {
    value: cam,
    dragging,
    surfaceRef,
    inputProps,
  } = useDragValue({
    min: -STEPS,
    max: STEPS,
    defaultValue: 0,
    span: 520,
    axis: "x",
  });

  // A reader scrolling by hand takes back the choice from the buttons.
  React.useEffect(() => {
    if (forced === null) return;
    const release = () => setForced(null);
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("touchmove", release, { passive: true });
    return () => {
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchmove", release);
    };
  }, [forced]);

  // Lights the chosen track wherever it is drawn: the picture and the pair.
  React.useEffect(() => {
    const root = stage.current?.closest("[data-fd-recon]");
    if (!root) return;
    for (const g of root.querySelectorAll<SVGGElement>("[data-track]"))
      g.toggleAttribute("data-on", g.dataset.track === picked);
    for (const id of ids)
      document
        .getElementById(id)
        ?.toggleAttribute("data-reading", id === picked);
  }, [picked, pair, ids]);

  // Redraws the middle picture from the camera's new place on the base.
  React.useEffect(() => {
    const root = stage.current;
    if (!root) return;
    const cx = (cam / STEPS) * geometry.reach;
    const { fit, width, height } = geometry;
    const draw = (key: string, points: TrackPoints) => {
      const d = viewPath(fit, cx, points);
      for (const el of root.querySelectorAll(
        `[data-path="${CSS.escape(key)}"]`
      ))
        el.setAttribute("d", d);
    };
    draw("beam", geometry.beam);
    geometry.marks.forEach((points, i) => draw(`mark-${i}`, points));
    const tip: [number, number] = [0, 0];
    for (const t of geometry.tracks) {
      draw(t.id, t.points);
      tipOf(fit, cx, t.points, width, height, tip);
      const label = root.querySelector(`[data-tip="${CSS.escape(t.id)}"]`);
      label?.setAttribute("x", String(tip[0]));
      label?.setAttribute("y", String(tip[1]));
    }
  }, [cam, geometry]);

  const read = (id: string) => {
    setForced(id);
    document.getElementById(id)?.scrollIntoView({
      behavior: motion ? "smooth" : "auto",
      block: "start",
    });
  };

  const name = sections.find((s) => s.id === picked)?.name;

  return (
    <div className="fd-recon-reader">
      <div
        ref={stage}
        className={cn("fd-recon-stage", pair && "is-pair")}
        onClick={(event) => {
          const hit =
            event.target instanceof Element
              ? event.target.closest<SVGElement>("[data-pick]")
              : null;
          const id = hit?.dataset.pick;
          if (id) read(id);
        }}
      >
        <div
          ref={surfaceRef}
          aria-hidden
          className="fd-recon-surface"
          data-dragging={dragging ? "" : undefined}
        >
          {children}
        </div>
        {pair ? <div className="fd-recon-pair">{stereo}</div> : null}
        <p aria-hidden className="fd-recon-reading">
          {name ? <span>{name}</span> : null}
        </p>
      </div>

      <div className="fd-recon-controls">
        <div role="group" aria-label="Read a track" className="fd-recon-picks">
          {sections.map((s) => (
            <button
              key={s.id}
              type="button"
              data-read={s.id}
              aria-pressed={s.id === picked}
              aria-label={`Read ${s.name}`}
              onClick={() => read(s.id)}
              data-voice="tap"
              className="fd-recon-pick"
            >
              {s.label}
            </button>
          ))}
        </div>
        <label
          className={cn("fd-recon-camera", pair && "is-off")}
          title="Slide the camera along the base, or drag across the picture"
        >
          <span className="label">Camera</span>
          <input
            {...inputProps}
            type="range"
            disabled={pair}
            aria-valuetext={
              cam === 0
                ? "Centre of the base"
                : `${Math.abs(cam)} steps ${cam < 0 ? "left" : "right"}`
            }
            className="fd-recon-range"
          />
        </label>
        <button
          type="button"
          aria-pressed={pair}
          onClick={() => setPair((on) => !on)}
          data-voice="lamp"
          className="fd-recon-toggle"
        >
          Stereo pair
        </button>
      </div>
    </div>
  );
}
