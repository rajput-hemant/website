"use client";

import * as React from "react";
import { CarriedNote } from "@/flavors/almanac/components/almanac/carried-note";
import { RingRange } from "@/flavors/almanac/components/almanac/ring-range";
import { capital, spell } from "@/flavors/almanac/lib/almanac";
import {
  carriedDate,
  carryDate,
  nearestIndex,
} from "@/flavors/almanac/lib/almanac-date";
import {
  kindVerb,
  LIMB_HALF,
  limbAngle,
  nearestSight,
  reading,
  readingText,
  yearMarks,
  type Sight,
  type SightKind,
} from "@/flavors/almanac/lib/sextant";
import { cn } from "@/flavors/almanac/lib/utils";

// The drawing: the index arm turns about the apex; the limb is the arc.
// The view is cut to the instrument and its figures.
const VX = 116;
const W = 408;
const PX = 320;
const PY = 34;
const R = 318;
const H = PY + R + 52;
/** A press must travel this far (CSS px) before it is a drag: mouse, finger. */
const SLOP_MOUSE = 4;
const SLOP_TOUCH = 10;
const f = (n: number) => n.toFixed(1);
const RAD = Math.PI / 180;
const on = (deg: number, r: number) => ({
  x: PX + Math.sin(deg * RAD) * r,
  y: PY + Math.cos(deg * RAD) * r,
});
/** The limb's band between two radii, as a closed path. */
const ring = (r0: number, r1: number) => {
  const a = on(-LIMB_HALF, r1);
  const b = on(LIMB_HALF, r1);
  const c = on(LIMB_HALF, r0);
  const d = on(-LIMB_HALF, r0);
  return `M${f(a.x)} ${f(a.y)}A${r1} ${r1} 0 0 0 ${f(b.x)} ${f(b.y)}L${f(c.x)} ${f(c.y)}A${r0} ${r0} 0 0 1 ${f(d.x)} ${f(d.y)}Z`;
};

/** A sight's mark on the limb, by what it records. */
function Mark({ kind, x, y }: { kind: SightKind; x: number; y: number }) {
  if (kind === "school")
    return (
      <rect
        x={f(x - 5)}
        y={f(y - 5)}
        width={10}
        height={10}
        className="sx-sight"
      />
    );
  if (kind === "work")
    return (
      <path
        className="sx-sight"
        d={`M${f(x)} ${f(y - 7.5)}L${f(x + 2.2)} ${f(y - 2.2)}L${f(x + 7.5)} ${f(y)}L${f(x + 2.2)} ${f(y + 2.2)}L${f(x)} ${f(y + 7.5)}L${f(x - 2.2)} ${f(y + 2.2)}L${f(x - 7.5)} ${f(y)}L${f(x - 2.2)} ${f(y - 2.2)}Z`}
      />
    );
  return <circle className="sx-sight" cx={f(x)} cy={f(y)} r={5} />;
}

/**
 * The abstract's sextant: every dated line of the resume a sight on the
 * limb, the first year at the left and today at the right. Swing the
 * index arm (drag across the frame, click or tap near a sight, or use the
 * range: arrows, Home and End) and the vernier reads the arc while the
 * readout names the sight: the role taken up, the schooling completed,
 * the work made. The arm turns by a CSS ease between sights, so nothing
 * runs at rest; with motion off it steps. A vertical swipe scrolls
 * (`touch-action: pan-y`), the release is heard on the window, a buttonless
 * move ends a lost press, a touch drag swallows no click and the frame
 * takes no selection. On screen only: the sheet prints on its own.
 */
