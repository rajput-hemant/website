"use client";

import * as React from "react";
import { pad2 } from "@/flavors/raking/lib/collection";
import { cn, cssVars } from "@/flavors/raking/lib/utils";
import { facing, planStone } from "@/flavors/raking/lib/water-clock";

export type PlanGroup = { id: string; title: string; items: readonly string[] };

/** Degrees the plan turns per pixel of sideways drag. */
const PER_PX = 0.45;
/** Where a turn comes to rest: the nearest multiple of this. */
const STEP = 15;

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

  const stones = groups.map((g, i) => ({
    ...g,
    ...planStone(g.id, g.items.length, i),
  }));
  const n = stones.length;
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
          style={cssVars({ "--turn": `${turn}deg` })}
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
                    "--x": `${s.x}%`,
                    "--y": `${s.y}%`,
                    "--r": `${(s.r * 2).toFixed(1)}cqw`,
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
