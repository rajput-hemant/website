"use client";

import * as React from "react";
import Link from "next/link";
import { CarriedNote } from "@/flavors/almanac/components/almanac/carried-note";
import { RingRange } from "@/flavors/almanac/components/almanac/ring-range";
import { capital } from "@/flavors/almanac/lib/almanac";
import {
  carriedDate,
  carryDate,
  instantOf,
  yearOf,
  type AlmanacDate,
} from "@/flavors/almanac/lib/almanac-date";
import {
  illumination,
  moonPath,
  moonPhase,
  phaseName,
  SYNODIC,
} from "@/flavors/almanac/lib/moon";
import {
  dialRange,
  discTurn,
  lettersOn,
  moonAge,
  nightDate,
  nightLabel,
  nightOf,
  principalPhases,
  relativeNight,
  shortNight,
  stepPhase,
  type DialLetter,
} from "@/flavors/almanac/lib/moon-dial";
import { cn } from "@/flavors/almanac/lib/utils";

// The dial's drawing: the disc turns about the middle of the window's sill.
const CX = 200;
const CY = 196;
const R_WINDOW = 150;
const R_ORBIT = 100;
const R_MOON = 34;
const R_HUMP = 41;
const VIEW_W = 400;
const f = (n: number) => n.toFixed(1);

/** A fixed scatter of stars painted on the disc (ornament, not a chart). */
const STARS = (() => {
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: 46 }, () => {
    const a = rand() * Math.PI * 2;
    const r = 52 + rand() * 84;
    return {
      x: CX + Math.cos(a) * r,
      y: CY + Math.sin(a) * r,
      s: 0.7 + rand() * 1.3,
    };
  });
})();

/** Nothing to listen to: the night is read once the page is in the browser. */
const subscribe = () => () => {};
const readNight = () => nightOf(Date.now());

/** The disc turns half a turn per lunation: degrees per night. */
const DEG_PER_NIGHT = 180 / SYNODIC;
/** A press must travel this far (CSS px) before it turns: mouse, finger. */
const SLOP_MOUSE = 4;
const SLOP_TOUCH = 10;

/**
 * Turning the disc by its rim: a press anywhere on the window and a move
 * round the disc's pivot (the middle of the sill) turns it with the
 * pointer, clockwise to later nights. `onTurn` gets the night the press
 * began on and the degrees turned since. The release is heard on the
 * window, a move with no button held ends a lost press, a finger moving
 * mostly up or down is left to the page (`touch-action: pan-y`), a mouse
 * press selects nothing and native drags are cancelled.
 */
