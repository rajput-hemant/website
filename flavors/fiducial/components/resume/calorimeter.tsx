"use client";

import * as React from "react";
import { pad2 } from "@/flavors/fiducial/lib/collection";
import { caloGrid, litRanks } from "@/flavors/fiducial/lib/instruments";
import { cn, cssVars } from "@/flavors/fiducial/lib/utils";

/** The four sides of a layer, each carrying an edge face. */
const EDGES = ["n", "e", "s", "w"];

export type CaloLayer = { id: string; title: string; items: readonly string[] };

/** The tower's turn about its axis and its tilt toward the reader, degrees. */
const YAW = -38;
const PITCH = 60;
const PITCH_RANGE = { min: 30, max: 78 };
/** A drag's reach: degrees of turn per pixel across, of tilt per pixel up. */
const YAW_PER_PX = 0.45;
const PITCH_PER_PX = 0.3;
const SLOP_MOUSE = 4;
const SLOP_TOUCH = 10;
const clampPitch = (p: number) =>
  Math.min(PITCH_RANGE.max, Math.max(PITCH_RANGE.min, p));
/** The same view as `yaw`, within half a turn of home. */
const nearHome = (yaw: number) =>
  YAW + ((((yaw - YAW + 180) % 360) + 360) % 360) - 180;

/**
 * The tower in the hand: a drag across turns it about its axis; a mouse
 * or pen drag up or down tilts it toward or away from the reader. A finger
 * only turns it, so an upright swipe stays the page's scroll (the host is
 * `touch-action: pan-y`). The release is heard on the window, a move with
 * no button held ends a lost press, native drags are cancelled, a mouse
 * press selects nothing, and only the click that ends a mouse or pen drag
 * is swallowed, so a plain click still lifts a layer.
 */
