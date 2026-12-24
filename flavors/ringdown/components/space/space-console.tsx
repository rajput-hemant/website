"use client";

import * as React from "react";
import Link from "next/link";
import { projectHref } from "@/flavors/ringdown/lib/collection";
import { setDialFigure } from "@/flavors/ringdown/lib/harmonograph/dial";
import {
  figuresFor,
  MAX_POINTS,
  plateOf,
  pointCount,
  traceInto,
  type FigureSource,
} from "@/flavors/ringdown/lib/harmonograph/figure";
import {
  onPageHover,
  pageHover,
  setPageHover,
} from "@/flavors/ringdown/lib/harmonograph/hover";
import { figurePath } from "@/flavors/ringdown/lib/harmonograph/path";
import {
  DAMP_TICKS,
  dampReadout,
  dampToV,
  dialFigure,
  FIND,
  labelSide,
  nearest,
  pointsOf,
  RATIO_TICKS,
  ratioReadout,
  ratioToU,
  type Point,
} from "@/flavors/ringdown/lib/harmonograph/space";
import { cn, cssVars } from "@/flavors/ringdown/lib/utils";

import { useMotionOn } from "@/components/semantic/use-root-data";

import { DIAL_FIGURE_ID } from "../harmonograph/figure-defs";
import { BrassDial } from "./brass-dial";
import { H, PAD, PlotGrid, W, X, Y } from "./plot-frame";

const pct = (n: number) => `${(n * 100).toFixed(3)}%`;

/** Plate rows and plot points light with the dials, outside React. */
const ROW = "li[data-project]";
/** The stamp over the instrument's card (projects page), set on a find. */
const STAMP = ".rd-find-stamp";
/** Nothing is pointed at while the page is rendered on the server. */
const noHover = () => -1;

/**
 * The projects index's instrument: a plot of parameter space (ratio
 * across, damping up) with every plate as a point, and two brass dials
 * that set a point of their own. Wherever the dials stand, the pen draws
 * the figure there (on the card beside the dials, and on the live
 * instrument); the nearest plate lights in the list, and a setting close
 * enough to a plate finds it, drawing exactly that plate's figure.
 * Clicking a point turns the dials to it. Hovering or focusing a plate in
 * the list lights its point and draws it on the instrument.
 */
