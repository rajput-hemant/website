"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { projectHref } from "@/flavors/fiducial/lib/collection";
import { cn } from "@/flavors/fiducial/lib/utils";

import { forwardTypes } from "@/lib/showcase/view-transition";
import { usePanZoom } from "@/components/semantic/showcase/use-pan-zoom";
import { usePrefersReducedMotion } from "@/components/semantic/use-media-query";
import { useMotionOn } from "@/components/semantic/use-root-data";

import {
  nearestEvent,
  plateAt,
  plateFigures,
  type TableBox,
} from "./table-math";

export type TableEvent = {
  index: number;
  figure: string;
  name: string;
  slug: string;
  /** The vertex, as fractions of the plate across and down. */
  vu: number;
  vv: number;
};

type View = "1" | "2" | "3";

const VIEWS: { id: View; label: string }[] = [
  { id: "1", label: "View 1" },
  { id: "2", label: "View 2" },
  { id: "3", label: "View 3" },
];

/** The projector's reach, past the whole plate. */
const MAX_ZOOM = 6;
/** How close the stage flies in on an event chosen in the log. */
const FLY_ZOOM = 2.4;
/** The projection the table opens at: magnified, so a drag moves it at once. */
const OPEN_ZOOM = 1.6;
/**
 * The chamber's window as fractions of the plate (`.fd-rim`, drawn in the
 * plate's own units), or the whole plate if it is not drawn.
 */
function windowBox(plate: HTMLElement) {
  const rim = plate.querySelector(".fd-rim");
  const svg = rim instanceof SVGGraphicsElement ? rim.ownerSVGElement : null;
  if (!rim || !(rim instanceof SVGGraphicsElement) || !svg) {
    return { x: 0, y: 0, w: 1, h: 1 };
  }
  const box = rim.getBBox();
  const view = svg.viewBox.baseVal;
  if (!(box.width > 0 && box.height > 0 && view.width > 0 && view.height > 0))
    return { x: 0, y: 0, w: 1, h: 1 };
  return {
    x: box.x / view.width,
    y: box.y / view.height,
    w: box.width / view.width,
    h: box.height / view.height,
  };
}

/** How far past covering the table the opening projection reaches. */
const OPEN_COVER = 1.18;
/** Degrees the chamber leans as the pointer crosses the table. */
const LEAN = 7;
const FLIGHT_MS = 700;
/** How near the reticle's centre a vertex must be to be read, in CSS px. */
const RETICLE_PX = 42;

const ROW = "[data-fd-log] [data-project]";

/**
 * The scanning table at work: the plate pans under a fixed reticle and the
 * projector zooms (drag, pinch, Ctrl or Cmd with the wheel, the arrow keys
 * and `+` `-` `0` on the focused table, or the buttons). It opens magnified
 * on the event nearest the middle, so the first drag moves it. The reticle reads
 * the table coordinates under it and names the event it sits on; Enter
 * opens that event. Pointing at a row of the scanning log rings its event,
 * and choosing one (focus, or a click or tap on a circled figure) flies the
 * stage to it; a click or tap on the figure already in the reticle opens it. Three camera views tilt the chamber so near and far tracks part.
 * A plain wheel and a vertical swipe scroll the page; nothing animates with
 * motion off, and every frame stops when the stage does.
 */
