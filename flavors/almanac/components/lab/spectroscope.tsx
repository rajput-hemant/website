"use client";

import * as React from "react";
import Link from "next/link";
import { RingRange } from "@/flavors/almanac/components/almanac/ring-range";
import { capital, pad2, spell } from "@/flavors/almanac/lib/almanac";
import {
  bandAt,
  lineBreadth,
  nearestLine,
  nmText,
  RED_NM,
  spectralHex,
  type SpectralLine,
} from "@/flavors/almanac/lib/spectrum";
import { cn } from "@/flavors/almanac/lib/utils";

export type SpectroscopeInstrument = {
  n: number;
  slug: string;
  title: string;
  year: number;
};

// The drawing: the scale over the band, the letters and names under it.
const W = 720;
const X0 = 24;
const X1 = W - 24;
const BAND_TOP = 46;
const BAND_H = 64;
const H = 210;
const f = (n: number) => n.toFixed(1);
const xAt = (nm: number) => X0 + (X1 - X0) * bandAt(nm);
/** A press must travel this far (CSS px) before it is a drag: mouse, finger. */
const SLOP_MOUSE = 4;
const SLOP_TOUCH = 10;
/** The eyepiece's power over the band. */
const POWER = 5;

/** Stops for the band's gradient, every 10 nm from red to violet. */
const STOPS = Array.from({ length: 35 }, (_, i) => {
  const nm = RED_NM - i * 10;
  return { offset: bandAt(nm), color: spectralHex(nm) };
});

/**
 * The register through the spectroscope: the band of the spectrum, red at
 * the left, with a dark line for every mounting the instruments name, each
 * lettered as Fraunhofer lettered the sun's. Slide the cross-wire along
 * the band (drag across it, click or tap near a line, or use the range:
 * arrows, Home and End) and the eyepiece shows the line magnified; the
 * readout names the mounting and the instruments it is used on. The wire
 * moves by a CSS ease between lines, so nothing runs at rest; with motion
 * off it steps. A vertical swipe scrolls (`touch-action: pan-y`), the
 * release is heard on the window, a buttonless move ends a lost press, a
 * touch drag swallows no click and the band takes no selection.
 */
