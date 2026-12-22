import { screenY, SHEET, type Relief } from "@/flavors/survey/lib/relief";
import { trialPoints } from "@/flavors/survey/lib/scene/poses";
import { cn } from "@/flavors/survey/lib/utils";

import { bandWindow } from "./ground-band";

/**
 * Summit names with their spot heights, and the year columns, lettered in
 * sheet units for a whole-sheet band's overlay, where the sheet letters
 * them (see `placeLabels`). On a phone's 4:3 cut the letters are drawn
 * larger and only the current summit's name is kept. Decorative: the page
 * says the same in text.
 */
export function BandLettering({
  relief,
  years = true,
}: {
  relief: Relief;
  years?: boolean;
}) {
  const y1 = SHEET.Y0 + SHEET.P * SHEET.YS;
  return (
    <g>
      {relief.summits.map((s) => {
        const y = screenY(s.p, s.h);
        return (
          <g key={s.id}>
            <circle
              cx={s.x}
              cy={y}
              r={1.8}
              className={s.current ? "fill-revision" : "fill-ink"}
            />
            <text
              x={s.x + s.label.dx}
              y={y + s.label.dy}
              textAnchor="middle"
              className={cn(
                "halo font-display text-[11px] tracking-[0.18em]",
                s.current
                  ? "fill-revision max-sm:text-[18px]"
                  : "fill-ink max-sm:hidden"
              )}
            >
              {s.company.toUpperCase()}
              <tspan dx={5} className="font-sans font-semibold tracking-normal">
                {s.h}
              </tspan>
            </text>
          </g>
        );
      })}
      {years
        ? Array.from({ length: relief.to - relief.from }, (_, i) => (
            <text
              key={i}
              x={SHEET.X0 + i * relief.yearW + 4}
              y={y1 - 12}
              className="halo fill-water font-sans text-[10.5px] font-medium tabular-nums max-sm:text-[17px]"
            >
              {relief.from + i}
            </text>
          ))
        : null}
    </g>
  );
}

/**
 * The notebook's cairn, lettered where it stands on the current summit:
 * a leader up from the stones to "Cairn" and how many entries it holds,
 * at a size that reads at the band's scale.
 */
export function CairnLabel({
  relief,
  count,
}: {
  relief: Relief;
  count: number;
}) {
  const summit = relief.summits.find((s) => s.current) ?? relief.summits[0];
  if (!summit) return null;
  const win = bandWindow(relief, "ask");
  const u = win.w / 40;
  const x = summit.x;
  const y = screenY(summit.p, summit.h) - u * 1.2;
  const top = Math.max(win.cy - win.h / 2 + u * 2.6, y - u * 3.2);
  return (
    <g>
      <path
        d={`M${x} ${y}V${top + u * 0.5}`}
        className="stroke-ink"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
      <text
        x={x}
        y={top - u * 1.1}
        textAnchor="middle"
        className="halo fill-ink font-display tracking-[0.2em]"
        style={{ fontSize: `${u}px` }}
      >
        CAIRN
      </text>
      <text
        x={x}
        y={top}
        textAnchor="middle"
        className="halo fill-ink-soft font-serif italic"
        style={{ fontSize: `${u * 0.9}px` }}
      >
        {count} {count === 1 ? "entry" : "entries"}
      </text>
    </g>
  );
}

/** Each trial's stake on the lab's band, lettered with its title and year. */
export function StakeLabels({
  relief,
  trials,
}: {
  relief: Relief;
  trials: readonly { slug: string; title: string; year: number }[];
}) {
  const win = bandWindow(relief, "lab");
  const u = win.w / 52;
  const at = new Map(trialPoints(relief).map((t) => [t.slug, t]));
  return (
    <g>
      {trials.map((trial) => {
        const stake = at.get(trial.slug);
        if (!stake) return null;
        const x = stake.x;
        const y = screenY(stake.p) - u * 3.4;
        return (
          <g key={trial.slug}>
            <text
              x={x + u * 0.8}
              y={y}
              className="halo fill-ink font-display tracking-[0.16em]"
              style={{ fontSize: `${u}px` }}
            >
              {trial.title.toUpperCase()}
            </text>
            <text
              x={x + u * 0.8}
              y={y + u * 1.2}
              className="halo fill-wood font-sans font-semibold tabular-nums"
              style={{ fontSize: `${u * 0.85}px` }}
            >
              TRIAL · {trial.year}
            </text>
          </g>
        );
      })}
    </g>
  );
}