export function TableStage({
  events,
  label,
  plate,
  children,
}: {
  events: readonly TableEvent[];
  label: string;
  plate: { width: number; height: number; roll: number; picture: number };
  children: React.ReactNode;
}) {
  const router = useRouter();
  const motionOn = useMotionOn();
  const reduced = usePrefersReducedMotion();
  const motion = motionOn && !reduced;
  const helpId = React.useId();
  const viewport = React.useRef<HTMLDivElement | null>(null);
  const content = React.useRef<HTMLDivElement | null>(null);
  const coordsRef = React.useRef<HTMLSpanElement>(null);
  const zoomRef = React.useRef<HTMLSpanElement>(null);
  const box = React.useRef<TableBox>({ vw: 0, vh: 0, l: 0, t: 0, w: 1, h: 1 });
  const flight = React.useRef(0);
  const [minScale, setMinScale] = React.useState(0.25);
  const [view, setView] = React.useState<View>("2");
  const [reticle, setReticle] = React.useState(-1);
  const [chosen, setChosen] = React.useState(-1);
  const reticleRef = React.useRef(-1);
  /** The circled event under the press, read before pointer capture retargets the click. */
  const pressed = React.useRef(-1);
  /** The transform at a touch press, put back if the browser takes the swipe to scroll. */
  const pressedAt = React.useRef({ x: 0, y: 0, scale: 1 });
  const opened = React.useRef(false);

  const onChange = React.useEffectEvent(
    (t: { x: number; y: number; scale: number }) => {
      const b = box.current;
      const el = content.current;
      if (el) el.style.setProperty("--inv", String(1 / t.scale));
      const fig = plateFigures(b, t, plate.width, plate.height);
      if (coordsRef.current) coordsRef.current.textContent = fig.coords;
      if (zoomRef.current)
        zoomRef.current.textContent = (t.scale / minScale).toFixed(1);
      const near = nearestEvent(events, b, t, RETICLE_PX);
      if (near !== reticleRef.current) {
        reticleRef.current = near;
        setReticle(near);
      }
    }
  );

  const pz = usePanZoom({
    minScale,
    maxScale: minScale * MAX_ZOOM,
    keyStep: 56,
    bounds: (scale) => {
      const b = box.current;
      // The whole plate sits still in the middle; magnified at all, the
      // stage travels until a plate edge reaches the reticle, so any point
      // of the plate can come under it.
      const whole = scale <= Math.min(1, b.vw / b.w, b.vh / b.h) * 1.001;
      const fit = (
        view: number,
        start: number,
        size: number
      ): [number, number] => {
        const span = size * scale;
        if (whole) {
          const at = (view - span) / 2 - start;
          return [at, at];
        }
        return [view / 2 - span - start, view / 2 - start];
      };
      const [minX, maxX] = fit(b.vw, b.l, b.w);
      const [minY, maxY] = fit(b.vh, b.t, b.h);
      return { minX, maxX, minY, maxY };
    },
    onChange: (t) => onChange(t),
  });

  const { viewportRef, contentRef } = pz;
  const setViewport = React.useCallback(
    (el: HTMLDivElement | null) => {
      viewport.current = el;
      viewportRef(el);
    },
    [viewportRef]
  );
  const setContent = React.useCallback(
    (el: HTMLDivElement | null) => {
      content.current = el;
      contentRef(el);
    },
    [contentRef]
  );

  // Measures the table and the plate's place on it; the plate is laid out
  // by CSS (fit to width on a wide table, to height on a narrow one).
  const measure = React.useEffectEvent(() => {
    const v = viewport.current;
    const c = content.current;
    if (!v || !c) return;
    box.current = {
      vw: v.clientWidth,
      vh: v.clientHeight,
      l: c.offsetLeft,
      t: c.offsetTop,
      w: c.offsetWidth || 1,
      h: c.offsetHeight || 1,
    };
    const b = box.current;
    const next = Math.min(1, b.vw / b.w, b.vh / b.h);
    setMinScale((prev) => (Math.abs(prev - next) > 1e-3 ? next : prev));
    if (!opened.current && b.vw > 0 && events.length > 0) {
      // Opens magnified on the first event: the plate travels from the start.
      opened.current = true;
      // The event nearest the middle: the magnified plate covers the table.
      let e = events[0];
      for (const c of events)
        if (
          e &&
          Math.hypot(c.vu - 0.5, c.vv - 0.5) <
            Math.hypot(e.vu - 0.5, e.vv - 0.5)
        )
          e = c;
      if (e) {
        // Magnified, and never short of the table: the chamber's window
        // (the rim, inset in the plate) fills the table top to bottom from
        // the first frame, with enough over that a turned view stays covered.
        const win = windowBox(c);
        const cover =
          Math.max(b.vw / (b.w * win.w), b.vh / (b.h * win.h)) * OPEN_COVER;
        const scale = Math.min(
          next * MAX_ZOOM,
          Math.max(next * OPEN_ZOOM, cover)
        );
        // Its event as near the reticle as the plate can come while the
        // window still covers the table on every side.
        const fit = (
          view: number,
          start: number,
          size: number,
          from: number,
          span: number,
          at: number
        ) =>
          Math.min(
            -start - from * size * scale,
            Math.max(view - start - (from + span) * size * scale, at)
          );
        pz.set({
          scale,
          x: fit(
            b.vw,
            b.l,
            b.w,
            win.x,
            win.w,
            b.vw / 2 - b.l - e.vu * b.w * scale
          ),
          y: fit(
            b.vh,
            b.t,
            b.h,
            win.y,
            win.h,
            b.vh / 2 - b.t - e.vv * b.h * scale
          ),
        });
        return;
      }
    }
    pz.set({});
  });

  React.useEffect(() => {
    const v = viewport.current;
    if (!v) return;
    measure();
    const observer = new ResizeObserver(() => measure());
    observer.observe(v);
    return () => observer.disconnect();
  }, []);

  const reclamp = React.useEffectEvent(() => pz.set({}));
  React.useEffect(() => {
    reclamp();
  }, [minScale]);

  const stop = () => cancelAnimationFrame(flight.current);

  /** Brings a vertex under the reticle at `zoom` times the whole plate. */
  const zoomedIn = React.useEffectEvent(() => pz.get().scale > minScale * 1.05);

  const flyTo = (index: number, zoom: number) => {
    const e = events[index];
    if (e) flyToPoint(e.vu, e.vv, zoom);
  };

  /** Flies a point of the plate (fractions across and down) under the reticle. */
  const flyToPoint = (u: number, v: number, zoom: number) => {
    stop();
    const b = box.current;
    const from = { ...pz.get() };
    const scale = Math.min(
      minScale * MAX_ZOOM,
      Math.max(from.scale, minScale * zoom)
    );
    const x = b.vw / 2 - b.l - u * b.w * scale;
    const y = b.vh / 2 - b.t - v * b.h * scale;
    if (!motion) {
      pz.set({ x, y, scale });
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / FLIGHT_MS);
      const ease = 1 - (1 - k) ** 3;
      pz.set({
        x: from.x + (x - from.x) * ease,
        y: from.y + (y - from.y) * ease,
        scale: from.scale + (scale - from.scale) * ease,
      });
      if (k < 1) flight.current = requestAnimationFrame(step);
    };
    flight.current = requestAnimationFrame(step);
  };

  /** The same flight, for the log's listeners. */
  const flyFromLog = React.useEffectEvent((index: number, zoom: number) =>
    flyTo(index, zoom)
  );

  // The scanning log drives the table: a row under the pointer rings its
  // event; a row taking focus flies the stage to it.
  React.useEffect(() => {
    let pending = 0;
    const indexOf = (target: EventTarget | null) => {
      const row =
        target instanceof Element ? target.closest<HTMLElement>(ROW) : null;
      const n = Number(row?.dataset.index ?? -1);
      return Number.isInteger(n) ? n : -1;
    };
    const over = (e: PointerEvent) => {
      const i = indexOf(e.target);
      if (i < 0) return;
      setChosen(i);
      window.clearTimeout(pending);
      // Only a zoomed table travels on a hover; the whole plate shows it.
      if (zoomedIn()) pending = window.setTimeout(() => flyFromLog(i, 1), 220);
    };
    const out = (e: PointerEvent) => {
      const row = e.target instanceof Element ? e.target.closest(ROW) : null;
      if (!row) return;
      if (e.relatedTarget instanceof Node && row.contains(e.relatedTarget))
        return;
      window.clearTimeout(pending);
      setChosen(-1);
    };
    const focus = (e: FocusEvent) => {
      const i = indexOf(e.target);
      if (i < 0) return;
      setChosen(i);
      flyFromLog(i, FLY_ZOOM);
    };
    const blur = (e: FocusEvent) => {
      if (indexOf(e.target) >= 0 && indexOf(e.relatedTarget) < 0) setChosen(-1);
    };
    document.addEventListener("pointerover", over);
    document.addEventListener("pointerout", out);
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", blur);
    return () => {
      window.clearTimeout(pending);
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", blur);
    };
  }, []);

  // Rings on the plate and in the log follow the choice and the reticle.
  React.useEffect(() => {
    const c = content.current;
    if (!c) return;
    for (const el of c.querySelectorAll("[data-event],[data-vertex]")) {
      const n = Number(
        el.getAttribute("data-event") ?? el.getAttribute("data-vertex")
      );
      el.toggleAttribute("data-chosen", n === chosen);
      el.toggleAttribute("data-reticle", n === reticle);
    }
    for (const row of document.querySelectorAll<HTMLElement>(ROW)) {
      row.toggleAttribute(
        "data-reticle",
        Number(row.dataset.index) === reticle
      );
    }
  }, [chosen, reticle]);

  React.useEffect(() => stop, []);

  // The chamber leans toward a resting mouse. The lean is written at most
  // once a frame, to a tenth of a degree, as `--tilt-x` and `--tilt-y` on
  // the turning stage itself (registered as not inherited in styles.css),
  // so a move restyles one element and the layers inside only re-composite.
  const lean = React.useRef({ u: 0, v: 0, frame: 0, x: "", y: "" });
  const writeLean = React.useCallback(() => {
    const l = lean.current;
    l.frame = 0;
    const stage =
      content.current?.querySelector<HTMLElement>(".fd-depth-stage");
    if (!stage) return;
    const y = `${(Math.round(l.u * 2 * LEAN * 10) / 10).toFixed(1)}deg`;
    const x = `${(Math.round(-l.v * 2 * LEAN * 0.6 * 10) / 10).toFixed(1)}deg`;
    if (x === l.x && y === l.y) return;
    l.x = x;
    l.y = y;
    stage.style.setProperty("--tilt-x", x);
    stage.style.setProperty("--tilt-y", y);
  }, []);
  const leanTo = (u: number, v: number) => {
    const l = lean.current;
    l.u = u;
    l.v = v;
    if (!l.frame) l.frame = requestAnimationFrame(writeLean);
  };
  React.useEffect(() => () => cancelAnimationFrame(lean.current.frame), []);

  const current = reticle >= 0 ? events[reticle] : undefined;

  return (
    <div className="fd-table-stage">
      <div
        ref={setViewport}
        {...pz.viewportProps}
        role="group"
        aria-label={label}
        aria-describedby={helpId}
        data-view={view}
        className="fd-table-viewport"
        onPointerDown={(event) => {
          stop();
          // Read the mark now: the pan captures the pointer, so the click
          // that follows is aimed at the table, not the mark.
          const mark =
            event.target instanceof Element
              ? event.target.closest<HTMLElement>("[data-event]")
              : null;
          const i = Number(mark?.dataset.event ?? -1);
          pressed.current = Number.isInteger(i) ? i : -1;
          pressedAt.current = { ...pz.get() };
        }}
        onPointerCancel={(event) => {
          // A vertical swipe the browser took for the page: undo the nudge.
          if (event.pointerType === "touch") pz.set(pressedAt.current);
        }}
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse" || !motion) return;
          const r = event.currentTarget.getBoundingClientRect();
          leanTo(
            (event.clientX - r.left) / r.width - 0.5,
            (event.clientY - r.top) / r.height - 0.5
          );
        }}
        onPointerLeave={() => leanTo(0, 0)}
        onWheel={stop}
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.target === event.currentTarget) {
            if (current) {
              event.preventDefault();
              router.push(projectHref(current.slug));
            }
            return;
          }
          if (event.target === event.currentTarget) stop();
          // 0 shows the whole plate, as the button does: the shared reset
          // would return to the hook's first transform instead.
          if (event.key === "0" && event.target === event.currentTarget) {
            event.preventDefault();
            pz.set({ scale: minScale });
            return;
          }
          pz.viewportProps.onKeyDown(event);
        }}
        onClick={(event) => {
          // A press without travel (a drag never gets here) picks.
          const i = pressed.current;
          pressed.current = -1;
          if (i >= 0 && events[i]) {
            // A figure already in the reticle opens; any other flies in.
            const slug = events[i]?.slug;
            if (i === reticleRef.current && slug) {
              router.push(projectHref(slug), {
                transitionTypes: forwardTypes(),
              });
              return;
            }
            setChosen(i);
            flyTo(i, FLY_ZOOM);
            return;
          }
          if (event.detail === 0 || zoomedIn()) return;
          // On the whole plate a tap flies in to where it landed.
          const r = event.currentTarget.getBoundingClientRect();
          const [u, v] = plateAt(
            box.current,
            pz.get(),
            event.clientX - r.left,
            event.clientY - r.top
          );
          if (u >= 0 && u <= 1 && v >= 0 && v <= 1) flyToPoint(u, v, OPEN_ZOOM);
        }}
      >
        <div ref={setContent} className="fd-table-plate">
          <div className="fd-depth">
            <div className="fd-depth-stage">{children}</div>
          </div>
        </div>
        <svg
          aria-hidden
          focusable="false"
          viewBox="-40 -40 80 80"
          className="fd-reticle"
        >
          <circle r="17" />
          <path d="M-38 0H-22M22 0H38M0 -38V-22M0 22V38M-4 0H4M0 -4V4" />
        </svg>
        <p id={helpId} className="sr-only">
          Drag, or use the arrow keys, to move the plate under the reticle; plus
          and minus zoom the projector and 0 shows the whole plate. Enter opens
          the event in the reticle.
        </p>
      </div>

      <p aria-hidden className="fd-table-hint">
        <span>Drag to move</span>
        {/* Keys and the wheel for a mouse and keyboard; a pinch and a tap for a finger. */}
        <span className="fd-hint-fine">
          <kbd>Ctrl</kbd> + wheel, <kbd>+</kbd> <kbd>−</kbd> to zoom
        </span>
        <span className="fd-hint-touch">Pinch to zoom</span>
        {/* A blank plate has no figure to fly to. */}
        {events.length > 0 ? (
          <>
            <span className="fd-hint-fine">Click a figure to fly to it</span>
            <span className="fd-hint-touch">Tap a figure to fly to it</span>
          </>
        ) : null}
      </p>
      <div className="fd-table-bar">
        <p className="fd-table-readout" aria-hidden>
          <span>
            X <span ref={coordsRef}>0500.0 Y 0250.0</span> mm
          </span>
          <span>
            Proj. ×<span ref={zoomRef}>1.0</span>
          </span>
          <span className="max-md:hidden">
            Roll {plate.roll} · Fr {plate.picture}
          </span>
        </p>
        <div className="fd-table-tools">
          <fieldset className="fd-views">
            <legend className="sr-only">Camera</legend>
            {VIEWS.map((v) => (
              <label key={v.id} className="fd-view">
                <input
                  type="radio"
                  name="fd-view"
                  value={v.id}
                  checked={view === v.id}
                  onChange={() => setView(v.id)}
                  data-voice="tap"
                  className="sr-only"
                />
                <span>{v.label}</span>
              </label>
            ))}
          </fieldset>
          <span className="fd-zoom">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => {
                stop();
                pz.zoomBy(1 / 1.4);
              }}
            >
              −
            </button>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => {
                stop();
                pz.zoomBy(1.4);
              }}
            >
              +
            </button>
            <button
              type="button"
              onClick={() => {
                stop();
                pz.set({ scale: minScale });
              }}
              className="fd-zoom-all"
            >
              Whole plate
            </button>
          </span>
        </div>
      </div>

      <p
        aria-live="polite"
        className={cn("fd-table-found", current && "is-on")}
      >
        {current ? (
          <>
            <span className="fd-found-label">
              In the reticle · {current.figure}
            </span>{" "}
            <Link
              href={projectHref(current.slug)}
              transitionTypes={forwardTypes()}
              className="fd-found-link"
            >
              {current.name}
            </Link>
          </>
        ) : (
          <span className="fd-found-label">
            {events.length > 0
              ? "Drag the plate to bring a vertex under the reticle, or click a circled figure"
              : "Nothing was found on this frame"}
          </span>
        )}
      </p>
    </div>
  );
}
