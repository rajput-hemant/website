"use client";

import * as React from "react";
import { LazySceneLoader } from "@/flavors/fiducial/components/scene/lazy-scene-loader";
import {
  ORBIT_PITCH,
  ORBIT_YAW,
  setReconLive,
} from "@/flavors/fiducial/lib/chamber/recon-live";
import {
  farthestPoint,
  leaderPath,
  spreadTips,
  TIP_GAP,
  tipOf,
  viewPath,
  viewPoint,
  type Fit,
  type TrackPoints,
} from "@/flavors/fiducial/lib/chamber/recon-view";
import { cn } from "@/flavors/fiducial/lib/utils";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";
import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";
import { SharedTransition } from "@/components/semantic/showcase/view-transition";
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
  tracks: { id: string; label: string; points: TrackPoints }[];
};

/** Camera positions on the range, per side. */
const STEPS = 40;
/** How much of the range the pointer alone sweeps, resting over the picture. */
const HOVER = 0.55;

/** How long the page stays still before a jump counts as landed. */
const SETTLE_MS = 450;
const SCROLL_KEYS = new Set([
  "PageDown",
  "PageUp",
  "ArrowDown",
  "ArrowUp",
  "Home",
  "End",
  " ",
]);

/**
 * Reads the event part by part. The readout under the reading line (or the
 * one chosen with a button, or by tapping a track or its number) is lit on
 * the reconstruction. The camera is a range input that a drag across the
 * picture also moves, and a mouse resting over the picture leans it too:
 * on the drawing it slides along the chamber's base, so near and far tracks
 * part while the vertex holds still; once the live scene is in, the same
 * control orbits the event in three dimensions. Red and cyan glasses show
 * the outer cameras' pair as one picture. Every redraw is on a change.
 */
