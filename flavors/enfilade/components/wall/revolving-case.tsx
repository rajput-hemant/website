"use client";

import * as React from "react";
import { capital, spell } from "@/flavors/enfilade/lib/gallery";
import {
  caseBays,
  dragTurn,
  faceAt,
  faceDepth,
  faceStep,
  settleFilled,
  turnTo,
} from "@/flavors/enfilade/lib/objects";
import { cn, cssVars } from "@/flavors/enfilade/lib/utils";

import { useSideDrag } from "./use-side-drag";

export type CaseFace = { id: string; title: string; items: readonly string[] };

const count = (n: number) => `${n} ${n === 1 ? "material" : "materials"}`;

/**
 * The materials in a revolving case: a glass column on a turntable, one
 * face to each case of materials, its labels laid on the shelf. The
 * column has at least eight bays, so the faces either side of the front
 * stand open at 45 degrees and can be read; bays past the last face stand
 * at the back, frosted, the two beside the round carrying the case's own
 * label. The case turns full circle: a pull past the first face carries
 * on round the back to the last, and it never rests on an empty bay. Turn it
 * by a sideways drag across the glass (a vertical swipe still scrolls),
 * a press on a face at the side, the arrow keys, Home and End on the case
 * itself (one tab stop, a slider), or the turn buttons under it. The
 * column turns by a CSS transform and settles, so nothing runs at rest.
 * With motion off it stands still and shows one face at a time; in print
 * every case is listed flat.
 */
export function RevolvingCase({ cases }: { cases: readonly CaseFace[] }) {
  const n = cases.length;
  const [turn, setTurn] = React.useState(0);
  const [dragging, setDragging] = React.useState(false);
  const drum = React.useRef<HTMLDivElement>(null);
  const base = React.useRef(0);
  const width = React.useRef(1);
  // The bays round the column: the faces, then empty frosted bays at the back.
  const m = caseBays(n);
  const front = faceAt(turn, m);

  const writeTurn = (angle: number) =>
    drum.current?.style.setProperty("--turn", `${angle}deg`);

  const drag = useSideDrag({
    onStart: () => {
      base.current = turn;
      // The face's own width: the box of the turned column is 0 px wide at
      // 90 degrees, which would make one pixel a whole face.
      width.current = drum.current?.offsetWidth || 1;
      setDragging(true);
    },
    onMove: (dx) => writeTurn(dragTurn(base.current, dx, width.current, m)),
    onEnd: (dx) => {
      const next = settleFilled(
        dragTurn(base.current, dx, width.current, m),
        n,
        m,
        base.current
      );
      writeTurn(next);
      setDragging(false);
      setTurn(next);
    },
  });

  if (n === 0) return null;
  const go = (index: number) => setTurn((t) => turnTo(t, index, m));
  const current = cases[front];
  const total = cases.reduce((sum, c) => sum + c.items.length, 0);

  const onKeyDown = (event: React.KeyboardEvent) => {
    const k = event.key;
    const step =
      k === "ArrowRight" || k === "ArrowUp" || k === "PageUp"
        ? 1
        : k === "ArrowLeft" || k === "ArrowDown" || k === "PageDown"
          ? -1
          : 0;
    if (step !== 0) {
      event.preventDefault();
      go(Math.min(n - 1, Math.max(0, front + step)));
    } else if (k === "Home" || k === "End") {
      event.preventDefault();
      go(k === "Home" ? 0 : n - 1);
    }
  };

  return (
    <div className="case-turn">
      <div
        className="case-stage"
        {...drag.props}
        onClick={(event) => {
          if (drag.dragged()) return;
          if (!(event.target instanceof Element)) return;
          const face = event.target.closest("[data-face]");
          const i = Number(face?.getAttribute("data-face"));
          if (face && Number.isInteger(i) && i !== front) go(i);
          // A press on a labelled bay turns on round the back, the way it stands.
          const bay = Number(
            event.target.closest("[data-bay]")?.getAttribute("data-bay")
          );
          if (!face && Number.isInteger(bay) && bay >= n) {
            setTurn((t) => settleFilled(turnTo(t, bay, m), n, m, t));
          }
        }}
      >
        <div
          ref={drum}
          data-dragging={dragging ? "" : undefined}
          className="case-drum"
          style={cssVars({
            "--turn": `${turn}deg`,
            "--step": `${faceStep(m)}deg`,
            "--depth": String(faceDepth(m)),
          })}
        >
          {cases.map((c, i) => (
            <section
              key={c.id}
              data-face={i}
              data-front={i === front ? "" : undefined}
              aria-hidden={i === front ? undefined : true}
              aria-label={i === front ? `Case ${i + 1}, ${c.title}` : undefined}
              className="case-face"
              style={cssVars({ "--i": String(i) })}
            >
              <p className="flex items-baseline justify-between gap-3 smallcaps">
                <span>Case {i + 1}</span>
                <span>{count(c.items.length)}</span>
              </p>
              <h3 className="mt-2 font-display text-[1.75rem] leading-tight">
                {c.title}
              </h3>
              <ul className="case-shelf">
                {c.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
          {Array.from({ length: m - n }, (_, k) => {
            const bay = n + k;
            // The bays either side of the round carry the case's own label.
            const after = bay === n;
            const before = bay === m - 1;
            const to = after ? cases[0] : before ? cases[n - 1] : undefined;
            return (
              <div
                key={bay}
                aria-hidden
                data-bay={bay}
                data-label={to ? "" : undefined}
                className="case-bay"
                style={cssVars({ "--i": String(bay) })}
              >
                {to ? (
                  <>
                    <p className="smallcaps">The case</p>
                    <p className="mt-2 font-display text-[1.5rem] leading-tight">
                      {capital(spell(n))} cases, {count(total)}
                    </p>
                    <ol className="case-index">
                      {cases.map((c, i) => (
                        <li key={c.id}>
                          <span>{i + 1}</span> {c.title}
                        </li>
                      ))}
                    </ol>
                    <p className="case-onward smallcaps">
                      {after ? "On round to case 1" : `Back round to case ${n}`}
                      , {to.title}
                    </p>
                  </>
                ) : null}
              </div>
            );
          })}
        </div>
        <span aria-hidden className="case-plinth" />
      </div>
      {n > 1 ? (
        <div data-print="hide" className="case-foot">
          <div
            role="slider"
            tabIndex={0}
            aria-label="Turn the case"
            aria-valuemin={1}
            aria-valuemax={n}
            aria-valuenow={front + 1}
            aria-valuetext={
              current
                ? `${current.title}, case ${front + 1} of ${n}, ${count(current.items.length)}`
                : undefined
            }
            aria-orientation="horizontal"
            className="case-dial"
            onKeyDown={onKeyDown}
          >
            {cases.map((c, i) => (
              <span
                key={c.id}
                aria-hidden
                className={cn("case-notch", i === front && "is-front")}
                onClick={() => go(i)}
              >
                <span className="case-notch-mark" />
                <span className="case-notch-name">{c.title}</span>
              </span>
            ))}
          </div>
          <p className="text-sm text-soft">
            {capital(spell(n))} cases on one turntable. Drag the glass sideways,
            press a face at the side or a name on the dial, or focus the dial
            and use the arrow keys.
          </p>
        </div>
      ) : null}
    </div>
  );
}
