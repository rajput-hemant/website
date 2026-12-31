"use client";

import * as React from "react";
import { RingRange } from "@/flavors/almanac/components/almanac/ring-range";
import {
  frontPlanet,
  frontRuns,
  orrery,
  ORRERY_R,
  orreryFrame,
  orreryView,
  planetAngle,
  stepCase,
  stepRuns,
  TILT,
  TILT_RANGE,
  type OrreryGroup,
} from "@/flavors/almanac/lib/orrery";
import {
  placeLabels,
  type LabelPlace,
  type LabelSide,
} from "@/flavors/almanac/lib/orrery-labels";
import { cn } from "@/flavors/almanac/lib/utils";

const TURNS = 4;
const f = (n: number) => n.toFixed(1);
/** A drag's reach: pixels across for a whole turn, degrees of tilt per pixel up. */
const PX_PER_TURN = 520;
const TILT_PER_PX = 0.22;
const SLOP_MOUSE = 4;
const SLOP_TOUCH = 10;
const RAD = Math.PI / 180;
/** The names' size in drawing units (styles.css `.orrery-name`), larger on a phone. */
const NAME_SIZE = 22;
const NAME_SIZE_NARROW = 34;

/**
 * Handling the orrery like a model on the desk: a drag across turns it,
 * a mouse or pen drag up or down tilts its plane toward or away from the
 * reader. A finger only turns, so an upright swipe stays the page's scroll
 * (`touch-action: pan-y`; the tilt has its own range). `onDrag` gets the
 * pixels moved since the press. The release is heard on the window, a
 * move with no button held ends a lost press, native drags are cancelled,
 * a mouse press selects nothing, and only the click that ends a mouse or
 * pen drag is swallowed (so a planet still answers a plain click).
 */
function useOrbitDrag(
  onStart: () => void,
  onDrag: (dx: number, dy: number) => void
) {
  const [dragging, setDragging] = React.useState(false);
  const [el, surfaceRef] = React.useState<HTMLDivElement | null>(null);
  const start = React.useEffectEvent(onStart);
  const drag = React.useEffectEvent(onDrag);

  React.useEffect(() => {
    if (!el) return;
    const surface: HTMLDivElement = el;
    const root = document.documentElement;
    let pointer = -1;
    let touch = false;
    let active = false;
    let x0 = 0;
    let y0 = 0;
    let swallow = false;
    let select = "";
    const stop = (released: boolean) => {
      if (pointer === -1) return;
      pointer = -1;
      if (active) {
        swallow = released && !touch;
        setDragging(false);
      }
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
        stop(false);
        return;
      }
      const dx = e.clientX - x0;
      const dy = e.clientY - y0;
      if (!active) {
        if (Math.hypot(dx, dy) < (touch ? SLOP_TOUCH : SLOP_MOUSE)) return;
        // A finger moving up or down is the page's scroll.
        if (touch && Math.abs(dy) > Math.abs(dx)) {
          stop(false);
          return;
        }
        active = true;
        setDragging(true);
        start();
      }
      drag(dx, touch ? 0 : dy);
    }
    function up(e: PointerEvent) {
      if (e.pointerId === pointer) stop(e.type === "pointerup");
    }
    const down = (e: PointerEvent) => {
      if (pointer === -1) swallow = false;
      if (pointer !== -1 || e.button !== 0) return;
      pointer = e.pointerId;
      touch = e.pointerType === "touch";
      if (!touch) e.preventDefault();
      x0 = e.clientX;
      y0 = e.clientY;
      active = false;
      select = root.style.userSelect;
      root.style.userSelect = "none";
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    };
    const click = (e: MouseEvent) => {
      if (!swallow) return;
      swallow = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const noDrag = (e: Event) => e.preventDefault();
    surface.addEventListener("pointerdown", down);
    surface.addEventListener("click", click, true);
    surface.addEventListener("dragstart", noDrag);
    return () => {
      stop(false);
      surface.removeEventListener("pointerdown", down);
      surface.removeEventListener("click", click, true);
      surface.removeEventListener("dragstart", noDrag);
    };
  }, [el]);

  return { surfaceRef, dragging };
}