export function ReconReader({
  sections,
  geometry,
  stereo,
  board,
  readoutOf,
  route,
  carry,
  children,
}: {
  sections: readonly ReaderSection[];
  geometry: ReaderGeometry;
  /** The outer cameras' pair, laid over each other in red and cyan. */
  stereo: React.ReactNode;
  /** The scene's board for this event (`encodeBoard(..., "recon")`). */
  board: string;
  /** Track label to readout id, for the live scene to light. */
  readoutOf: Readonly<Record<string, string>>;
  route: string;
  /**
   * The transition name the event's tracks carry from Home's plate: the
   * picture is where they land.
   */
  carry: string;
  /** The middle camera's picture: the poster, drawn live without WebGL. */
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
  const slot = React.useRef<HTMLDivElement>(null);
  const hover = React.useRef({ x: 0, y: 0 });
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

  // A reader scrolling by hand (wheel, touch, keys, or any scroll once the
  // jump to the chosen readout has landed) takes back the choice.
  React.useEffect(() => {
    if (forced === null) return;
    let armed = false;
    const release = () => setForced(null);
    const arm = () => {
      armed = true;
    };
    // Whether the jump has reached its readout (or the page's end, which
    // can stop it short). A scroll that ends anywhere else, such as one
    // already under way when the part was picked, is not the jump's end.
    const landed = () => {
      const el = document.getElementById(forced);
      if (!el) return true;
      const margin = Number.parseFloat(getComputedStyle(el).scrollMarginTop);
      const top = el.getBoundingClientRect().top - (margin || 0);
      const end =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 2;
      return Math.abs(top) < 4 || end;
    };
    const onScrollEnd = () => {
      if (landed()) arm();
    };
    // The jump has landed once the page has been still for a moment: a
    // smooth jump can run past any fixed time, so each of its scroll
    // events puts the arming off again. Where the browser says when a
    // scroll ends, that is the signal, and the timer only covers a jump
    // that never scrolled: a smooth scroll that stalls on a slow frame
    // must not arm halfway and then let go of the pick.
    const settle = "onscrollend" in window ? SETTLE_MS * 4 : SETTLE_MS;
    let timer = window.setTimeout(arm, settle);
    const onScroll = () => {
      if (armed) {
        release();
        return;
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(arm, settle);
    };
    const onKey = (event: KeyboardEvent) => {
      const t = event.target;
      if (
        t instanceof HTMLInputElement ||
        t instanceof HTMLTextAreaElement ||
        (t instanceof HTMLElement && t.isContentEditable)
      )
        return;
      if (SCROLL_KEYS.has(event.key)) release();
    };
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("touchmove", release, { passive: true });
    window.addEventListener("scrollend", onScrollEnd, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchmove", release);
      window.removeEventListener("scrollend", onScrollEnd);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
    };
  }, [forced]);

  // Lights the chosen readout wherever it is drawn: the picture, the pair,
  // the live scene and the readout itself.
  React.useEffect(() => {
    const root = stage.current?.closest("[data-fd-recon]");
    if (!root) return;
    for (const g of root.querySelectorAll<SVGGElement>("[data-track]"))
      g.toggleAttribute("data-on", g.dataset.track === picked);
    for (const id of ids)
      document
        .getElementById(id)
        ?.toggleAttribute("data-reading", id === picked);
    setReconLive({ lit: picked ?? "" });
  }, [picked, pair, ids]);

  /** Redraws the drawing from a camera at `cx` along the base. */
  const draw = React.useCallback(
    (cx: number) => {
      const root = stage.current;
      if (!root) return;
      const { fit, width, height } = geometry;
      const paths = (key: string, points: TrackPoints) => {
        const d = viewPath(fit, cx, points);
        for (const el of root.querySelectorAll(
          `[data-path="${CSS.escape(key)}"]`
        ))
          el.setAttribute("d", d);
      };
      paths("beam", geometry.beam);
      geometry.marks.forEach((points, i) => paths(`mark-${i}`, points));
      const tips: number[] = [];
      const ends: [number, number][] = [];
      const tip: [number, number] = [0, 0];
      for (const t of geometry.tracks) {
        paths(t.id, t.points);
        tipOf(fit, cx, t.points, width, height, tip);
        tips.push(tip[0], tip[1]);
        const j = farthestPoint(t.points) * 3;
        ends.push(
          viewPoint(
            fit,
            cx,
            t.points[j] ?? 0,
            t.points[j + 1] ?? 0,
            t.points[j + 2] ?? 0
          )
        );
      }
      spreadTips(tips, TIP_GAP, width, height);
      geometry.tracks.forEach((t, i) => {
        const x = tips[i * 2] ?? 0;
        const y = tips[i * 2 + 1] ?? 0;
        const label = root.querySelector(`[data-tip="${CSS.escape(t.id)}"]`);
        label?.setAttribute("x", String(x));
        label?.setAttribute("y", String(y));
        root
          .querySelector(`[data-leader="${CSS.escape(t.id)}"]`)
          ?.setAttribute("d", leaderPath(ends[i] ?? [0, 0], [x, y]));
      });
    },
    [geometry]
  );

  /** The camera, from the control and the resting pointer together. */
  const aim = React.useCallback(() => {
    const k = Math.max(-1, Math.min(1, cam / STEPS + hover.current.x));
    setReconLive({
      yaw: k * ORBIT_YAW,
      pitch: hover.current.y * ORBIT_PITCH,
    });
    // Once the live scene is in, the drawing is hidden: leave it be.
    if (slot.current?.querySelector("[data-scene-live]")) return;
    draw(k * geometry.reach);
  }, [cam, draw, geometry.reach]);

  React.useEffect(() => {
    aim();
  }, [aim]);

  React.useEffect(() => () => setReconLive({ yaw: 0, pitch: 0, lit: "" }), []);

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
            event.target instanceof HTMLElement ||
            event.target instanceof SVGElement
              ? event.target.closest<HTMLElement | SVGElement>("[data-pick]")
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
          onPointerMove={(event) => {
            if (event.pointerType !== "mouse" || !motion || dragging) return;
            const r = event.currentTarget.getBoundingClientRect();
            hover.current.x =
              ((event.clientX - r.left) / r.width - 0.5) * 2 * HOVER;
            hover.current.y =
              ((event.clientY - r.top) / r.height - 0.5) * 2 * 0.6;
            aim();
          }}
          onPointerLeave={() => {
            hover.current.x = 0;
            hover.current.y = 0;
            aim();
          }}
        >
          <SharedTransition name={carry} share="fd-carry">
            <div
              ref={slot}
              data-scene-slot
              data-scene-route={route}
              data-scene-board={board}
              data-fd-recon-slot={JSON.stringify(readoutOf)}
              className="fd-recon-slot"
            >
              <div data-scene-poster className="fd-recon-poster">
                {children}
              </div>
              <LazySceneLoader route={route} />
              <div className="fd-recon-tips">
                {geometry.tracks.map((t) => (
                  <span
                    key={t.id}
                    data-recon-tip={t.id}
                    data-pick={readoutOf[t.label]}
                    className="fd-recon-tip"
                  >
                    {t.label}
                  </span>
                ))}
              </div>
            </div>
          </SharedTransition>
        </div>
        {pair ? <div className="fd-recon-pair">{stereo}</div> : null}
        <p aria-hidden className="fd-recon-reading">
          {name ? <span>{name}</span> : null}
        </p>
      </div>

      {/* Says the live picture answers: seen only once it is live with motion
          on (styles.css). Under the picture, so it covers no track, and its
          line is held from the start, so it moves nothing. */}
      <p aria-hidden className="fd-recon-cue">
        <span className="fd-recon-cue-fine">
          Move over it to bend the field. Hold the mouse button to loosen it.
        </span>
        <span className="fd-recon-cue-touch">
          Rest a finger on it to bend the field
        </span>
      </p>

      <div className="fd-recon-controls">
        <div role="group" aria-label="Read a part" className="fd-recon-picks">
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
          title="Turn the camera, or drag across the picture"
        >
          <span className="label">Camera</span>
          <input
            {...inputProps}
            type="range"
            disabled={pair}
            aria-valuetext={
              cam === 0
                ? "Square on"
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
          Red/cyan stereo
        </button>
      </div>
    </div>
  );
}