export function SpaceConsole({
  sources,
  className,
}: {
  sources: readonly FigureSource[];
  className?: string;
}) {
  const figures = React.useMemo(() => figuresFor(sources), [sources]);
  const points = React.useMemo(() => pointsOf(figures), [figures]);
  const first = points[0];
  const [u, setU] = React.useState(first?.u ?? 0.5);
  const [v, setV] = React.useState(first?.v ?? 0.5);
  const [hover, setHover] = React.useState(-1);
  const [touched, setTouched] = React.useState(false);
  const motion = useMotionOn();

  const near = nearest(points, u, v);
  const isFound = near.index >= 0 && near.distance <= FIND;
  const nearFigure = near.index >= 0 ? (figures[near.index] ?? null) : null;
  const figure = React.useMemo(
    () => dialFigure(u, v, nearFigure, isFound),
    [u, v, nearFigure, isFound]
  );

  // Buffers for the drawing, made once.
  const buffers = React.useRef<{ xy: Float32Array; s: number[] } | null>(null);
  // The card's line, rewritten once per frame at most while the dials turn.
  React.useEffect(() => {
    const path = document.getElementById(DIAL_FIGURE_ID);
    if (!path) return;
    buffers.current ??= {
      xy: new Float32Array(MAX_POINTS * 2),
      s: [0, 0, 0, 0, 0, 0],
    };
    const { xy, s } = buffers.current;
    const frame = requestAnimationFrame(() => {
      const count = pointCount(figure);
      traceInto(figure, 0, figure.swings, count, xy, s);
      path.setAttribute("d", figurePath(xy.subarray(0, count * 2)));
    });
    return () => cancelAnimationFrame(frame);
  }, [figure]);

  // The live instrument draws the setting once the dials have stopped.
  React.useEffect(() => {
    if (!touched) return;
    const timer = window.setTimeout(() => setDialFigure(figure), 160);
    return () => window.clearTimeout(timer);
  }, [figure, touched]);
  React.useEffect(() => () => setDialFigure(null), []);

  // The nearest plate's row and point carry data-near; a found one, data-found.
  React.useEffect(() => {
    const rows = document.querySelectorAll<HTMLElement>(ROW);
    for (const row of rows) {
      const i = Number(row.dataset.index);
      row.toggleAttribute("data-near", i === near.index);
      row.toggleAttribute("data-found", i === near.index && isFound);
    }
  }, [near.index, isFound]);

  // Ringing the find: the dials turned onto a plate stamp the instrument's
  // card with its number (a CSS one-shot, so nothing runs after it lands).
  // The stamp names the plate on the card, so it is withheld while a row
  // pointed at draws another plate, and lands again when the row is left.
  const rung = touched && isFound && nearFigure !== null;
  const drawn = React.useSyncExternalStore(onPageHover, pageHover, noHover);
  const stamp =
    rung && nearFigure && (drawn < 0 || drawn === nearFigure.index)
      ? `Pl. ${plateOf(nearFigure.index)}`
      : "";
  React.useEffect(() => {
    for (const el of document.querySelectorAll<HTMLElement>(STAMP)) {
      el.textContent = stamp;
      el.toggleAttribute("data-rung", stamp !== "");
    }
  }, [stamp]);
  React.useEffect(
    () => () => {
      for (const el of document.querySelectorAll<HTMLElement>(STAMP)) {
        el.textContent = "";
        el.removeAttribute("data-rung");
      }
    },
    []
  );

  // A plate under the pointer or the keyboard in the list lights its point.
  React.useEffect(() => {
    const rowOf = (t: EventTarget | null) =>
      t instanceof Element ? t.closest<HTMLElement>(ROW) : null;
    const over = (e: Event) => {
      const row = rowOf(e.target);
      if (!row) return;
      const i = Number(row.dataset.index);
      setHover(i);
      setPageHover(i);
    };
    const out = (e: PointerEvent | FocusEvent) => {
      const row = rowOf(e.target);
      if (!row) return;
      if (e.relatedTarget instanceof Node && row.contains(e.relatedTarget))
        return;
      setHover(-1);
      setPageHover(-1);
    };
    document.addEventListener("pointerover", over);
    document.addEventListener("focusin", over);
    document.addEventListener("pointerout", out);
    document.addEventListener("focusout", out);
    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("focusin", over);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("focusout", out);
      setPageHover(-1);
    };
  }, []);

  // Turning the dials to a point: eased over a few frames, then still.
  const travel = React.useRef(0);
  const turnTo = (tu: number, tv: number) => {
    setTouched(true);
    cancelAnimationFrame(travel.current);
    if (!motion) {
      setU(tu);
      setV(tv);
      return;
    }
    const fromU = u;
    const fromV = v;
    let start = -1;
    const step = (now: number) => {
      if (start < 0) start = now;
      const k = Math.min(1, (now - start) / 520);
      const e = 1 - Math.pow(1 - k, 3);
      setU(fromU + (tu - fromU) * e);
      setV(fromV + (tv - fromV) * e);
      if (k < 1) travel.current = requestAnimationFrame(step);
    };
    travel.current = requestAnimationFrame(step);
  };
  React.useEffect(() => () => cancelAnimationFrame(travel.current), []);

  const nearName = nearFigure ? nearFigure.name || "Untitled" : "";
  const ratioTicks = RATIO_TICKS.map(([a, b]) => ({
    at: ratioToU(a / b),
    label: `${a}:${b}`,
  }));
  const dampTicks = DAMP_TICKS.map((d) => ({
    at: dampToV(d),
    label: String(d),
  }));

  const pick = (e: React.MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) return;
    const x = ((e.clientX - box.left) / box.width) * W;
    const y = ((e.clientY - box.top) / box.height) * H;
    // One point's reach, in plot units: 22 CSS px on screen.
    const reach = (22 / box.width) * W;
    let best: Point | null = null;
    let gap = reach;
    for (const p of points) {
      const d = Math.hypot(X(p.u) - x, Y(p.v) - y);
      if (d <= gap) {
        gap = d;
        best = p;
      }
    }
    if (best) {
      turnTo(best.u, best.v);
      return;
    }
    const u = (x - PAD.left) / (W - PAD.left - PAD.right);
    const v = (H - PAD.bottom - y) / (H - PAD.top - PAD.bottom);
    if (u < 0 || u > 1 || v < 0 || v > 1) return;
    turnTo(u, v);
  };

  return (
    <div
      className={cn("rd-space", className)}
      style={cssVars({ "--u": pct(u), "--v": pct(v) })}
      data-found={isFound ? "" : undefined}
      data-rung={rung ? "" : undefined}
    >
      <figure className="rd-plot-figure">
        {/* On a phone the upright axis title gives way to this caption. */}
        <p aria-hidden className="mb-2 label md:hidden">
          Damping per swing, up the plot
        </p>
        <div className="rd-plot relative">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            aria-hidden
            focusable="false"
            className="block h-auto w-full"
          >
            <PlotGrid />
            {/* The dials' setting: hairlines to both axes and a reticle. */}
            <line
              x1={X(u)}
              x2={X(u)}
              y1={PAD.top}
              y2={H - PAD.bottom}
              className="rd-plot-cross"
            />
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={Y(v)}
              y2={Y(v)}
              className="rd-plot-cross"
            />
            <circle cx={X(u)} cy={Y(v)} r={14} className="rd-plot-reticle" />
            <ellipse
              cx={X(u)}
              cy={Y(v)}
              rx={FIND * (W - PAD.left - PAD.right)}
              ry={FIND * (H - PAD.top - PAD.bottom)}
              className="rd-plot-reach"
            />
          </svg>
          {/*
           * The plates as points, over the plot. A click turns the dials to
           * the point nearest it (points close on a phone overlap, so the
           * nearest wins, not the topmost), or to the setting clicked when
           * no point is near.
           */}
          <div
            aria-hidden
            className="rd-plot-points absolute inset-0"
            onClick={pick}
          >
            {points.map((p) => {
              const f = figures[p.index];
              return (
                <span
                  key={p.index}
                  className="rd-point"
                  data-near={p.index === near.index ? "" : undefined}
                  data-found={
                    p.index === near.index && isFound ? "" : undefined
                  }
                  data-hover={p.index === hover ? "" : undefined}
                  data-table={f?.table ? "" : undefined}
                  data-side={labelSide(points, p)}
                  style={cssVars({
                    "--px": pct(X(p.u) / W),
                    "--py": pct(Y(p.v) / H),
                  })}
                >
                  <span className="rd-point-dot" />
                  <span className="rd-point-label">{plateOf(p.index)}</span>
                </span>
              );
            })}
          </div>
        </div>
        <figcaption className="mt-3 label">
          Fig. 2. Parameter space: every plate at its setting. Click a point to
          turn the dials to it.
        </figcaption>
      </figure>

      <div className="rd-console">
        <BrassDial
          label="Ratio"
          value={u}
          onChange={(n) => {
            cancelAnimationFrame(travel.current);
            setTouched(true);
            setU(n);
          }}
          ticks={ratioTicks}
          valueText={`${ratioReadout(u)} to 1`}
          readout={<>{ratioReadout(u)} : 1</>}
          className="rd-dial-ratio"
        />
        <div className="rd-console-card">
          <span className="rd-sheet relative block aspect-square">
            <svg
              viewBox="-116 -116 232 232"
              aria-hidden
              focusable="false"
              className="absolute inset-[7%] block size-[86%]"
            >
              <use href={`#${DIAL_FIGURE_ID}`} className="rd-ink" />
            </svg>
            <span
              key={stamp}
              aria-hidden
              className="rd-plate-number"
              data-rung={rung ? "" : undefined}
            >
              {isFound && nearFigure
                ? `Pl. ${plateOf(nearFigure.index)}`
                : "Set"}
            </span>
          </span>
        </div>
        <BrassDial
          label="Damping"
          value={v}
          onChange={(n) => {
            cancelAnimationFrame(travel.current);
            setTouched(true);
            setV(n);
          }}
          ticks={dampTicks}
          valueText={`${dampReadout(v)} a swing`}
          readout={<>δ {dampReadout(v)}</>}
          className="rd-dial-damp"
        />
        <p className="rd-console-read" aria-live="polite">
          {nearFigure ? (
            isFound ? (
              <>
                <span className="label text-accent">
                  Found · Plate {plateOf(nearFigure.index)}
                </span>
                <Link
                  href={projectHref(nearFigure.slug)}
                  className="rd-console-open"
                >
                  {nearName}
                  <span aria-hidden> →</span>
                </Link>
              </>
            ) : (
              <>
                <span className="label">
                  Nearest · Plate {plateOf(nearFigure.index)}
                </span>
                <span className="rd-console-near">{nearName}</span>
              </>
            )
          ) : (
            <span className="label">No plates on the plot</span>
          )}
        </p>
      </div>
    </div>
  );
}