/** Each name's side, by planet. */
const sidesOf = (places: ReadonlyMap<number, LabelPlace>) =>
  new Map([...places].map(([index, place]) => [index, place.side]));

/** The sides as one string, to tell a change of layout from none. */
const sideKey = (places: ReadonlyMap<number, LabelPlace | LabelSide>) =>
  [...places]
    .map(([index, v]) => `${index}:${typeof v === "string" ? v : v.side}`)
    .join(",");

/** A case of instruments, read: its name, its count of moons and each one. */
function CaseLine({
  group,
}: {
  group: { title: string; items: readonly string[] };
}) {
  return (
    <>
      <span className="italic-serif text-accent">{group.title}</span>
      <span className="text-faint">
        {" "}
        · {group.items.length} {group.items.length === 1 ? "moon" : "moons"}
        :{" "}
      </span>
      {group.items.join(", ")}
    </>
  );
}

/**
 * A small orrery of the observer's instruments: a planet per case (skill
 * group), a moon per instrument, drawn in perspective, so the near side of
 * each orbit swells and the far side recedes behind the sun. Turn it by
 * dragging across (or the range), tilt its plane by dragging up or down
 * (or its own range), and the case it brings round to the front is read
 * out; or pick any case with the radios (or by clicking its planet). Each
 * planet is lit from the sun. Nothing moves unless the reader moves it.
 */
