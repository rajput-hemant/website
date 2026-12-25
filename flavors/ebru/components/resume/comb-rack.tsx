"use client";

import * as React from "react";
import {
  combAt,
  combOf,
  drawFor,
  STRIP_H,
  STRIP_W,
  stripeEdges,
  stripeInk,
  stripePaths,
} from "@/flavors/ebru/lib/comb-rack";
import { SKILL_POTS } from "@/flavors/ebru/lib/marbling/pigments";
import { cssVars } from "@/flavors/ebru/lib/utils";

import type { SkillGroup } from "@/lib/data/types";
import { useRangeScrub } from "@/components/semantic/showcase/use-range-scrub";

/** Pixels a press may travel before it is a drag (a touch: sideways only). */
const SLOP = 6;
/** A comb on the rack: tines this far apart, in its own drawing's units. */
const TINE = 8;
/** The comb's height on the rack, back and tines. */
const COMB_H = 54;

const potOf = (i: number) => SKILL_POTS[i % SKILL_POTS.length]?.hex ?? "#333";
/** A stripe's ink: a pot, or the sheet's bare paper (-1). */
const ink = (i: number) => (i < 0 ? "#efe7d4" : potOf(i));

/**
 * A comb as it hangs on the rack: its back, and a tine for each skill.
 * Taken down, only its peg is left and the comb's place on the rail.
 */