function useTowerDrag(
  onStart: () => void,
  onDrag: (dx: number, dy: number) => void
) {
  const [dragging, setDragging] = React.useState(false);
  const [el, viewRef] = React.useState<HTMLDivElement | null>(null);
  const start = React.useEffectEvent(onStart);
  const drag = React.useEffectEvent(onDrag);

  React.useEffect(() => {
    if (!el) return;
    const view: HTMLDivElement = el;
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
      if (e.buttons === 0) {
        stop(false);
        return;
      }
      const dx = e.clientX - x0;
      const dy = e.clientY - y0;
      if (!active) {
        if (Math.hypot(dx, dy) < (touch ? SLOP_TOUCH : SLOP_MOUSE)) return;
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
    view.addEventListener("pointerdown", down);
    view.addEventListener("click", click, true);
    view.addEventListener("dragstart", noDrag);
    return () => {
      stop(false);
      view.removeEventListener("pointerdown", down);
      view.removeEventListener("click", click, true);
      view.removeEventListener("dragstart", noDrag);
    };
  }, [el]);

  return { viewRef, dragging };
}

/**
 * The skills as a sampling calorimeter: a tower of layers in 3D, one per
 * skill group, each a grid of cells. Every skill a group lists deposits
 * one cell of energy, from the shower's core outward, so the layers read
 * as the groups' sizes at a glance. Pick a layer (its button, the arrow
 * keys, or a tap on the layer itself) and it lifts out of the tower, its
 * cells light again in shower order and the readout lists its skills. Pick
 * it again, or press Escape, to see the whole tower. The tower can be
 * handled: drag it round (a mouse or pen drag up or down tilts it too),
 * or use the turn buttons; a pointer resting on it parts the layers.
 * At rest every deposit is drawn, so the still tower (no script, motion
 * off) holds everything; the lighting is a CSS animation that ends.
 */
export function Calorimeter({
  layers,
  className,
}: {
  layers: readonly CaloLayer[];
  className?: string;
}) {
  const [picked, setPicked] = React.useState(-1);
  const [shot, setShot] = React.useState(0);
  // The layer the toolbar's single tab stop rests on, picked or not.
  const [rove, setRove] = React.useState(0);
  const bank = React.useRef<HTMLDivElement>(null);
  const stack = React.useRef<HTMLDivElement>(null);
  // The tower as the reader holds it.
  const [yaw, setYaw] = React.useState(YAW);
  const [pitch, setPitch] = React.useState(PITCH);
  const from = React.useRef({ yaw: YAW, pitch: PITCH });
  const { viewRef, dragging } = useTowerDrag(
    () => {
      from.current = { yaw, pitch };
    },
    (dx, dy) => {
      setYaw(Math.round(from.current.yaw + dx * YAW_PER_PX));
      if (dy)
        setPitch(
          Math.round(clampPitch(from.current.pitch - dy * PITCH_PER_PX))
        );
    }
  );
  const turned = yaw !== YAW || pitch !== PITCH;
  const n = layers.length;
  const counts = layers.map((layer) => layer.items.length);
  const { cols, rows } = caloGrid(counts);
  const total = counts.reduce((a, b) => a + b, 0);

  const pick = (i: number, focus = false) => {
    const next = Math.max(0, Math.min(n - 1, i));
    setPicked(next);
    setRove(next);
    setShot((s) => s + 1);
    if (focus)
      bank.current
        ?.querySelectorAll<HTMLButtonElement>("[data-calo-layer]")
        [next]?.focus({ preventScroll: true });
  };

  // A click on the picked layer puts it back: the whole tower again.
  const toggle = (i: number) => {
    if (i === picked) setPicked(-1);
    else pick(i);
  };

  // Home by the short way: drop any whole turns first, without moving
  // (the same view), so the eased return never unwinds them.
  const squareUp = () => {
    const el = stack.current;
    if (el) {
      el.style.transition = "none";
      el.style.setProperty("--yaw", `${nearHome(yaw)}deg`);
      // Flush, so the step is taken before the ease is back (a call, which
      // a minifier cannot drop as it does a bare property read).
      el.getBoundingClientRect();
      el.style.transition = "";
    }
    setYaw(YAW);
    setPitch(PITCH);
  };

  if (n === 0) return null;
  const layer = picked === -1 ? null : layers[picked];

  return (
    <section
      aria-labelledby="calo-title"
      data-print="hide"
      className={cn("fd-calo", className)}
      data-phase={shot % 2 === 0 ? "a" : "b"}
      data-picked={picked === -1 ? undefined : ""}
    >
      <div className="fd-calo-head">
        <p aria-hidden className="fd-calo-tag">
          <span>Calorimeter</span>
          <span>
            {pad2(n)} layers · {total} cells deposited
          </span>
        </p>
        <h2 id="calo-title" className="fd-calo-title">
          The instruments, as deposited
        </h2>
        <p className="fd-calo-lede">
          Each skill group is a layer of the tower; every skill it lists lights
          one cell, from the shower&rsquo;s core outward. Pick a layer to lift
          it out and read it.
        </p>
      </div>

      <div className="fd-calo-body">
        <div
          ref={viewRef}
          aria-hidden
          className="fd-calo-view"
          data-dragging={dragging ? "" : undefined}
        >
          <div
            ref={stack}
            className="fd-calo-stack"
            style={cssVars({
              "--cols": String(cols),
              "--rows": String(rows),
              "--n": String(n),
              "--yaw": `${yaw}deg`,
              "--pitch": `${pitch}deg`,
            })}
          >
            {layers.map((l, k) => {
              const ranks = litRanks(l.items.length, cols, rows);
              return (
                <div
                  key={l.id}
                  className="fd-calo-layer"
                  data-lit={k === picked ? "" : undefined}
                  style={cssVars({ "--k": String(k) })}
                  onClick={() => toggle(k)}
                >
                  {/* The plane's thickness: four edge faces hung below it,
                      so the turned tower reads as absorber, not cards. */}
                  {EDGES.map((side) => (
                    <span
                      key={side}
                      data-side={side}
                      className="fd-calo-edge"
                    />
                  ))}
                  {ranks.map((rank, c) => (
                    <span
                      key={c}
                      className="fd-calo-cell"
                      data-on={rank === -1 ? undefined : ""}
                      style={
                        rank === -1
                          ? undefined
                          : cssVars({ "--r": String(rank) })
                      }
                    />
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        <div className="fd-calo-side">
          <div
            ref={bank}
            role="toolbar"
            aria-label="Calorimeter layers, one per skill group"
            aria-orientation="vertical"
            className="fd-calo-bank"
            onKeyDown={(event) => {
              const at = picked === -1 ? rove : picked;
              if (event.key === "Escape") {
                if (picked === -1) return;
                event.preventDefault();
                setPicked(-1);
              } else if (
                event.key === "ArrowDown" ||
                event.key === "ArrowRight"
              ) {
                event.preventDefault();
                pick(picked === -1 ? at : at + 1, true);
              } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
                event.preventDefault();
                pick(at - 1, true);
              } else if (event.key === "Home") {
                event.preventDefault();
                pick(0, true);
              } else if (event.key === "End") {
                event.preventDefault();
                pick(n - 1, true);
              }
            }}
          >
            {layers.map((l, k) => (
              <button
                key={l.id}
                type="button"
                data-calo-layer=""
                tabIndex={k === rove ? 0 : -1}
                aria-pressed={k === picked}
                className="fd-calo-pick"
                onClick={() => toggle(k)}
              >
                <span className="fd-calo-pick-k">L{pad2(k + 1)}</span>
                <span className="fd-calo-pick-name">{l.title}</span>
                <span className="fd-calo-pick-e figures">{l.items.length}</span>
                <span
                  aria-hidden
                  className="fd-calo-pick-bar"
                  style={cssVars({
                    "--e": String(l.items.length / Math.max(1, ...counts)),
                  })}
                />
              </button>
            ))}
          </div>
          {/* The keys' and a finger's way to turn and tilt what a mouse drags. */}
          <div
            role="group"
            aria-label="Turn the tower"
            className="fd-calo-turn"
          >
            <button
              type="button"
              className="fd-calo-turn-btn"
              aria-label="Turn left"
              onClick={() => setYaw((y) => y - 30)}
            >
              <span aria-hidden>&#8634;</span>
            </button>
            <button
              type="button"
              className="fd-calo-turn-btn"
              aria-label="Turn right"
              onClick={() => setYaw((y) => y + 30)}
            >
              <span aria-hidden>&#8635;</span>
            </button>
            <button
              type="button"
              className="fd-calo-turn-btn"
              aria-label="Tilt toward you"
              aria-disabled={pitch <= PITCH_RANGE.min}
              onClick={() => setPitch((p) => clampPitch(p - 12))}
            >
              <span aria-hidden>&#8593;</span>
            </button>
            <button
              type="button"
              className="fd-calo-turn-btn"
              aria-label="Tilt away"
              aria-disabled={pitch >= PITCH_RANGE.max}
              onClick={() => setPitch((p) => clampPitch(p + 12))}
            >
              <span aria-hidden>&#8595;</span>
            </button>
            <button
              type="button"
              className="fd-calo-turn-reset"
              aria-disabled={!turned}
              onClick={() => {
                if (turned) squareUp();
              }}
            >
              Square it up
            </button>
          </div>
          <div aria-live="polite" className="fd-calo-read">
            {layer ? (
              <>
                <p className="fd-calo-read-head">
                  Layer {pad2(picked + 1)} · {layer.title} ·{" "}
                  {layer.items.length} cells
                </p>
                <p className="fd-calo-read-items">{layer.items.join(", ")}</p>
              </>
            ) : (
              <p className="fd-calo-read-head">
                No layer picked: the whole tower is shown.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
