"use client";

import * as React from "react";
import { PlateDrawing } from "@/flavors/raking/components/garden/plate-drawing";
import { useHour } from "@/flavors/raking/components/garden/use-hour";
import { LazySceneLoader } from "@/flavors/raking/components/scene/lazy-scene-loader";
import { setPlan } from "@/flavors/raking/components/scene/plan-turn";
import { pad2 } from "@/flavors/raking/lib/collection";
import { project } from "@/flavors/raking/lib/garden/frame";
import { encodeBoard } from "@/flavors/raking/lib/garden/model";
import {
  planFrame,
  planLightKey,
  planRowStrength,
  planSources,
  planStones,
} from "@/flavors/raking/lib/garden/plan";
import type {
  PlanDrawing,
  PlanLight,
} from "@/flavors/raking/lib/garden/plan-drawing";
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
  poster,
  className,
}: {
  groups: readonly PlanGroup[];
  /** The plan drawn from the veranda, on the server: the first poster. */
  poster: PlanDrawing;
  className?: string;
}) {
  const [turn, setTurn] = React.useState(0);
  /** The turn a drag started from, while one is under way; null at rest. */
  const [dragFrom, setDragFrom] = React.useState<number | null>(null);
  const [draw, setDraw] = React.useState<DrawPlan | null>(null);
  // Drawn pictures by light and turn: the server's poster is the first.
  const [drawn, setDrawn] = React.useState<ReadonlyMap<string, PlanDrawing>>(
    () => new Map([[keyOf(poster.lit, 0), poster]])
  );
  const [near, setNear] = React.useState(false);
  // The hour the live plan is lit at, and the moon by night: the drawing
  // is drawn under the same light once the visitor's hour is known (it is
  // not on the server, so until then the poster's afternoon stands).
  const { hour } = useHour();
  const dark = useDark();
  const lit = React.useMemo<PlanLight | null>(
    () => (hour < 0 ? null : { hour, dark }),
    [hour, dark]
  );
  const litKey = lit ? planLightKey(lit) : poster.lit;
  // The turn the plan rests at, or, mid-drag, the one the drag left.
  const rest = wrap(Math.round((dragFrom ?? turn) / STEP) * STEP);
  // The drawing code is fetched once it is wanted: as the visitor comes
  // near the plan, or on the first turn.
  const wanted = near || rest !== 0;
  React.useEffect(() => {
    if (!wanted) return;
    let gone = false;
    import("@/flavors/raking/lib/garden/plan-drawing")
      .then((m) => {
        if (!gone) setDraw(() => m.planDrawing);
      })
      .catch(() => {
        // Offline: the nearest drawing stands in, turned.
      });
    return () => {
      gone = true;
    };
  }, [wanted]);
  const want = () => setNear(true);
  // Fetched a screen ahead, so the plan is drawn at the visitor's hour
  // before it comes into view.
  const body = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = body.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "100% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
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

  const sources = React.useMemo(() => planSources(groups), [groups]);
  const board = encodeBoard(sources, -1, "plan");
  const stones = groups.map((g, i) => ({
    ...g,
    ...planStone(g.id, g.items.length, i),
  }));
  const n = stones.length;
  // Drawn, the plan is the live plan's own picture from the turn it rests
  // at and under its light, drawn once per turn and hour; until it is
  // drawn (and while a drag is under way) the nearest picture stands in,
  // turned by the difference. Live, the picture from where the eye comes
  // to rest is drawn once it has settled, so a step-down finds it ready.
  const dragging = dragFrom !== null;
  React.useEffect(() => {
    if (!draw || dragging || drawn.has(keyOf(litKey, rest))) return;
    // After the paint, so the turn itself shows at once.
    const timer = window.setTimeout(
      () => {
        const next = draw(sources, rest, lit ?? undefined);
        setDrawn((m) => new Map(m).set(keyOf(next.lit, rest), next));
      },
      live ? SETTLE_MS : 0
    );
    return () => window.clearTimeout(timer);
  }, [rest, live, draw, drawn, sources, lit, litKey, dragging]);
  const shown =
    drawn.get(keyOf(litKey, rest)) ??
    nearest(drawn, rest, litKey) ??
    nearest(drawn, rest) ??
    poster;
  const left = turn - shown.turn;
  const spin = live ? 0 : left - Math.round(left / 360) * 360;
  // Each name sits over its stone as it is seen: live, from the turn the
  // eye comes to rest at; drawn, from the picture's turn, turned with it.
  const seen = seenFrom(
    sources,
    live ? Math.round(turn / STEP) * STEP : shown.turn
  );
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
    setDragFrom(null);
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

      <div
        ref={body}
        className="rl-plan-body"
        onPointerEnter={want}
        onFocusCapture={want}
      >
        <div
          ref={sheet}
          className="rl-plan-stage"
          data-scene-slot
          data-scene-route="resume"
          data-scene-board={board}
          data-view="plan"
          data-live={live ? "" : undefined}
          style={cssVars({
            ...(lit
              ? {
                  // The rows read as strongly as the live gravel's at
                  // this hour; the stylesheet's afternoon until it is known.
                  "--rl-plan-rows": String(planRowStrength(lit.hour, lit.dark)),
                }
              : {}),
            "--turn": `${turn}deg`,
            // Drawn, a drag turns the picture and the names with it until
            // it comes to rest; live, the eye turns instead.
            "--spin": `${spin.toFixed(2)}deg`,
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
              setDragFrom(d.from);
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
            <PlateDrawing
              drawing={{
                ...shown.drawing,
                focus: shown.rings[picked] ?? null,
              }}
              id="rl-plan-drawn"
              grain
              className="rl-plan-still"
            />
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
                    "--x": (seen[i]?.x ?? s.x).toFixed(2),
                    "--y": (seen[i]?.y ?? s.y).toFixed(2),
                    // The hit keeps the drawn size, so nothing reflows when
                    // the live plan takes over; the name sits off the stone
                    // as it is seen.
                    "--r": `${(s.r * 2).toFixed(1)}cqw`,
                    "--lift": `${(seen[i]?.r ?? s.r * 2).toFixed(1)}cqw`,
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

type DrawPlan = (
  sources: ReturnType<typeof planSources>,
  turn: number,
  lit?: PlanLight
) => PlanDrawing;

const keyOf = (lit: string, turn: number) => `${lit}#${turn}`;

const subscribeTheme = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
};

/** Whether the page is in its night theme; false on the server. */
function useDark(): boolean {
  return React.useSyncExternalStore(
    subscribeTheme,
    () => document.documentElement.dataset.theme === "dark",
    () => false
  );
}

/** A turn in degrees as 0 to 359. */
const wrap = (deg: number) => ((Math.round(deg) % 360) + 360) % 360;

/** The drawn picture whose turn is nearest `turn`, under one light or any. */
function nearest(
  drawn: ReadonlyMap<string, PlanDrawing>,
  turn: number,
  lit?: string
): PlanDrawing | undefined {
  let best: PlanDrawing | undefined;
  let gap = Infinity;
  for (const d of drawn.values()) {
    if (lit !== undefined && d.lit !== lit) continue;
    const g = Math.abs(((turn - d.turn + 540) % 360) - 180);
    if (g < gap) {
      gap = g;
      best = d;
    }
  }
  return best;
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
