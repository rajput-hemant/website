"use client";

import * as React from "react";
import { pad2, plural } from "@/flavors/equipoise/lib/collection";
import { faceTurn, facingFin, finKey } from "@/flavors/equipoise/lib/stabile";
import { cssVars } from "@/flavors/equipoise/lib/utils";

import { attachGrab } from "./grab";

/** A fin as the page draws it: its path and box worked out on the server. */
export type FinDrawing = {
  id: string;
  title: string;
  items: readonly string[];
  angle: number;
  drop: number;
  /** Arm length, px. */
  reach: number;
  path: string;
  /** The SVG box, in px round the hole at (0, 0). */
  x: number;
  y: number;
  w: number;
  h: number;
};

/** Degrees the stabile turns for a pixel dragged sideways. */
const DEG_PER_PX = 0.55;

/**
 * The stabile (`lib/stabile.ts`): one steel fin for each group of
 * materials, set round a spine on a turntable. Turn it (a sideways drag,
 * which it follows and then lets settle square on the nearest fin; a press
 * on a fin; or the arrow keys, Home and End, the stabile being one slider)
 * and the fin square to you turns red and is read on its label. The turn is
 * a CSS rotation in 3D, a transition with motion on and at once without, so
 * nothing runs at rest.
 */
export function Stabile({ fins }: { fins: readonly FinDrawing[] }) {
  const count = fins.length;
  const [index, setIndex] = React.useState(0);
  const at = React.useRef(0);
  const host = React.useRef<HTMLDivElement>(null);
  const turner = React.useRef<HTMLDivElement>(null);
  const turn = React.useRef(0);
  const from = React.useRef(0);
  const labelId = React.useId();

  const write = React.useCallback((deg: number, dragging: boolean) => {
    turn.current = deg;
    const el = turner.current;
    if (!el) return;
    el.style.setProperty("--turn", `${deg.toFixed(2)}deg`);
    el.toggleAttribute("data-dragging", dragging);
  }, []);

  const face = React.useCallback(
    (next: number) => {
      const fin = fins[next];
      if (!fin) return;
      write(faceTurn(fin.angle, turn.current), false);
      from.current = turn.current;
      at.current = next;
      setIndex(next);
    },
    [fins, write]
  );

  React.useEffect(() => {
    const el = host.current;
    if (!el) return;
    return attachGrab(el, {
      drag(dx) {
        const deg = from.current + dx * DEG_PER_PX;
        write(deg, true);
        const n = facingFin(deg, count);
        if (n !== at.current) {
          at.current = n;
          setIndex(n);
        }
      },
      end(dragged, vx) {
        if (!dragged) return;
        // A flick carries it on a little before it settles square.
        face(facingFin(turn.current + vx * 0.1 * DEG_PER_PX, count));
      },
    });
  }, [count, face, write]);

  const fin = fins[index];
  if (!fin) return null;
  const valueText = `${fin.title}, ${plural(fin.items.length, "skill")}, fin ${index + 1} of ${count}`;

  return (
    <figure className="eq-stabile-figure" data-print="hide">
      <div
        ref={host}
        role="slider"
        tabIndex={0}
        aria-label="Turn the stabile of materials"
        aria-describedby={labelId}
        aria-valuemin={1}
        aria-valuemax={count}
        aria-valuenow={index + 1}
        aria-valuetext={valueText}
        aria-orientation="horizontal"
        className="eq-stabile eq-object"
        onKeyDown={(event) => {
          const next = finKey(event.key, index, count);
          if (next === null) return;
          event.preventDefault();
          face(next);
        }}
        onClick={(event) => {
          if (!(event.target instanceof Element)) return;
          const hit = event.target.closest<HTMLElement>("[data-fin]");
          const n = hit ? Number(hit.dataset.fin) : NaN;
          if (Number.isInteger(n)) face(n);
        }}
      >
        <div aria-hidden className="eq-stabile-stage">
          <div
            ref={turner}
            className="eq-stabile-turn"
            style={cssVars({ "--turn": "0deg" })}
          >
            <span className="eq-stabile-spine" />
            {fins.map((f, i) => (
              <div
                key={f.id}
                className="eq-fin"
                style={cssVars({
                  "--a": `${f.angle}deg`,
                  "--drop": String(f.drop),
                  "--reach": `${f.reach}px`,
                })}
              >
                <span className="eq-fin-arm" />
                <svg
                  focusable="false"
                  viewBox={`${f.x} ${f.y} ${f.w} ${f.h}`}
                  width={f.w}
                  height={f.h}
                  className="eq-fin-plate"
                  style={cssVars({ "--x": `${f.x}px`, "--y": `${f.y}px` })}
                  data-fin={i}
                  data-facing={i === index ? "" : undefined}
                >
                  <path d={f.path} />
                  <circle r="2.5" />
                  {/* What takes the press: the fin and a margin round it. */}
                  <path d={f.path} className="eq-fin-hit" />
                </svg>
              </div>
            ))}
          </div>
        </div>
        <svg
          aria-hidden
          focusable="false"
          viewBox="-80 -14 160 28"
          className="eq-stabile-base"
        >
          <ellipse rx="70" ry="9" className="eq-stabile-table" />
          <path d="M0 -12V0M-34 7L0 -2L34 7M0 -2V9" />
        </svg>
      </div>
      {/* Every fin's label shares one cell, so turning moves nothing below. */}
      <figcaption id={labelId} className="eq-stabile-label">
        {fins.map((f, i) => (
          <div key={f.id} className={i === index ? "is-on" : undefined}>
            <span className="label figures">
              Fin {pad2(i + 1)} of {pad2(count)} &middot;{" "}
              {plural(f.items.length, "skill")}
            </span>
            <span className="mt-1 block text-lead font-semibold tracking-[-0.015em]">
              {f.title}
            </span>
            <span className="mt-1 block text-sm leading-relaxed text-soft">
              {f.items.join(", ")}
            </span>
          </div>
        ))}
      </figcaption>
    </figure>
  );
}