export function Orrery({
  groups,
  className,
}: {
  groups: readonly OrreryGroup[];
  className?: string;
}) {
  const planets = React.useMemo(() => orrery(groups), [groups]);
  const runs = React.useMemo(
    () => stepRuns(frontRuns(planets, TURNS)),
    [planets]
  );
  const [t, setT] = React.useState(0);
  const [tilt, setTilt] = React.useState(TILT);
  const [chosen, setChosen] = React.useState(() => frontPlanet(planets, 0));
  // Each name's side at the last drawing, at either size (see `layout`).
  const [sides, setSides] = React.useState<{
    desk: ReadonlyMap<number, LabelSide>;
    phone: ReadonlyMap<number, LabelSide>;
  }>(() => ({ desk: new Map(), phone: new Map() }));
  // Turning reads the case it brings to the front; the radios still pick any.
  const turn = (next: number) => {
    const v = Math.round(Math.min(TURNS, Math.max(0, next)) * 100) / 100;
    setT(v);
    const front = frontPlanet(planets, v);
    if (front !== -1) setChosen(front);
  };
  const tiltTo = (next: number) =>
    setTilt(
      Math.round(Math.min(TILT_RANGE.max, Math.max(TILT_RANGE.min, next)))
    );
  const from = React.useRef({ t: 0, tilt: TILT });
  const { surfaceRef, dragging } = useOrbitDrag(
    () => {
      from.current = { t, tilt };
    },
    (dx, dy) => {
      turn(from.current.t + dx / PX_PER_TURN);
      if (dy) tiltTo(from.current.tilt + dy * TILT_PER_PX);
    }
  );
  const id = React.useId();
  // The frame is the outermost orbit's at the default tilt, so no tilt
  // changes the drawing's height (a steep one is fitted into it).
  const outer = planets.reduce((m, p) => Math.max(m, p.radius), 1);
  const view = orreryView(tilt, outer);
  const frame = orreryFrame(outer);
  const placed = planets
    .map((p) => ({ p, at: view.at(planetAngle(p, t), p.radius) }))
    .sort((a, b) => a.at.depth - b.at.depth);
  const far = placed.filter((x) => x.at.depth < 0);
  const near = placed.filter((x) => x.at.depth >= 0);
  const current = groups[chosen];
  const top = -Math.round(frame.up + 46);
  const bottom = Math.round(frame.down + 66);
  const tiltSin = Math.sin(view.tilt * RAD);
  const sun = 30 * view.fit;
  // Each name takes the first clear place round its planet
  // (lib/orrery-labels.ts), at the desk's size and at the phone's: both are
  // drawn and CSS shows the one for the screen (styles.css
  // `.orrery-name-phone`), so the server's picture is already the phone's.
  // A name keeps its last side while it is still clear.
  const bodies = placed.map(({ p, at }) => ({
    index: p.index,
    x: at.x,
    y: at.y,
    reach: p.moons > 0 ? (p.size + 12 + 3.4) * at.k : p.size * at.k,
    title: p.title,
    depth: at.depth,
  }));
  const bounds = {
    x: -ORRERY_R - 20,
    y: top,
    w: ORRERY_R * 2 + 40,
    h: bottom - top,
  };
  const layout = (size: number, previous: ReadonlyMap<number, LabelSide>) =>
    new Map(
      placeLabels(bodies, {
        size,
        sun: sun * 1.27,
        bounds,
        chosen,
        previous,
      }).map((place) => [place.index, place])
    );
  const desk = layout(NAME_SIZE, sides.desk);
  const phone = layout(NAME_SIZE_NARROW, sides.phone);
  const deskSides = sideKey(desk);
  const phoneSides = sideKey(phone);
  // Remembered for the next drawing during this render, as React allows
  // for state taken from the last render; it settles in one more pass,
  // since a kept side is still clear when nothing else has moved.
  if (sideKey(sides.desk) !== deskSides || sideKey(sides.phone) !== phoneSides)
    setSides({ desk: sidesOf(desk), phone: sidesOf(phone) });

  const planet = ({ p, at }: (typeof placed)[number]) => {
    const r = p.size * at.k;
    const on = p.index === chosen;
    const names: [LabelPlace | undefined, string][] = [
      [desk.get(p.index), "orrery-name-desk"],
      [phone.get(p.index), "orrery-name-phone"],
    ];
    // The lit side faces the sun: the gradient's bright focus leans toward it.
    const d = Math.hypot(at.x, at.y) || 1;
    const lx = 0.5 - (at.x / d) * 0.32;
    const ly = 0.5 - (at.y / d) * 0.32;
    const shade = `${id}-lit-${p.index}`.replace(/[^a-zA-Z0-9-]/g, "");
    return (
      <g
        key={p.id}
        className="orrery-planet"
        data-on={on ? "" : undefined}
        data-far={at.depth < 0 ? "" : undefined}
        onClick={() => setChosen(p.index)}
      >
        <defs>
          <radialGradient
            id={shade}
            fx={f(lx * 100) + "%"}
            fy={f(ly * 100) + "%"}
            r="75%"
          >
            <stop offset="0" className="orrery-lit" />
            <stop offset="0.55" className="orrery-mid" />
            <stop offset="1" className="orrery-dark" />
          </radialGradient>
        </defs>
        {Array.from({ length: p.moons }, (_, m) => {
          const a = (m / p.moons) * Math.PI * 2 + t * 2;
          const mr = (p.size + 12) * at.k;
          return (
            <circle
              key={m}
              className="orrery-moon"
              cx={f(at.x + Math.cos(a) * mr)}
              cy={f(at.y + Math.sin(a) * mr * tiltSin)}
              r={f(3.4 * at.k)}
            />
          );
        })}
        <circle
          className="orrery-body"
          cx={f(at.x)}
          cy={f(at.y)}
          r={f(r)}
          style={{ fill: `url(#${shade})` }}
        />
        {names.map(([name, which]) =>
          name ? (
            <g key={which} className={which}>
              {name.leader ? (
                <line
                  className="orrery-leader"
                  x1={f(name.leader.x1)}
                  y1={f(name.leader.y1)}
                  x2={f(name.leader.x2)}
                  y2={f(name.leader.y2)}
                />
              ) : null}
              <text
                className="orrery-name"
                x={f(name.x)}
                y={f(name.y)}
                textAnchor={name.anchor}
              >
                {p.title}
              </text>
            </g>
          ) : null
        )}
      </g>
    );
  };

  /** Half an orbit in perspective: the far half (behind the sun) or the near. */
  const half = (radius: number, nearSide: boolean) => {
    let d = "";
    for (let i = 0; i <= 36; i++) {
      const q = view.at((nearSide ? 0 : 180) + i * 5, radius);
      d += `${i ? "L" : "M"}${f(q.x)} ${f(q.y)}`;
    }
    return d;
  };
  return (
    <div className={cn("grid gap-5", className)}>
      <div
        ref={surfaceRef}
        aria-hidden
        data-dragging={dragging ? "" : undefined}
        className="cursor-grab touch-pan-y select-none data-dragging:cursor-grabbing"
      >
        <svg
          viewBox={`${-ORRERY_R - 20} ${top} ${ORRERY_R * 2 + 40} ${bottom - top}`}
          focusable="false"
          className="orrery block h-auto w-full overflow-visible"
        >
          {planets.map((p) => (
            <path
              key={p.id}
              className="orrery-orbit"
              data-on={p.index === chosen ? "" : undefined}
              d={half(p.radius, false)}
            />
          ))}
          {far.map(planet)}
          <circle className="orrery-sun" cx={0} cy={0} r={f(sun)} />
          <circle className="orrery-sun-ring" cx={0} cy={0} r={f(sun * 1.27)} />
          {/* The near halves pass in front of the sun. */}
          {planets.map((p) => (
            <path
              key={p.id}
              className="orrery-orbit"
              data-on={p.index === chosen ? "" : undefined}
              d={half(p.radius, true)}
            />
          ))}
          {near.map(planet)}
        </svg>
      </div>
      {/* The controls stay on screen; the table under it lists every case. */}
      <div
        className="grid gap-x-6 gap-y-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
        data-print="hide"
      >
        <label className="grid gap-1">
          <span className="flex items-baseline justify-between gap-4">
            <span className="caps">Turn a case to the front</span>
            <span className="mono text-faint" aria-hidden>
              {t.toFixed(2)} turns
            </span>
          </span>
          <RingRange
            min={0}
            max={TURNS}
            step={0.01}
            value={t}
            onChange={(event) => turn(Number(event.currentTarget.value))}
            onValue={turn}
            onKeyDown={(event) => {
              // A step goes to the next case round, never a dwell on one.
              const dir =
                event.key === "ArrowRight" || event.key === "ArrowUp"
                  ? 1
                  : event.key === "ArrowLeft" || event.key === "ArrowDown"
                    ? -1
                    : 0;
              if (!dir) return;
              event.preventDefault();
              turn(stepCase(runs, t, dir));
            }}
            aria-valuetext={`${t.toFixed(1)} turns; ${current?.title ?? "no case"} at the front`}
            className="w-full"
          />
        </label>
        <label className="grid gap-1">
          <span className="flex items-baseline justify-between gap-4">
            <span className="caps">Tilt the plane</span>
            <span className="mono text-faint" aria-hidden>
              {view.tilt}°
            </span>
          </span>
          <RingRange
            min={TILT_RANGE.min}
            max={TILT_RANGE.max}
            step={1}
            value={view.tilt}
            onChange={(event) => tiltTo(Number(event.currentTarget.value))}
            onValue={tiltTo}
            aria-valuetext={`${view.tilt} degrees from edge on`}
            className="w-full"
          />
        </label>
      </div>
      <fieldset className="min-w-0" data-print="hide">
        <legend className="caps">Read a case of instruments</legend>
        <div className="mt-2 flex flex-wrap gap-1">
          {groups.map((g, i) => (
            <label
              key={g.id}
              className="flex min-h-11 cursor-pointer items-center gap-2 border border-line-strong px-3 text-soft transition-colors duration-(--duration-ui) has-checked:border-ink has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-focus fine:hover:text-ink"
            >
              <input
                type="radio"
                name={`${id}-case`}
                checked={i === chosen}
                onChange={() => setChosen(i)}
                className="peer sr-only"
              />
              <span
                aria-hidden
                className="size-2.5 rounded-full border border-current peer-checked:border-accent peer-checked:bg-accent"
              />
              {g.title}
            </label>
          ))}
        </div>
        {current ? (
          // Every case's line shares one cell, so it is always as tall as the
          // longest and the page stays put as the orrery turns.
          <div className="mt-4 grid text-lead *:col-start-1 *:row-start-1">
            {groups.map((g) => (
              <p key={g.id} aria-hidden className="invisible">
                <CaseLine group={g} />
              </p>
            ))}
            <p aria-live="polite">
              {/* New text each case, not the old one slid along the line. */}
              <span key={current.id}>
                <CaseLine group={current} />
              </span>
            </p>
          </div>
        ) : null}
      </fieldset>
    </div>
  );
}
