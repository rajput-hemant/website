"use client";

import * as React from "react";
import { LazySceneLoader } from "@/flavors/raking/components/scene/lazy-scene-loader";
import { setPlan } from "@/flavors/raking/components/scene/plan-turn";
import { pad2 } from "@/flavors/raking/lib/collection";
import { project } from "@/flavors/raking/lib/garden/frame";
import { encodeBoard } from "@/flavors/raking/lib/garden/model";
import { planFrame, planStones } from "@/flavors/raking/lib/garden/plan";
import { cn, cssVars } from "@/flavors/raking/lib/utils";
import { facing, planStone } from "@/flavors/raking/lib/water-clock";

import { useSceneStore } from "@/lib/scene/store";

export type PlanGroup = { id: string; title: string; items: readonly string[] };

/** Degrees the plan turns per pixel of sideways drag. */
const PER_PX = 0.45;
/** Where a turn comes to rest: the nearest multiple of this. */
const STEP = 15;
/** How long the live plan's names stay down after a turn, ms. */
const SETTLE_MS = 650;
/** The drawn sheet's share of the stage, and its inset. */
const SHEET = 0.705;
const INSET = (1 - SHEET) / 2;

/**
 * The skills as a stone plan: one stone per skill group, as large as the
 * group, set on raked gravel in a fixed asymmetric arrangement with its
 * rings raked round it. Turn the sheet to look from another side (drag it
 * sideways, or Turn left and Turn right) and it comes to rest on the
 * nearest fifteen degrees; the stones' names stay upright. Pick a stone
 * (a press, or the arrow keys among the stones) and its skills are read
 * beside the plan. Turning and picking ease in CSS and settle, so nothing
 * runs at rest; with motion off they move at once. A vertical swipe over
 * the plan scrolls the page.
 *
 * Where the garden's scene runs, the plan is the garden's own: the same
 * stones and raked gravel, lit at the visitor's hour, seen from above at a
 * slant, and the same drag walks the eye round it (the drawn sheet is its
 * still, and the scene's poster). The names then sit over the stones as
 * they are seen, and lift while the eye moves.
 */