export function Spectroscope({
  lines,
  instruments,
  className,
}: {
  lines: readonly SpectralLine[];
  instruments: readonly SpectroscopeInstrument[];
  className?: string;
}) {
  const id = React.useId();
  const gradient = `${id}-band`;
  const clip = `${id}-field`;
  const [at, setAt] = React.useState(0);
  const surfaceRef = React.useRef<HTMLDivElement>(null);
  const svgRef = React.useRef<SVGSVGElement>(null);
  const last = lines.length - 1;
  // The range runs along the band, red to violet, as the wire does; the
  // lines themselves keep the order they were lettered in.
  const order = lines
    .map((_, i) => i)
    .sort((a, b) => (lines[b]?.nm ?? 0) - (lines[a]?.nm ?? 0));
  const most = Math.max(1, ...lines.map((l) => l.used.length));

  // A drag along the band carries the wire to the nearest line.
  React.useEffect(() => {
    const surface = surfaceRef.current;
    const svg = svgRef.current;
    if (!surface || !svg || lines.length === 0) return;
    let pointer = -1;
    let touch = false;
    let x0 = 0;
    let y0 = 0;
    let dragging = false;
    const place = (clientX: number) => {
      const r = svg.getBoundingClientRect();
      const u = ((clientX - r.left) / Math.max(1, r.width)) * W;
      const i = nearestLine(lines, (u - X0) / (X1 - X0));
      if (i >= 0) setAt(i);
    };
    const stop = () => {
      pointer = -1;
      dragging = false;
      surface.removeAttribute("data-dragging");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      // No button down: the release was lost (outside the window).
      if (e.buttons === 0) {
        stop();
        return;
      }
      if (!dragging) {
        const dx = e.clientX - x0;
        const dy = e.clientY - y0;
        if (Math.hypot(dx, dy) < (touch ? SLOP_TOUCH : SLOP_MOUSE)) return;
        // A finger moving up or down is the page's scroll.
        if (touch && Math.abs(dy) > Math.abs(dx)) {
          stop();
          return;
        }
        dragging = true;
        surface.setAttribute("data-dragging", "");
      }
      place(e.clientX);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      // A press let go where it began picks the line under it.
      if (!dragging) place(e.clientX);
      stop();
    };
    const cancel = (e: PointerEvent) => {
      if (e.pointerId === pointer) stop();
    };
    const down = (e: PointerEvent) => {
      if (pointer !== -1 || e.button !== 0) return;
      pointer = e.pointerId;
      touch = e.pointerType === "touch";
      // A mouse or pen press here never starts a text selection; a finger's
      // default is kept, so the page still scrolls under it.
      if (!touch) e.preventDefault();
      x0 = e.clientX;
      y0 = e.clientY;
      dragging = false;
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cancel);
    };
    const noDrag = (e: Event) => e.preventDefault();
    surface.addEventListener("pointerdown", down);
    surface.addEventListener("dragstart", noDrag);
    return () => {
      surface.removeEventListener("pointerdown", down);
      surface.removeEventListener("dragstart", noDrag);
      stop();
    };
  }, [lines]);

  const line = lines[at];
  if (!line) return null;
  const wire = xAt(line.nm);
  const users = line.used.flatMap((n) => {
    const found = instruments.find((x) => x.n === n);
    return found ? [found] : [];
  });
  const usedText = `${capital(spell(users.length))} ${users.length === 1 ? "instrument" : "instruments"}`;

  const band = (
    <>
      <rect
        x={X0}
        y={BAND_TOP}
        width={X1 - X0}
        height={BAND_H}
        fill={`url(#${gradient})`}
        className="sp-light"
      />
      <rect
        className="sp-veil"
        x={X0}
        y={BAND_TOP}
        width={X1 - X0}
        height={BAND_H}
      />
      {lines.map((l) => {
        const w = lineBreadth(l, most);
        return (
          <rect
            key={l.letter}
            className="sp-line"
            x={f(xAt(l.nm) - w / 2)}
            y={BAND_TOP}
            width={f(w)}
            height={BAND_H}
          />
        );
      })}
    </>
  );

  return (
    <figure
      className={cn("spectroscope grid gap-x-10 gap-y-5", className)}
      aria-labelledby={`${id}-caption`}
    >
      <div className="min-w-0">
        <div
          ref={surfaceRef}
          className="sp-surface cursor-ew-resize"
          data-spectrum-surface=""
          aria-hidden
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            focusable="false"
            className="block h-auto w-full"
          >
            <defs>
              <linearGradient id={gradient} x1="0" x2="1" y1="0" y2="0">
                {STOPS.map((s) => (
                  <stop
                    key={s.offset}
                    offset={s.offset.toFixed(4)}
                    style={{ stopColor: s.color }}
                  />
                ))}
              </linearGradient>
            </defs>
            {/* The wavelength scale, every 10 nm, figured every 50. */}
            {Array.from({ length: 35 }, (_, i) => {
              const nm = RED_NM - i * 10;
              const x = xAt(nm);
              const major = nm % 50 === 0;
              return (
                <g key={nm}>
                  <line
                    className="sp-tick"
                    x1={f(x)}
                    y1={BAND_TOP - (major ? 12 : 6)}
                    x2={f(x)}
                    y2={BAND_TOP}
                  />
                  {major ? (
                    <text
                      className="sp-nm"
                      x={f(x)}
                      y={BAND_TOP - 20}
                      textAnchor="middle"
                    >
                      {nm}
                    </text>
                  ) : null}
                </g>
              );
            })}
            <rect
              className="sp-frame"
              x={X0}
              y={BAND_TOP}
              width={X1 - X0}
              height={BAND_H}
            />
            {band}
            {lines.map((l, i) => {
              const x = xAt(l.nm);
              return (
                <g
                  key={l.letter}
                  className="sp-mark"
                  data-on={i === at ? "" : undefined}
                >
                  <text
                    className="sp-letter"
                    x={f(x)}
                    y={BAND_TOP + BAND_H + 40}
                    textAnchor="middle"
                  >
                    {l.letter}
                  </text>
                  <text
                    className="sp-name"
                    x={f(x)}
                    y={BAND_TOP + BAND_H + 64}
                    textAnchor="middle"
                  >
                    {l.name}
                  </text>
                </g>
              );
            })}
            {/* The cross-wire, moved along the band by a CSS ease. */}
            <g
              className="sp-wire"
              style={{ transform: `translateX(${f(wire - X0)}px)` }}
            >
              <line
                x1={X0}
                y1={BAND_TOP - 8}
                x2={X0}
                y2={BAND_TOP + BAND_H + 8}
              />
              <path
                d={`M${X0 - 6} ${BAND_TOP - 14}h12l-6 8z M${X0 - 6} ${BAND_TOP + BAND_H + 14}h12l-6 -8z`}
              />
            </g>
            <text className="sp-end" x={X0} y={H - 4} textAnchor="start">
              Red
            </text>
            <text className="sp-end" x={X1} y={H - 4} textAnchor="end">
              Violet
            </text>
          </svg>
        </div>
        <label className="mt-2 grid gap-1" data-print="hide">
          <span className="caps">Set the wire on a line</span>
          <RingRange
            min={0}
            max={Math.max(0, last)}
            step={1}
            value={order.indexOf(at)}
            onChange={(e) => setAt(order[Number(e.currentTarget.value)] ?? at)}
            onValue={(i) => setAt(order[i] ?? at)}
            aria-valuetext={`Line ${line.letter}, ${nmText(line.nm)}, ${line.name}`}
            className="w-full"
            disabled={last < 1}
          />
        </label>
      </div>
      <div className="grid min-w-0 content-start gap-x-6 gap-y-3 sm:grid-cols-[7.5rem_minmax(0,1fr)]">
        {/* The eyepiece: the band about the wire at five times. */}
        <svg
          viewBox="-60 -60 120 120"
          focusable="false"
          aria-hidden
          className="sp-eyepiece block h-auto w-28 sm:w-full"
        >
          <defs>
            <clipPath id={clip}>
              <circle r={52} />
            </clipPath>
          </defs>
          <circle className="sp-field" r={52} />
          <g clipPath={`url(#${clip})`}>
            <g
              className="sp-zoom"
              style={{
                transform: `scale(${POWER}) translate(${f(-wire)}px, ${-(BAND_TOP + BAND_H / 2)}px)`,
              }}
            >
              {band}
            </g>
            <line className="sp-reticle" x1={0} y1={-52} x2={0} y2={52} />
            <line className="sp-reticle" x1={-52} y1={0} x2={52} y2={0} />
          </g>
          <circle className="sp-rim" r={52} />
          <circle className="sp-rim-outer" r={57} />
        </svg>
        <figcaption id={`${id}-caption`} className="min-w-0">
          <p className="caps">The register through the spectroscope</p>
          {/* Two lines kept, so a long name changes no height. */}
          <p
            className="mt-2 min-h-[2lh] text-h3 leading-snug"
            aria-live="polite"
          >
            Line <span className="text-accent">{line.letter}</span>,{" "}
            <span className="figures">{nmText(line.nm)}</span>:{" "}
            <span className="text-accent">{line.name}</span>
          </p>
          <p className="mt-1 text-soft">
            {usedText} {users.length === 1 ? "shows" : "show"} it:
          </p>
          <ul className="mt-1 border-t border-line">
            {users.map((u) => (
              <li
                key={u.slug}
                className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-baseline gap-x-3 border-b border-line py-1.5"
              >
                <span className="mono text-faint">{pad2(u.n)}</span>
                <Link
                  href={`/lab/${u.slug}`}
                  className="inline-flex min-h-11 items-center underline decoration-line-strong underline-offset-[0.2em] fine:hover:decoration-accent"
                >
                  {u.title}
                </Link>
                <span className="text-faint figures">{u.year}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-soft">
            Each mounting the register names is a dark line on the band,
            lettered as Fraunhofer lettered the sun&rsquo;s, and as dark as the
            number of instruments mounted with it.
          </p>
        </figcaption>
      </div>
    </figure>
  );
}
