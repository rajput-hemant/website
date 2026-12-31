"use client";

import * as React from "react";
import {
  draftWeight,
  DRAWN,
  stack,
  tip,
  TIP_LIMIT,
} from "@/flavors/equipoise/lib/scale";
import {
  makeSwing,
  settle,
  stepSwing,
  still,
} from "@/flavors/equipoise/lib/swing";
import { cn } from "@/flavors/equipoise/lib/utils";

import { askFieldLimits } from "@/lib/ask/fields";
import { onSceneEvent } from "@/lib/scene/store";

import { attachGrab } from "./grab";
import { motionOn, useSettle } from "./settle";

/** The drawing's frame, the pivot and the beam's half length, in SVG units. */
const W = 360;
const H = 250;
const PX = 180;
const PY = 62;
const ARM = 118;
/** How far the pans hang below the beam's ends, and a weight's diameter. */
const HANG = 72;
const DISC = 10;
/** A press on a pan, in rad/s; a sideways drag of 1 px, in rad. */
const PRESS = 1.3;
const DRAG = 0.004;

const deg = (rad: number) => (rad * 180) / Math.PI;
const fmt = (n: number) => n.toFixed(2);

/** The beam's transform and each pan's, for a tip `a` (positive: the letters' pan down). */
function pose(a: number) {
  const c = Math.cos(a) * ARM;
  const s = Math.sin(a) * ARM;
  return {
    beam: `rotate(${fmt(-deg(a))} ${PX} ${PY})`,
    left: `translate(${fmt(PX - c)} ${fmt(PY + s)})`,
    right: `translate(${fmt(PX + c)} ${fmt(PY - s)})`,
  };
}

function Pan({
  count,
  paint,
  draft = 0,
  slot = false,
}: {
  count: number;
  paint: string;
  draft?: number;
  /** Mark where the first weight will sit (the desk has had no letter yet). */
  slot?: boolean;
}) {
  const discs = stack(count);
  const first = stack(1)[0];
  const next = stack(Math.min(DRAWN, count) + 1).at(-1);
  const top = discs.reduce((most, d) => Math.max(most, d.y), -1);
  return (
    <>
      <path className="eq-scale-wire" d={`M0 0L-38 ${HANG}M0 0L38 ${HANG}`} />
      <path
        className="eq-scale-pan"
        d={`M-44 ${HANG}Q0 ${HANG + 16} 44 ${HANG}Z`}
      />
      {discs.map((d, i) => (
        <circle
          key={i}
          className={paint}
          cx={d.x * DISC * 1.05}
          cy={HANG - DISC / 2 - d.y * DISC * 0.9}
          r={DISC / 2}
        />
      ))}
      {slot && count === 0 && draft === 0 && first ? (
        <circle
          className="eq-scale-slot"
          data-paint={paint}
          cx={first.x * DISC * 1.05}
          cy={HANG - DISC / 2 - first.y * DISC * 0.9}
          r={DISC / 2}
        />
      ) : null}
      {draft > 0 && next && count < DRAWN ? (
        <circle
          className="eq-scale-draft"
          cx={next.x * DISC * 1.05}
          cy={HANG - DISC / 2 - next.y * DISC * 0.9}
          r={(DISC / 2) * Math.sqrt(draft)}
        />
      ) : null}
      {count > DRAWN ? (
        <text
          className="eq-scale-count"
          x={0}
          y={HANG - (top + 1) * DISC * 0.9 - 8}
          textAnchor="middle"
        >
          {count}
        </text>
      ) : null}
    </>
  );
}

/**
 * The beam balance on the correspondence desk: the letters on the left
 * pan, the answers on the right, and the beam at the tip they make
 * (`lib/scale.ts`). A letter being written weighs on the left pan as it
 * grows. With no letter yet, each pan holds a dashed ring where its first
 * weight will sit, the letter's and its answer's, and the beam hangs level
 * (they weigh nothing until written; the draft fills the left one). Press
 * a pan (or its button) and the beam swings and comes back
 * to rest; drag it sideways and it follows the hand, let go and it swings
 * home. With motion off it hangs still at its tip.
 */