function RackComb({ tines, taken }: { tines: number; taken: boolean }) {
  const w = tines * TINE + 12;
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${w} ${COMB_H}`}
      width={w}
      height={COMB_H}
      className="eb-rack-comb"
      data-taken={taken ? "" : undefined}
    >
      <rect
        className="eb-comb-peg"
        x={w / 2 - 3.5}
        y="0"
        width="7"
        height="8"
        rx="1"
      />
      <g className="eb-rack-body">
        <path
          className="eb-tines"
          d={Array.from(
            { length: tines },
            (_, i) => `M${6 + TINE / 2 + i * TINE} 17V${COMB_H - 2}`
          ).join("")}
        />
        <rect
          className="eb-wood"
          x="1"
          y="6"
          width={w - 2}
          height="12"
          rx="2.5"
        />
      </g>
    </svg>
  );
}

/**
 * The comb rack: each group of skills is a comb hung on a rail, one tine
 * for each skill in it. Take one down (a press, a tap, Enter) and draw it
 * across the trial strip below, through stripes of the shelf's pots, one
 * pot for each group: a sideways drag on the strip (a vertical swipe
 * still scrolls), or the range for the keyboard. Every tine catches the
 * stripes into a point, so a comb of many skills combs fine and a short
 * one coarse. It draws only on the reader's own events, never a frame of
 * its own, and the stripes stay as they were left.
 */
export function CombRack({ groups }: { groups: readonly SkillGroup[] }) {
  const [chosen, setChosen] = React.useState(0);
  const [draw, setDraw] = React.useState(0);
  // On a phone the rack folds to its heading until opened (CSS: from lg it
  // is always open, and the button is gone), so the sheet comes soon.
  const [open, setOpen] = React.useState(false);
  const strip = React.useRef<SVGSVGElement>(null);
  const clip = `eb-strip-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const body = `${clip}-body`;
  const group = groups[chosen];
  const comb = React.useMemo(() => combOf(group?.items.length ?? 1), [group]);
  const paths = React.useMemo(() => stripePaths(comb, draw), [comb, draw]);
  const edges = React.useMemo(() => stripeEdges(), []);
  const pots = Math.max(1, Math.min(groups.length, SKILL_POTS.length));
  const scrub = useRangeScrub({
    onScrub: (share) => setDraw(Math.round(share * 100) / 100),
  });

  // A sideways drag on the strip draws the comb to the pointer.
  React.useEffect(() => {
    const svg = strip.current;
    if (!svg) return;
    let press: {
      id: number;
      x: number;
      y: number;
      touch: boolean;
      drawing: boolean;
      moved: boolean;
    } | null = null;
    const toDraw = (clientX: number) => {
      const r = svg.getBoundingClientRect();
      if (!r.width) return;
      setDraw(drawFor(((clientX - r.left) / r.width) * STRIP_W));
    };
    const end = () => {
      press = null;
      svg.removeAttribute("data-drawing");
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("pointermove", move);
    };
    function up(e: PointerEvent) {
      if (!press || e.pointerId !== press.id) return;
      // A press let go where it began sets the comb there.
      if (!press.moved && e.target instanceof Node && svg?.contains(e.target))
        toDraw(e.clientX);
      end();
    }
    function cancel(e: PointerEvent) {
      if (press && e.pointerId === press.id) end();
    }
    function move(e: PointerEvent) {
      if (!press || e.pointerId !== press.id) return;
      // A mouse that moves with no button held was let go unseen.
      if (!press.touch && e.buttons === 0) {
        end();
        return;
      }
      const dx = e.clientX - press.x;
      const dy = e.clientY - press.y;
      if (!press.moved && Math.hypot(dx, dy) > SLOP) {
        press.moved = true;
        press.drawing = !press.touch || Math.abs(dx) > Math.abs(dy);
        if (press.drawing) svg?.setAttribute("data-drawing", "");
      }
      if (press.drawing) toDraw(e.clientX);
    }
    const down = (e: PointerEvent) => {
      if (press || e.button !== 0) return;
      press = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        touch: e.pointerType !== "mouse" && e.pointerType !== "pen",
        drawing: false,
        moved: false,
      };
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cancel);
      window.addEventListener("pointermove", move, { passive: true });
    };
    const noDrag = (e: Event) => e.preventDefault();
    svg.addEventListener("pointerdown", down);
    svg.addEventListener("dragstart", noDrag);
    return () => {
      end();
      svg.removeEventListener("pointerdown", down);
      svg.removeEventListener("dragstart", noDrag);
    };
  }, []);

  if (!group) return null;
  // The comb and the range's thumb travel together, edge to edge.
  const combX = combAt(draw);
  const percent = Math.round(draw * 100);
  return (
    <section aria-labelledby="combs-heading" className="eb-combs">
      <div className="eb-combs-head">
        <p className="label">The comb rack</p>
        <h2 id="combs-heading" className="mt-2 text-h3">
          A comb for each kind of work
        </h2>
        {/* Beside the heading on a wide screen, so said there (page.tsx). */}
        <p className="mt-2 max-w-[52ch] text-sm text-soft lg:hidden">
          {groups.length} combs, a tine for each skill. Take one down and draw
          it through the stripes: the more tines, the finer it combs.
        </p>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={body}
          onClick={() => setOpen((o) => !o)}
          className="eb-rack-open press lg:hidden"
        >
          <span aria-hidden className="eb-rack-open-mark" />
          {open ? "Hang the combs back up" : "Take a comb down"}
        </button>
      </div>
      <div
        id={body}
        data-open={open ? "" : undefined}
        className="eb-combs-body"
      >
        <div role="group" aria-label="Combs" className="eb-rack-rail">
          {groups.map((g, i) => (
            <button
              key={g.id}
              type="button"
              aria-pressed={i === chosen}
              onClick={() => setChosen(i)}
              className="eb-rack-hook press"
              style={cssVars({ "--pot": potOf(i) })}
            >
              <RackComb
                tines={Math.max(1, g.items.length)}
                taken={i === chosen}
              />
              <span className="eb-rack-tag">
                <span className="eb-rack-name">{g.title}</span>
                <span className="eb-rack-count">
                  {g.items.length} {g.items.length === 1 ? "tine" : "tines"}
                </span>
              </span>
            </button>
          ))}
        </div>
        <div className="eb-strip-wrap">
          <svg
            ref={strip}
            aria-hidden
            viewBox={`0 0 ${STRIP_W} ${STRIP_H}`}
            preserveAspectRatio="none"
            className="eb-strip"
          >
            <defs>
              <clipPath id={clip}>
                <rect width={STRIP_W} height={STRIP_H} />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clip})`}>
              {paths.map((d, k) => (
                <path
                  key={edges[k] ?? k}
                  d={d}
                  fill={ink(stripeInk(k, pots))}
                />
              ))}
            </g>
            {/*
            The comb in the hand, seen from above: its wooden back trailing
            the stroke, a steel tine for each skill reaching into the size,
            and its shadow on the stripes.
          */}
            <g
              className="eb-strip-comb"
              transform={`translate(${Math.round(combX * 10) / 10} 0)`}
            >
              <rect
                className="eb-strip-comb-shadow"
                x="-15"
                y="-4"
                width="12"
                height={STRIP_H + 8}
                rx="3"
              />
              <path
                className="eb-strip-tines"
                d={comb.tines
                  .map((y) => {
                    const t = Math.round(y * 10) / 10;
                    return `M-11 ${t}H0`;
                  })
                  .join("")}
              />
              {comb.tines.map((y) => (
                <circle
                  key={y}
                  cx="0"
                  cy={Math.round(y * 10) / 10}
                  r="1.6"
                  className="eb-strip-tip"
                />
              ))}
              <rect
                className="eb-strip-back"
                x="-19"
                y="-6"
                width="9"
                height={STRIP_H + 12}
                rx="2.5"
              />
            </g>
          </svg>
        </div>
        {/*
        The range runs the strip's width under it, so thumb and comb travel
        together. A finger on it acts only on a tap or a sideways draw; an
        upright swipe scrolls the page (useRangeScrub).
      */}
        <div {...scrub} className="eb-strip-scrub">
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={percent}
            aria-label="Draw the comb"
            aria-valuetext={`${group.title} comb, ${percent} percent across`}
            onChange={(e) => setDraw(Number(e.target.value) / 100)}
            className="eb-strip-range"
          />
        </div>
        <div className="eb-strip-controls">
          {/* Every group's line, unseen, holds the longest's height: no shift. */}
          <div className="eb-strip-read text-sm text-soft">
            {groups.map((g) => (
              <p key={g.id} aria-hidden className="invisible">
                <Tines group={g} />
              </p>
            ))}
            <p aria-live="polite">
              <Tines group={group} />
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** A comb read out: its group, how many tines, and the skill on each. */
function Tines({ group }: { group: SkillGroup }) {
  return (
    <>
      <span className="text-ink">{group.title}</span>, {group.items.length}{" "}
      {group.items.length === 1 ? "tine" : "tines"}: {group.items.join(", ")}.
    </>
  );
}