export function Sextant({
  sights,
  span,
  className,
}: {
  sights: readonly Sight[];
  span: { from: number; to: number };
  className?: string;
}) {
  const last = sights.length - 1;
  // It opens on the almanac's date when another instrument set one.
  const [carried] = React.useState(() => carriedDate("sextant"));
  const [moved, setMoved] = React.useState(false);
  const [at, setSight] = React.useState(() => {
    const i = carried
      ? nearestIndex(
          sights.map((s) => s.when),
          carried.year
        )
      : -1;
    return i >= 0 ? i : Math.max(0, last);
  });
  const setAt = React.useCallback(
    (i: number) => {
      setSight(i);
      setMoved(true);
      const s = sights[i];
      if (s) carryDate(s.when, "sextant", s.date);
    },
    [sights]
  );
  const surfaceRef = React.useRef<HTMLDivElement>(null);
  const svgRef = React.useRef<SVGSVGElement>(null);

  React.useEffect(() => {
    const surface = surfaceRef.current;
    const svg = svgRef.current;
    if (!surface || !svg || sights.length === 0) return;
    let pointer = -1;
    let touch = false;
    let x0 = 0;
    let y0 = 0;
    let dragging = false;
    const place = (clientX: number, clientY: number) => {
      const r = svg.getBoundingClientRect();
      const k = W / Math.max(1, r.width);
      const dx = VX + (clientX - r.left) * k - PX;
      const dy = Math.max(1, (clientY - r.top) * k - PY);
      const i = nearestSight(sights, span, Math.atan2(dx, dy) / RAD);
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
      place(e.clientX, e.clientY);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      // A press let go where it began sights the mark nearest it.
      if (!dragging) place(e.clientX, e.clientY);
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
  }, [sights, span, setAt]);

  const sight = sights[at];
  if (!sight) return null;
  const angle = limbAngle(sight.when, span);
  const years = yearMarks(span);
  const left = on(-LIMB_HALF, R + 8);
  const right = on(LIMB_HALF, R + 8);
  const kinds = new Set(sights.map((s) => s.kind));

  return (
    <figure
      className={cn("sextant grid gap-x-12 gap-y-5", className)}
      aria-labelledby="sextant-caption"
    >
      <div className="min-w-0">
        <div
          ref={surfaceRef}
          className="sx-surface cursor-ew-resize"
          data-sextant-surface=""
          aria-hidden
        >
          <svg
            ref={svgRef}
            viewBox={`${VX} 0 ${W} ${H}`}
            focusable="false"
            className="mx-auto block h-auto w-full max-w-[34rem]"
          >
            {/* The frame: two radii and a bar, lightened by three holes. */}
            <path
              className="sx-frame"
              d={`M${PX - 12} ${PY}L${f(left.x)} ${f(left.y)}A${R + 8} ${R + 8} 0 0 0 ${f(right.x)} ${f(right.y)}L${PX + 12} ${PY}Z`}
            />
            {[
              { x: PX - 62, y: PY + 206, r: 26 },
              { x: PX + 62, y: PY + 206, r: 26 },
            ].map((h) => (
              <circle
                key={`${h.x}`}
                className="sx-hole"
                cx={h.x}
                cy={h.y}
                r={h.r}
              />
            ))}
            <path className="sx-limb" d={ring(R - 26, R + 4)} />
            {/* The limb's divisions: a year apiece, figured every other. */}
            {years.map((y) => {
              const a = limbAngle(y, span);
              const p = on(a, R - 26);
              const q = on(a, R - 10);
              const t = on(a, R + 26);
              const figured =
                y === years[0] ||
                y === years.at(-1) ||
                (y - (years[0] ?? 0)) % 2 === 0;
              return (
                <g key={y}>
                  <line
                    className="sx-tick"
                    x1={f(p.x)}
                    y1={f(p.y)}
                    x2={f(q.x)}
                    y2={f(q.y)}
                  />
                  {figured ? (
                    <text
                      className="sx-year"
                      x={f(t.x)}
                      y={f(t.y)}
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      {y}
                    </text>
                  ) : null}
                </g>
              );
            })}
            {sights.map((s, i) => {
              const p = on(limbAngle(s.when, span), R - 4);
              return (
                <g
                  key={s.id}
                  className="sx-mark"
                  data-on={i === at ? "" : undefined}
                >
                  <Mark kind={s.kind} x={p.x} y={p.y} />
                </g>
              );
            })}
            {/* The telescope across the frame, sighting the horizon glass. */}
            <path
              className="sx-scope"
              d={`M${PX - 66} ${PY + 126}h112v16h-112z M${PX + 46} ${PY + 122}h14v24h-14z`}
            />
            <rect
              className="sx-glass"
              x={PX - 84}
              y={PY + 114}
              width={12}
              height={40}
            />
            {/* The index arm, its mirror and the vernier at the limb. */}
            <g
              className="sx-arm"
              style={{
                transform: `rotate(${f(-angle)}deg)`,
                transformOrigin: `${PX}px ${PY}px`,
              }}
            >
              <path
                className="sx-bar"
                d={`M${PX - 6} ${PY}L${PX - 3.5} ${PY + R + 14}h7L${PX + 6} ${PY}Z`}
              />
              <rect
                className="sx-vernier"
                x={PX - 16}
                y={PY + R - 30}
                width={32}
                height={30}
              />
              <line
                className="sx-index"
                x1={PX}
                y1={PY + R - 30}
                x2={PX}
                y2={PY + R + 6}
              />
              <rect
                className="sx-mirror"
                x={PX - 14}
                y={PY - 4}
                width={28}
                height={10}
              />
            </g>
            <circle className="sx-pivot" cx={PX} cy={PY} r={6} />
          </svg>
        </div>
        <label className="mt-2 grid gap-1" data-print="hide">
          <span className="flex items-baseline justify-between gap-4">
            <span className="caps">Swing the arm to a sight</span>
            <span className="mono text-faint" aria-hidden>
              {readingText(reading(angle))}
            </span>
          </span>
          <RingRange
            min={0}
            max={Math.max(0, last)}
            step={1}
            value={at}
            onChange={(e) => setAt(Number(e.currentTarget.value))}
            onValue={setAt}
            aria-valuetext={`${sight.date}, ${kindVerb[sight.kind].toLowerCase()} ${sight.title}`}
            className="w-full"
            disabled={last < 1}
          />
        </label>
        <CarriedNote
          date={moved ? null : carried}
          shown={sight.date}
          className="mt-1"
        />
      </div>
      <figcaption id="sextant-caption" className="min-w-0">
        <p className="caps">
          The sights of the abstract{" "}
          <span className="text-faint">
            · {at + 1} of {sights.length}
          </span>
        </p>
        <div aria-live="polite" className="mt-2 border-y border-ink py-3">
          <p className="mono text-faint">
            {sight.date} <span aria-hidden>·</span> {kindVerb[sight.kind]}
          </p>
          <p className="mt-1 text-h3 leading-snug">{sight.title}</p>
          <p className="mt-1 text-soft">{sight.detail}</p>
        </div>
        <p className="mt-3 text-sm text-soft">
          {capital(spell(sights.length))} dated lines of the sheet, each taken
          as a sight on the limb from {Math.floor(span.from)} to today: a role
          the month it began, schooling the year it was completed, work the year
          it was made.
        </p>
        <ul className="sx-legend mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-soft">
          {(["role", "school", "work"] satisfies SightKind[])
            .filter((k) => kinds.has(k))
            .map((k) => (
              <li key={k} className="inline-flex items-center gap-2">
                <svg
                  viewBox="-9 -9 18 18"
                  aria-hidden
                  focusable="false"
                  className="size-3.5"
                >
                  <Mark kind={k} x={0} y={0} />
                </svg>
                {k === "role" ? "Role" : k === "school" ? "Schooling" : "Work"}
              </li>
            ))}
        </ul>
      </figcaption>
    </figure>
  );
}
