import type { LoomDraft } from "@/flavors/jacquard/lib/tie-up";
import { cn } from "@/flavors/jacquard/lib/utils";
import { yarnClass } from "@/flavors/jacquard/lib/weave";

import { pad2 } from "@/lib/pad2";

/** Label columns and rows around the four blocks, in cell units. */
const LEFT = 8.5;
const TOP = 7.5;

/**
 * About as a full weaving draft (`lib/tie-up.ts`), drawn the way a weaver
 * draws one: the threading at the top left (every skill an end, on its
 * group's shaft), the tie-up at the top right (which shafts each role's
 * treadle lifts), the treadling at the bottom right (the roles in the order
 * they were worked) and the drawdown at the bottom left, which is the
 * cloth that loom weaves. Server-rendered SVG; the key under it says the
 * same in words. Pointing at a role or a skill lights its picks and ends
 * here (`DraftLift`) and in the cloth.
 */
export function LoomDraftFigure({ draft }: { draft: LoomDraft }) {
  const E = Math.max(1, draft.ends.length);
  const S = draft.shafts.length;
  const R = draft.treadles.length;
  const gap = 1;
  const tieX = LEFT + E + gap;
  const downY = TOP + S + gap;
  const width = tieX + R + 0.5;
  const height = downY + R + 1.4;

  let grid = "";
  const box = (x: number, y: number, w: number, h: number) => {
    for (let i = 0; i <= w; i++) grid += `M${x + i} ${y}v${h}`;
    for (let j = 0; j <= h; j++) grid += `M${x} ${y + j}h${w}`;
  };
  box(LEFT, TOP, E, S);
  box(tieX, TOP, R, S);
  box(LEFT, downY, E, R);
  box(tieX, downY, R, R);

  const shaftY = (shaft: number) => TOP + (S - 1 - shaft);

  return (
    <figure
      aria-labelledby="loom-draft-caption"
      className="loom-draft m-0 min-w-0"
    >
      {/* On a phone the draft scrolls sideways; the keyboard can scroll it too. */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Threading draft, scrolls sideways"
        className="-mx-gutter overflow-x-auto px-gutter outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus sm:mx-0 sm:px-0"
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Threading draft: ${E} skills threaded on ${S} shafts, one treadle per role, ${R} roles. The drawdown shows the skills each role lifts.`}
          // A phone scrolls a wider draft, so its lettering stays at 10px.
          className="block w-full min-w-[54rem] overflow-visible sm:min-w-[40rem]"
        >
          <path
            d={grid}
            className="fill-none stroke-rule [stroke-width:1] [vector-effect:non-scaling-stroke]"
          />
          {/* Block names. */}
          <g className="fill-ink-faint font-mono text-[0.64px] tracking-[0.08em] uppercase">
            <text x={LEFT} y={TOP + S + 0.75}>
              Threading
            </text>
            <text x={tieX} y={TOP - 0.35}>
              Tie-up
            </text>
            <text x={tieX} y={downY + R + 0.9}>
              Treadling
            </text>
            <text x={LEFT} y={downY + R + 0.9}>
              Drawdown
            </text>
          </g>
          {/* Skill names over their ends. */}
          {draft.ends.map((end, i) => (
            <text
              key={`n-${i}`}
              data-lift-end={i}
              data-scene-item={`skill:${end.skill.toLowerCase()}`}
              transform={`translate(${LEFT + i + 0.68} ${TOP - 0.3}) rotate(-90)`}
              className="lift-name fill-ink-soft font-mono text-[0.64px]"
            >
              {end.skill}
            </text>
          ))}
          {/* Shaft names, one per group. */}
          {draft.shafts.map((group, shaft) => (
            <text
              key={group.id}
              x={LEFT - 0.4}
              y={shaftY(shaft) + 0.7}
              textAnchor="end"
              className="fill-ink-soft font-mono text-[0.64px]"
            >
              {group.title} · {shaft + 1}
            </text>
          ))}
          {/* Role names, one per treadle row, oldest first. */}
          {draft.treadles.map((treadle, r) => (
            <text
              key={treadle.role.id}
              data-lift-row={r}
              data-scene-item={`role:${treadle.role.id}`}
              x={LEFT - 0.4}
              y={downY + r + 0.7}
              textAnchor="end"
              className="lift-name fill-ink font-mono text-[0.64px]"
            >
              {treadle.role.company}
            </text>
          ))}
          {/* Treadle numbers under the tie-up. */}
          {draft.treadles.map((treadle, r) => (
            <text
              key={`t-${treadle.role.id}`}
              x={tieX + r + 0.5}
              y={TOP + S + 0.75}
              textAnchor="middle"
              className="fill-ink-faint font-mono text-[0.64px]"
            >
              {pad2(r + 1)}
            </text>
          ))}
          {/* Threading: each end on its shaft. */}
          {draft.ends.map((end, i) => (
            <rect
              key={`th-${i}`}
              data-end={i}
              x={LEFT + i + 0.15}
              y={shaftY(end.shaft) + 0.15}
              width=".7"
              height=".7"
              className={cn("lift thread", yarnClass[end.kind])}
            />
          ))}
          {/* Tie-up: a treadle lifts the shafts it is tied to. */}
          {draft.treadles.map((treadle, r) =>
            treadle.lifts.map((shaft) => (
              <circle
                key={`tie-${r}-${shaft}`}
                data-row={r}
                cx={tieX + r + 0.5}
                cy={shaftY(shaft) + 0.5}
                r=".3"
                className="lift tie"
              />
            ))
          )}
          {/* Treadling: one treadle per pick, in the order worked. */}
          {draft.treadles.map((treadle, r) => (
            <rect
              key={`tr-${treadle.role.id}`}
              data-row={r}
              x={tieX + r + 0.18}
              y={downY + r + 0.18}
              width=".64"
              height=".64"
              rx=".1"
              className="lift treadle"
            />
          ))}
          {/* Drawdown: the cloth. */}
          {draft.drawdown.map((row, r) =>
            row.map((up, i) => {
              const end = draft.ends[i];
              return up && end ? (
                <rect
                  key={`d-${r}-${i}`}
                  data-row={r}
                  data-end={i}
                  x={LEFT + i + 0.08}
                  y={downY + r + 0.08}
                  width=".84"
                  height=".84"
                  className={cn("lift down", yarnClass[end.kind])}
                />
              ) : null;
            })
          )}
        </svg>
      </div>
      <figcaption
        id="loom-draft-caption"
        className="mt-4 grid gap-1.5 border-t border-rule pt-2.5 text-sm leading-snug text-ink-soft md:grid-cols-[auto_1fr] md:gap-4"
      >
        <span className="label">Fig. · Threading draft</span>
        <span>
          Skills are the warp, threaded on one shaft per group. Each role is a
          treadle, tied to the groups its own description names; pressed in the
          order the roles were worked, the treadles weave the drawdown.
        </span>
      </figcaption>
    </figure>
  );
}