export function Scale({
  letters,
  answers,
  className,
}: {
  letters: number;
  answers: number;
  className?: string;
}) {
  const [draft, setDraft] = React.useState(0);
  const swingRef = React.useRef(
    makeSwing({
      rest: tip(letters, answers),
      omega: 4.2,
      zeta: 0.16,
      limit: 0.5,
    })
  );
  const host = React.useRef<HTMLDivElement>(null);
  const beam = React.useRef<SVGGElement>(null);
  const left = React.useRef<SVGGElement>(null);
  const right = React.useRef<SVGGElement>(null);

  const draw = React.useCallback(() => {
    const swing = swingRef.current;
    const p = pose(swing.angle);
    beam.current?.setAttribute("transform", p.beam);
    left.current?.setAttribute("transform", p.left);
    right.current?.setAttribute("transform", p.right);
    host.current?.toggleAttribute("data-moving", swing.angle !== swing.rest);
  }, []);

  const wake = useSettle((steps) => {
    const swing = swingRef.current;
    for (let i = 0; i < steps; i += 1) stepSwing(swing);
    const resting = settle(swing);
    draw();
    return !resting;
  });

  const nudge = React.useCallback(
    (dv: number) => {
      if (!motionOn()) return;
      swingRef.current.velocity += dv;
      wake();
    },
    [wake]
  );

  // A new rest (a letter growing in the composer): swing to it, or go straight there.
  React.useEffect(() => {
    const swing = swingRef.current;
    swing.rest = tip(letters, answers, draft);
    if (motionOn()) wake();
    else {
      still(swing);
      draw();
    }
  }, [letters, answers, draft, wake, draw]);

  // The composer's letter, as it is written; sent, it leaves the pan.
  React.useEffect(() => {
    const onInput = (event: Event) => {
      const target = event.target;
      if (!(target instanceof HTMLTextAreaElement)) return;
      if (!target.closest("#start")) return;
      setDraft(draftWeight(target.value, askFieldLimits.body.min));
    };
    document.addEventListener("input", onInput);
    const off = onSceneEvent((event) => {
      if (event.type === "ask:sent") setDraft(0);
    });
    return () => {
      document.removeEventListener("input", onInput);
      off();
    };
  }, []);

  React.useEffect(() => {
    const el = host.current?.querySelector("svg");
    if (!(el instanceof SVGSVGElement)) return;
    const swing = swingRef.current;
    return attachGrab(host.current ?? document.body, {
      drag(dx) {
        if (!motionOn()) return;
        const width = el.getBoundingClientRect().width || W;
        swing.hold = Math.max(
          swing.rest - TIP_LIMIT - 0.1,
          Math.min(
            swing.rest + TIP_LIMIT + 0.1,
            swing.rest - (dx * DRAG * W) / width
          )
        );
        wake();
      },
      end(dragged, vx) {
        if (!dragged) return;
        swing.hold = null;
        swing.velocity -= Math.max(-2, Math.min(2, vx * 0.002));
        wake();
      },
    });
  }, [wake]);

  const p = pose(tip(letters, answers));
  // No letter yet: each pan shows where its first weight will sit, a letter
  // on the left and its answer on the right, weightless until written.
  const empty = letters === 0 && answers === 0;

  return (
    <div ref={host} className={cn("eq-scale eq-object", className)}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`A beam balance: ${letters} ${letters === 1 ? "letter" : "letters"} on the left pan, ${answers} ${answers === 1 ? "answer" : "answers"} on the right.`}
        className="block w-full"
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          nudge(event.clientX < box.left + box.width / 2 ? PRESS : -PRESS);
        }}
      >
        {/* The dial behind the needle: a tick every 5 degrees. */}
        <g className="eq-scale-dial" aria-hidden>
          {[-20, -15, -10, -5, 0, 5, 10, 15, 20].map((t) => {
            const r = (t * Math.PI) / 180;
            const x = PX + Math.sin(r) * 54;
            const y = PY + Math.cos(r) * 54;
            const k = t === 0 ? 9 : 5;
            return (
              <path
                key={t}
                d={`M${fmt(x)} ${fmt(y)}L${fmt(x + Math.sin(r) * k)} ${fmt(y + Math.cos(r) * k)}`}
              />
            );
          })}
        </g>
        <path className="eq-scale-post" d={`M${PX} ${PY}V${H - 14}`} />
        <path
          className="eq-scale-foot"
          d={`M${PX - 46} ${H - 6}L${PX - 30} ${H - 16}H${PX + 30}L${PX + 46} ${H - 6}Z`}
        />
        <g ref={left} transform={p.left}>
          <Pan count={letters} paint="paint-black" draft={draft} slot={empty} />
        </g>
        <g ref={right} transform={p.right}>
          <Pan count={answers} paint="paint-red" slot={empty} />
        </g>
        <g ref={beam} transform={p.beam}>
          <path
            className="eq-scale-beam"
            d={`M${PX - ARM} ${PY}L${PX - 8} ${PY - 5}H${PX + 8}L${PX + ARM} ${PY}`}
          />
          <path className="eq-scale-needle" d={`M${PX} ${PY}V${PY + 50}`} />
          <circle className="eq-scale-knife" cx={PX - ARM} cy={PY} r={2.6} />
          <circle className="eq-scale-knife" cx={PX + ARM} cy={PY} r={2.6} />
        </g>
        <circle className="eq-scale-pivot" cx={PX} cy={PY} r={4.5} />
      </svg>
      <div className="mt-2 grid grid-cols-2 gap-3">
        <button
          type="button"
          data-voice="pluck"
          className="eq-scale-press inline-flex min-h-11 items-center justify-center gap-2 label"
          onClick={() => nudge(PRESS)}
        >
          <span
            aria-hidden
            className="size-2.5 rounded-full bg-paint-black ring-1 ring-paint-black-edge"
          />
          Letters {letters}
          <span className="sr-only">: press this pan</span>
        </button>
        <button
          type="button"
          data-voice="pluck"
          className="eq-scale-press inline-flex min-h-11 items-center justify-center gap-2 label"
          onClick={() => nudge(-PRESS)}
        >
          <span aria-hidden className="size-2.5 rounded-full bg-paint-red" />
          Answers {answers}
          <span className="sr-only">: press this pan</span>
        </button>
      </div>
    </div>
  );
}