function useRimTurn(
  night: number,
  onTurn: (start: number, turned: number) => void
) {
  const [dragging, setDragging] = React.useState(false);
  const [el, surfaceRef] = React.useState<HTMLDivElement | null>(null);
  const read = React.useEffectEvent(() => night);
  const turn = React.useEffectEvent(onTurn);

  React.useEffect(() => {
    if (!el) return;
    const surface: HTMLDivElement = el;
    const root = document.documentElement;
    let pointer = -1;
    let touch = false;
    let active = false;
    let x0 = 0;
    let y0 = 0;
    let cx = 0;
    let cy = 0;
    let last = 0;
    let turned = 0;
    let start = 0;
    let select = "";
    const bearing = (x: number, y: number) =>
      (Math.atan2(x - cx, cy - y) * 180) / Math.PI;
    const stop = () => {
      if (pointer === -1) return;
      pointer = -1;
      if (active) setDragging(false);
      active = false;
      root.style.userSelect = select;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    function move(e: PointerEvent) {
      if (e.pointerId !== pointer) return;
      // No button down: the release was lost (off the page).
      if (e.buttons === 0) {
        stop();
        return;
      }
      if (!active) {
        const dx = e.clientX - x0;
        const dy = e.clientY - y0;
        if (Math.hypot(dx, dy) < (touch ? SLOP_TOUCH : SLOP_MOUSE)) return;
        // A finger moving up or down is the page's scroll.
        if (touch && Math.abs(dy) > Math.abs(dx)) {
          stop();
          return;
        }
        active = true;
        setDragging(true);
      }
      const b = bearing(e.clientX, e.clientY);
      let d = b - last;
      if (d > 180) d -= 360;
      else if (d < -180) d += 360;
      turned += d;
      last = b;
      turn(start, turned);
    }
    function up(e: PointerEvent) {
      if (e.pointerId === pointer) stop();
    }
    const down = (e: PointerEvent) => {
      if (pointer !== -1 || e.button !== 0) return;
      pointer = e.pointerId;
      touch = e.pointerType === "touch";
      if (!touch) e.preventDefault();
      const svg = surface.querySelector("svg");
      const r = (svg ?? surface).getBoundingClientRect();
      // The pivot, in the drawing's units scaled to the screen.
      const k = r.width / VIEW_W;
      cx = r.left + CX * k;
      cy = r.top + CY * k;
      x0 = e.clientX;
      y0 = e.clientY;
      last = bearing(x0, y0);
      turned = 0;
      start = read();
      active = false;
      select = root.style.userSelect;
      root.style.userSelect = "none";
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    };
    const noDrag = (e: Event) => e.preventDefault();
    surface.addEventListener("pointerdown", down);
    surface.addEventListener("dragstart", noDrag);
    return () => {
      stop();
      surface.removeEventListener("pointerdown", down);
      surface.removeEventListener("dragstart", noDrag);
    };
  }, [el]);

  return { surfaceRef, dragging };
}

/**
 * The moon of a date carried from another instrument that lies past the
 * dial's reach: read beside the dial, as a second and fainter reading.
 */
function FarMoon({ date, night }: { date: AlmanacDate; night: number }) {
  const phase = moonPhase(nightDate(night));
  return (
    <p
      data-carried=""
      data-print="hide"
      className="italic-serif text-[1rem] text-faint"
    >
      For {date.label}, the date set on the {date.from}: on {nightLabel(night)}{" "}
      the moon was {phaseName(phase).toLowerCase()},{" "}
      {Math.round(illumination(phase) * 100)}% lit. The dial turns only through
      the nights near tonight.
    </p>
  );
}

/** A tick or numeral's angle on the disc for a moon age, degrees. */
const ageAngle = (age: number) => 90 - (age / SYNODIC) * 180;

/**
 * The moon dial of the correspondence desk, as a longcase clock carries
 * it: take the window by its rim and turn it round the pivot, or use the
 * range, and the painted disc turns
 * night by night, the moon rising from behind one hemisphere and setting
 * behind the other, its face lit as it was that night. The index reads the
 * moon's age; the readout names the night, the phase and any letter the
 * register received then. It opens on tonight. Nothing moves unless the
 * reader moves it.
 */
export function MoonDial({
  tonight: built,
  letters,
  className,
}: {
  /**
   * The night (a UTC day number) the page was rendered on. The page is
   * static, so this is only the first paint's "tonight": the browser's own
   * night takes over once it has hydrated.
   */
  tonight: number;
  letters: readonly DialLetter[];
  className?: string;
}) {
  const tonight = React.useSyncExternalStore(subscribe, readNight, () => built);
  const range = dialRange(letters, tonight);
  // It opens on the almanac's date when another instrument set one within
  // the dial's reach; otherwise it follows tonight, and reads that night's
  // moon beside it (`far`), which the dial cannot turn to.
  const [{ carried, far }] = React.useState(() => {
    const date = carriedDate("moon dial");
    if (!date) return { carried: null, far: null };
    const n = nightOf(instantOf(date.year));
    const reach = dialRange(letters, nightOf(Date.now()));
    return n >= reach.min && n <= reach.max
      ? { carried: { date, night: n }, far: null }
      : { carried: null, far: { date, night: n } };
  });
  const [moved, setMoved] = React.useState(false);
  // Null until the reader turns the dial (or a carried date), so it follows tonight.
  const [turned, setTurned] = React.useState<number | null>(
    () => carried?.night ?? null
  );
  const setNight = (n: number | null) => {
    setTurned(n);
    setMoved(true);
    const at = n ?? tonight;
    carryDate(yearOf(nightDate(at).getTime()), "moon dial", nightLabel(at));
  };
  const night = turned ?? tonight;
  const rootRef = React.useRef<HTMLDivElement>(null);
  const clamp = (n: number) => Math.max(range.min, Math.min(range.max, n));
  const setValue = (n: number) => setNight(clamp(Math.round(n)));
  const { surfaceRef, dragging } = useRimTurn(night, (start, turned) =>
    setValue(start + turned / DEG_PER_NIGHT)
  );
  const clip = `md-window-${React.useId().replace(/[^a-zA-Z0-9-]/g, "")}`;
  const turn = discTurn(night, built);
  const phase = moonPhase(nightDate(night));
  const age = moonAge(night);
  const lit = Math.round(illumination(phase) * 100);
  const name = phaseName(phase);
  const when = relativeNight(night, tonight);
  const received = lettersOn(letters, night);
  const phases = principalPhases(night);
  const face = moonPath(phase, R_MOON);
  const reading = `${nightLabel(night)}, ${when}: ${name.toLowerCase()}, ${lit}% lit, ${Math.round(age)} days old`;

  const moon = (local: number) => (
    <g
      transform={`translate(${f(CX + Math.sin((local * Math.PI) / 180) * R_ORBIT)} ${f(
        CY - Math.cos((local * Math.PI) / 180) * R_ORBIT
      )})`}
    >
      {/* Counter-turned with the disc, so the face stays upright. */}
      <g className="md-face" style={{ transform: `rotate(${f(-turn)}deg)` }}>
        <g transform={`translate(${-R_MOON} ${-R_MOON})`}>
          <circle className="md-moon-dark" cx={R_MOON} cy={R_MOON} r={R_MOON} />
          {face ? <path className="md-moon-lit" d={face} /> : null}
          <circle className="md-moon-rim" cx={R_MOON} cy={R_MOON} r={R_MOON} />
        </g>
      </g>
    </g>
  );

  const hump = (side: -1 | 1) => {
    const x = CX + side * R_ORBIT;
    return (
      <g className="md-hump">
        <path
          d={`M${x - R_HUMP} ${CY}A${R_HUMP} ${R_HUMP} 0 0 1 ${x + R_HUMP} ${CY}Z`}
        />
        {/* A hemisphere's graticule: two meridians and a parallel. */}
        <path
          className="md-graticule"
          d={`M${x} ${CY - R_HUMP}V${CY}M${x - R_HUMP * 0.92} ${CY - R_HUMP * 0.4}H${x + R_HUMP * 0.92}M${x - R_HUMP * 0.5} ${CY}A${R_HUMP * 0.5} ${R_HUMP} 0 0 1 ${x + R_HUMP * 0.5} ${CY}`}
        />
      </g>
    );
  };

  return (
    <div
      ref={rootRef}
      className={cn(
        "grid gap-x-8 gap-y-3 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:items-start",
        className
      )}
    >
      <div className="grid min-w-0 gap-3">
        <div
          ref={surfaceRef}
          aria-hidden
          data-dragging={dragging ? "" : undefined}
          className="md-surface cursor-grab touch-pan-y select-none data-dragging:cursor-grabbing"
        >
          <svg
            viewBox="0 0 400 236"
            focusable="false"
            className="moon-dial block h-auto w-full"
          >
            <defs>
              <clipPath id={clip}>
                <path
                  d={`M${CX - R_WINDOW} ${CY}A${R_WINDOW} ${R_WINDOW} 0 0 1 ${CX + R_WINDOW} ${CY}Z`}
                />
              </clipPath>
            </defs>
            <path className="md-spandrel" d={`M24 ${CY}V30H376V${CY}Z`} />
            <g clipPath={`url(#${clip})`}>
              <g
                className="md-disc"
                style={{
                  transform: `rotate(${f(turn)}deg)`,
                  transformOrigin: `${CX}px ${CY}px`,
                }}
              >
                <circle className="md-sky" cx={CX} cy={CY} r={R_WINDOW} />
                {STARS.map((s, i) => (
                  <circle
                    key={i}
                    className="md-star"
                    cx={f(s.x)}
                    cy={f(s.y)}
                    r={f(s.s)}
                  />
                ))}
                {[0, 180].map((half) =>
                  Array.from({ length: 30 }, (_, d) => {
                    const a = ((ageAngle(d) + half) * Math.PI) / 180;
                    const long = d % 5 === 0;
                    return (
                      <line
                        key={`${half}-${d}`}
                        className="md-tick"
                        x1={f(CX + Math.sin(a) * 148)}
                        y1={f(CY - Math.cos(a) * 148)}
                        x2={f(CX + Math.sin(a) * (long ? 138 : 143))}
                        y2={f(CY - Math.cos(a) * (long ? 138 : 143))}
                      />
                    );
                  })
                )}
                {[0, 180].map((half) =>
                  [5, 10, 15, 20, 25, 29.5].map((d) => (
                    <text
                      key={`${half}-${d}`}
                      className="md-numeral"
                      x={CX}
                      y={CY - 126}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${f(ageAngle(d) + half)} ${CX} ${CY})`}
                    >
                      {d === 29.5 ? "29\u00bd" : d}
                    </text>
                  ))
                )}
                {moon(0)}
                {moon(180)}
              </g>
            </g>
            {hump(-1)}
            {hump(1)}
            <path
              className="md-arch"
              d={`M${CX - R_WINDOW} ${CY}A${R_WINDOW} ${R_WINDOW} 0 0 1 ${CX + R_WINDOW} ${CY}`}
            />
            <path
              className="md-arch-outer"
              d={`M${CX - 158} ${CY}A158 158 0 0 1 ${CX + 158} ${CY}`}
            />
            <path
              className="md-index"
              d={`M${CX - 6} 34L${CX + 6} 34L${CX} 46Z`}
            />
            <rect className="md-sill" x={24} y={CY} width={352} height={36} />
            <text
              className="md-age"
              x={CX}
              y={CY + 19}
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {`Age ${Math.round(age)} d \u00b7 ${lit}% lit`}
            </text>
          </svg>
        </div>
        <label className="grid gap-1" data-print="hide">
          <span className="flex items-baseline justify-between gap-4">
            <span className="caps">Turn the dial a night at a time</span>
            <span className="mono text-faint" aria-hidden>
              {shortNight(night)}
            </span>
          </span>
          <RingRange
            min={range.min}
            max={range.max}
            step={1}
            value={night}
            onChange={(event) => setValue(Number(event.currentTarget.value))}
            onValue={setValue}
            onKeyDown={(event) => {
              // A page key steps to the next principal phase, as almanacs list them.
              const dir =
                event.key === "PageUp" ? 1 : event.key === "PageDown" ? -1 : 0;
              if (!dir) return;
              event.preventDefault();
              const next = stepPhase(night, dir === 1 ? 1 : -1).night;
              setNight(Math.max(range.min, Math.min(range.max, next)));
            }}
            aria-valuetext={reading}
            className="w-full"
          />
        </label>
        <CarriedNote
          date={moved ? null : (carried?.date ?? null)}
          shown={nightLabel(night)}
        />
        {far && !moved ? <FarMoon date={far.date} night={far.night} /> : null}
      </div>
      <div className="grid min-w-0 content-start gap-3">
        {/* Two lines kept, so a long reading moves nothing under it. */}
        <p className="min-h-[2lh] text-lead leading-snug" aria-live="polite">
          <span className="italic-serif text-accent">{name}</span>
          <span className="text-soft">
            {" "}
            · {nightLabel(night)}, {when}
          </span>
        </p>
        <div className="flex flex-wrap gap-1" data-print="hide">
          {phases.map((p) => {
            const inRange = p.night >= range.min && p.night <= range.max;
            return (
              <button
                key={p.name}
                type="button"
                disabled={!inRange}
                aria-pressed={p.night === night}
                onClick={() => setNight(p.night)}
                className="flex min-h-11 items-center gap-2 border border-line-strong px-3 text-[1rem] text-soft transition-colors duration-(--duration-ui) disabled:opacity-50 aria-pressed:border-ink aria-pressed:text-ink fine:hover:text-ink"
              >
                {p.name}
                <span className="mono text-faint">{shortNight(p.night)}</span>
              </button>
            );
          })}
          {/* Always in place, so the row never re-wraps under the pointer. */}
          <button
            type="button"
            disabled={night === tonight}
            onClick={() => {
              // The button leaves once it is tonight again: hand focus to
              // the range first, or it falls to the page.
              rootRef.current
                ?.querySelector<HTMLInputElement>('input[type="range"]')
                ?.focus({ preventScroll: true });
              setNight(null);
            }}
            className="flex min-h-11 items-center px-3 italic-serif text-ink underline decoration-accent underline-offset-[0.2em] disabled:invisible"
          >
            Back to tonight
          </button>
        </div>
        <p className="border-t border-line pt-2 text-soft">
          {received.length > 0 ? (
            <>
              {capital(when)} the register received{" "}
              {received.map((l, i) => (
                <React.Fragment key={l.slug}>
                  {i > 0 ? ", " : null}
                  <Link
                    href={`/ask/${l.slug}`}
                    className="text-ink underline decoration-accent underline-offset-[0.2em]"
                  >
                    {l.label}
                  </Link>
                </React.Fragment>
              ))}
              .
            </>
          ) : letters.length === 0 ? (
            "The register is empty; a letter sent tonight is entered under this moon."
          ) : (
            `No letter was received ${when === "tonight" ? "tonight" : "that night"}.`
          )}
        </p>
      </div>
    </div>
  );
}