export function StonePlan({
  groups,
  className,
}: {
  groups: readonly PlanGroup[];
  className?: string;
}) {
  const [turn, setTurn] = React.useState(0);
  const [picked, setPicked] = React.useState(0);
  const live = useSceneStore((s) => s.live && s.route === "resume");
  React.useEffect(() => {
    setPlan({ turn, picked });
  }, [turn, picked]);
  // After a turn the live eye eases round; the names wait for it.
  React.useEffect(() => {
    const stage = sheet.current;
    if (!live || !stage) return;
    stage.toggleAttribute("data-moving", true);
    const timer = window.setTimeout(
      () => stage.toggleAttribute("data-moving", false),
      SETTLE_MS
    );
    return () => {
      window.clearTimeout(timer);
      stage.toggleAttribute("data-moving", false);
    };
  }, [turn, live]);
  const sheet = React.useRef<HTMLDivElement>(null);
  const bank = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef({
    pointer: -1,
    x: 0,
    y: 0,
    from: 0,
    moved: false,
    touch: false,
  });
  const swallow = React.useRef(false);
  const endDrag = React.useRef<(() => void) | null>(null);
  React.useEffect(() => () => endDrag.current?.(), []);

  const sources = groups.map((g) => ({
    slug: g.id,
    name: "",
    status: "",
    year: null,
    stack: g.items.length,
    featured: false,
  }));
  const board = encodeBoard(sources, -1, "plan");
  const stones = groups.map((g, i) => ({
    ...g,
    ...planStone(g.id, g.items.length, i),
  }));
  const n = stones.length;
  // Live, each name sits over its stone as the eye sees it at rest.
  const seen = live ? seenFrom(sources, turn) : null;
  const pick = (i: number, focus = false) => {
    const next = Math.max(0, Math.min(n - 1, i));
    setPicked(next);
    if (focus)
      bank.current
        ?.querySelectorAll<HTMLButtonElement>("[data-stone]")
        [next]?.focus({ preventScroll: true });
  };

  /** Ends the gesture: a real drag comes to rest on the nearest step. */
  const stop = (up: boolean) => {
    const d = drag.current;
    endDrag.current?.();
    if (d.pointer === -1) return;
    d.pointer = -1;
    sheet.current?.toggleAttribute("data-turning", false);
    if (d.moved) {
      if (up && !d.touch) swallow.current = true;
      setTurn((t) => Math.round(t / STEP) * STEP);
    }
    d.moved = false;
  };

  if (n === 0) return null;
  const stone = stones[picked];

  return (
    <section
      aria-labelledby="plan-heading"
      data-print="hide"
      className={cn("rl-plan", className)}
    >
      <div className="rl-plan-head">
        <p className="label">The stone plan · {pad2(n)} stones</p>
        <h2 id="plan-heading" className="mt-4 text-h2">
          Skills, set as stones
        </h2>
        <p className="mt-4 max-w-[46ch] text-soft">
          One stone for each group of skills, as large as the group. Turn the
          plan to see it from another side; pick a stone to read what it holds.
        </p>
      </div>

      <div className="rl-plan-body">
        <div
          ref={sheet}
          className="rl-plan-stage"
          data-scene-slot
          data-scene-route="resume"
          data-scene-board={board}
          data-view="plan"
          data-live={live ? "" : undefined}
          style={cssVars({
            "--turn": `${turn}deg`,
            // The names' layer turns with the drawn sheet; live, the eye
            // turns instead and the layer stays square to the page.
            "--spin": live ? "0deg" : `${turn}deg`,
          })}
          onPointerDown={(event) => {
            if (event.pointerType === "mouse" && event.button !== 0) return;
            swallow.current = false;
            endDrag.current?.();
            const d = {
              pointer: event.pointerId,
              x: event.clientX,
              y: event.clientY,
              from: turn,
              moved: false,
              touch: event.pointerType === "touch",
            };
            drag.current = d;
            const finish = (e: PointerEvent) => {
              if (e.pointerId !== d.pointer) return;
              stop(e.type === "pointerup");
            };
            window.addEventListener("pointerup", finish);
            window.addEventListener("pointercancel", finish);
            endDrag.current = () => {
              window.removeEventListener("pointerup", finish);
              window.removeEventListener("pointercancel", finish);
              endDrag.current = null;
            };
          }}
          onPointerMove={(event) => {
            const d = drag.current;
            if (d.pointer !== event.pointerId) return;
            if (event.buttons === 0) {
              stop(false);
              return;
            }
            const dx = event.clientX - d.x;
            const dy = event.clientY - d.y;
            if (!d.moved) {
              // Heading up or down: the page's scroll, not a turn.
              if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
                stop(false);
                return;
              }
              if (Math.abs(dx) <= 8) return;
              d.moved = true;
              try {
                event.currentTarget.setPointerCapture(event.pointerId);
              } catch {
                // The pointer is already gone.
              }
              event.currentTarget.toggleAttribute("data-turning", true);
            }
            setTurn(d.from + dx * PER_PX);
          }}
          onDragStart={(event) => event.preventDefault()}
          onClickCapture={(event) => {
            if (!swallow.current) return;
            swallow.current = false;
            event.preventDefault();
            event.stopPropagation();
          }}
        >
          <div data-scene-poster aria-hidden className="rl-plan-poster">
            <div className="rl-plan-sheet">
              <svg
                aria-hidden
                focusable="false"
                viewBox="0 0 100 100"
                className="rl-plan-art"
              >
                <defs>
                  <clipPath id="rl-plan-clip">
                    <rect x="0" y="0" width="100" height="100" />
                  </clipPath>
                </defs>
                <g clipPath="url(#rl-plan-clip)">
                  {Array.from({ length: 33 }, (_, k) => (
                    <path
                      key={k}
                      d={`M0 ${k * 3 + 1.5} H100`}
                      className="rl-plan-row"
                    />
                  ))}
                  {stones.map((s) => (
                    <g key={s.id}>
                      {[2.1, 1.75, 1.4].map((f) => (
                        <ellipse
                          key={f}
                          cx={s.x}
                          cy={s.y}
                          rx={s.r * f * 0.92}
                          ry={s.r * f * 0.78}
                          className="rl-plan-ring"
                        />
                      ))}
                    </g>
                  ))}
                  {stones.map((s, i) => (
                    <path
                      key={s.id}
                      d={s.d}
                      className="rl-plan-stone"
                      data-picked={i === picked ? "" : undefined}
                    />
                  ))}
                </g>
                <rect
                  x="0.5"
                  y="0.5"
                  width="99"
                  height="99"
                  className="rl-plan-edge"
                />
              </svg>
            </div>
          </div>
          <LazySceneLoader
            route="resume"
            stillRake={false}
            className="rl-plan-live"
          />
          <div className="rl-plan-layer">
            <div
              ref={bank}
              role="toolbar"
              aria-label="Stones on the plan, one per skill group"
              className="rl-plan-stones"
              onKeyDown={(event) => {
                if (event.key === "ArrowRight" || event.key === "ArrowDown") {
                  event.preventDefault();
                  pick(picked + 1, true);
                } else if (
                  event.key === "ArrowLeft" ||
                  event.key === "ArrowUp"
                ) {
                  event.preventDefault();
                  pick(picked - 1, true);
                } else if (event.key === "Home" || event.key === "End") {
                  event.preventDefault();
                  pick(event.key === "Home" ? 0 : n - 1, true);
                }
              }}
            >
              {stones.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  data-stone=""
                  tabIndex={i === picked ? 0 : -1}
                  aria-pressed={i === picked}
                  className="rl-plan-stone-hit"
                  style={cssVars({
                    "--x": (seen?.[i]?.x ?? s.x).toFixed(2),
                    "--y": (seen?.[i]?.y ?? s.y).toFixed(2),
                    // The hit keeps the drawn size, so nothing reflows when
                    // the live plan takes over; the name sits off the stone
                    // as it is seen.
                    "--r": `${(s.r * 2).toFixed(1)}cqw`,
                    "--lift": `${(seen?.[i]?.r ?? s.r * 2).toFixed(1)}cqw`,
                  })}
                  onClick={() => pick(i)}
                >
                  <span className="rl-plan-name">
                    <span className="rl-plan-title">{s.title}</span>
                    <span className="figures"> {s.items.length}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rl-plan-side">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="rl-plan-turn"
              onClick={() => setTurn((t) => Math.round(t / STEP) * STEP - 45)}
            >
              Turn left
            </button>
            <button
              type="button"
              className="rl-plan-turn"
              onClick={() => setTurn((t) => Math.round(t / STEP) * STEP + 45)}
            >
              Turn right
            </button>
            <button
              type="button"
              className="rl-plan-turn"
              disabled={Math.round(turn) % 360 === 0}
              onClick={() => setTurn((t) => Math.round(t / 360) * 360)}
            >
              Back to the veranda
            </button>
          </div>
          <p className="mt-5 label" aria-live="polite">
            Seen {facing(turn)}
          </p>
          {stone ? (
            <div className="rl-plan-read" aria-live="polite">
              <p className="mt-6 text-h3">
                {stone.title}
                <span className="text-soft figures">
                  {" "}
                  · {stone.items.length}
                </span>
              </p>
              <p className="mt-2 text-soft">{stone.items.join(", ")}</p>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/**
 * Where each stone is seen on the live plan at rest after a turn, in the
 * drawn sheet's percent (the names' layer keeps the sheet's box), and the
 * width it is seen at, in the layer's cqw.
 */
function seenFrom(
  sources: Parameters<typeof planStones>[0],
  turn: number
): { x: number; y: number; r: number }[] {
  const frame = planFrame(Math.round(turn / STEP) * STEP);
  const toSheet = (v: number) => ((v - INSET) / SHEET) * 100;
  return planStones(sources).map((s) => {
    const at = project(frame, [s.x, s.height * 0.55, s.z]);
    const edge = project(frame, [s.x + s.rx, s.height * 0.55, s.z]);
    return {
      x: toSheet(at.x),
      y: toSheet(at.y),
      r: (Math.hypot(edge.x - at.x, edge.y - at.y) / SHEET) * 200,
    };
  });
}
