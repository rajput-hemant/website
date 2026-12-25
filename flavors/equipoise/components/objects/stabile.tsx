"use client";

import * as React from "react";
import { pad2, plural } from "@/flavors/equipoise/lib/collection";
import {
  faceTurn,
  facingFin,
  finKey,
  pickFin,
} from "@/flavors/equipoise/lib/stabile";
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
 * on a fin or on a group in the list beside it; or the arrow keys, Page
 * keys, Home and End, the stabile being one slider) and the fin square to
 * you turns red and its group is marked in the list. Each fin is a plate
 * with a gauge (three layers a hair apart, so edge on it is a bar of steel,
 * not a hairline), its paint lit by its angle to a lamp at the front left,
 * and its shadow lies on the turntable and goes round with it. The turn is
 * a registered CSS angle, a transition with motion on and at once without,
 * so nothing runs at rest.
 */
export function Stabile({ fins }: { fins: readonly FinDrawing[] }) {
  const count = fins.length;
  const [index, setIndex] = React.useState(0);
  const at = React.useRef(0);
  const host = React.useRef<HTMLDivElement>(null);
  const turner = React.useRef<HTMLDivElement>(null);
  const turn = React.useRef(0);
  const from = React.useRef(0);
  const pointer = React.useRef("mouse");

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
        onPointerDown={(event) => {
          pointer.current = event.pointerType;
        }}
        onClick={(event) => {
          const plates = event.currentTarget.querySelectorAll<SVGSVGElement>(
            ".eq-fin-plate[data-fin]"
          );
          const boxes = Array.from(plates, (plate) =>
            plate.getBoundingClientRect()
          );
          const hit =
            event.target instanceof Element
              ? event.target.closest<SVGSVGElement>("[data-fin]")
              : null;
          const direct = hit ? Number(hit.dataset.fin) : NaN;
          // A fingertip gets 44 px of room round a fin seen edge on, a mouse 16.
          const n = pickFin(
            boxes,
            event.clientX,
            event.clientY,
            pointer.current === "mouse" ? 16 : 44,
            Number.isInteger(direct) ? direct : null
          );
          if (n !== null) face(n);
        }}
      >
        <div aria-hidden className="eq-stabile-scale">
          <div className="eq-stabile-stage">
            <div
              ref={turner}
              className="eq-stabile-turn"
              style={cssVars({ "--turn": "0deg" })}
            >
              <span className="eq-stabile-table" />
              {fins.map((f) => (
                <span
                  key={f.id}
                  className="eq-fin-shadow"
                  style={cssVars({
                    "--a": `${f.angle}deg`,
                    "--reach": `${f.reach}px`,
                    "--w": `${f.w}px`,
                  })}
                />
              ))}
              <span className="eq-stabile-spine" />
              {fins.map((f, i) => (
                <div
                  key={f.id}
                  className="eq-fin"
                  data-facing={i === index ? "" : undefined}
                  style={cssVars({
                    "--a": `${f.angle}deg`,
                    "--drop": String(f.drop),
                    "--reach": `${f.reach}px`,
                  })}
                >
                  <span className="eq-fin-arm" />
                  {/* The plate's back face and, between, its cut edge. */}
                  {[2, 1].map((layer) => (
                    <svg
                      key={layer}
                      focusable="false"
                      viewBox={`${f.x} ${f.y} ${f.w} ${f.h}`}
                      width={f.w}
                      height={f.h}
                      className={
                        layer === 2
                          ? "eq-fin-layer eq-fin-back"
                          : "eq-fin-layer eq-fin-gauge"
                      }
                      style={cssVars({
                        "--x": `${f.x}px`,
                        "--y": `${f.y}px`,
                        "--layer": String(layer),
                      })}
                    >
                      <path d={f.path} />
                    </svg>
                  ))}
                  <svg
                    focusable="false"
                    viewBox={`${f.x} ${f.y} ${f.w} ${f.h}`}
                    width={f.w}
                    height={f.h}
                    className="eq-fin-plate"
                    style={cssVars({
                      "--x": `${f.x}px`,
                      "--y": `${f.y}px`,
                      "--layer": "0",
                    })}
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
            focusable="false"
            viewBox="-80 -14 160 28"
            className="eq-stabile-base"
          >
            <path d="M0 -12V0M-34 7L0 -2L34 7M0 -2V9" />
          </svg>
        </div>
      </div>
      {/*
        The groups as a checklist beside it, every one written out; the fin
        square to you is marked. Pressing one turns its fin round (the
        slider is the keyboard's way, so these stay out of the tab order).
      */}
      <figcaption className="eq-stabile-label">
        <ol>
          {fins.map((f, i) => (
            <li
              key={f.id}
              className={i === index ? "is-on" : undefined}
              aria-current={i === index ? "true" : undefined}
            >
              <button
                type="button"
                tabIndex={-1}
                className="eq-stabile-row"
                onClick={() => face(i)}
              >
                <span className="label figures">
                  Fin {pad2(i + 1)} &middot; {plural(f.items.length, "skill")}
                </span>
                <span className="eq-stabile-title">{f.title}</span>
                <span className="eq-stabile-items">{f.items.join(", ")}</span>
              </button>
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}
