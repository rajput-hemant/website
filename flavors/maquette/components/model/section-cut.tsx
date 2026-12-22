"use client";

import * as React from "react";
import { SceneSlot } from "@/flavors/maquette/components/site/scene-slot";
import { MIN_CUT, setCut, useModel } from "@/flavors/maquette/lib/model-store";
import { cutBay, cutStop, toolsAt } from "@/flavors/maquette/lib/section";

import { pad2 } from "@/lib/pad2";
import { useDragValue } from "@/components/semantic/showcase/use-drag-value";
import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

/**
 * The project page's model: its one piece on a turntable, cut by a
 * vertical section plane. Storeys are the years since the first commit and
 * bays the tools in its stack, so the cut face is a diagram of both. The
 * plane belongs to a native range input; the plan strip under the stage
 * drags it, and each case-study section (`sectionIds`) sets it deeper as
 * the reader reaches it. The live scene pins the years and the cut bay's
 * tools to the cut face; the readout says the same in text for everyone.
 */
export function SectionCut({
  board,
  name,
  years,
  tools,
  cols,
  rows,
  sectionIds,
}: {
  board: string;
  name: string;
  /** One label per storey, ground first. */
  years: readonly string[];
  tools: readonly string[];
  cols: number;
  rows: number;
  sectionIds: readonly string[];
}) {
  const cut = useModel((s) => s.cut);
  const { index } = useSectionProgress(sectionIds, { steps: 4 });
  const count = sectionIds.length;
  React.useEffect(() => {
    if (index >= 0 && count > 0) setCut(cutStop(index, count));
  }, [index, count]);
  // A new page starts whole; leaving it leaves the store whole for the next.
  React.useEffect(() => () => setCut(1), []);

  const { surfaceRef, inputProps, dragging } = useDragValue({
    min: Math.round(MIN_CUT * 100),
    max: 100,
    value: Math.round(cut * 100),
    onChange: (v) => setCut(v / 100),
    span: 320,
  });
  const col = cutBay(cut, cols);
  const whole = cut > 0.995;
  const atCut = toolsAt(tools, col, cols, rows);
  const id = React.useId();

  return (
    <div className="grid gap-4">
      <SceneSlot
        route="project"
        board={board}
        label={`${name}, in section`}
        hint="Drag to turn the piece · drag the plan strip to move the cut"
        stageClassName="aspect-[16/11] max-sm:aspect-[6/5]"
        overlay={
          <>
            {years.map((year, k) => (
              <span
                key={`s${k}`}
                data-mq-cut={`storey:${k}`}
                className="absolute top-0 left-0 opacity-0"
              >
                <span className="ml-3 inline-block -translate-y-1/2 rounded-[2px] bg-raise/85 px-1 num text-ink">
                  {year}
                </span>
              </span>
            ))}
            {whole ? null : (
              <span
                data-mq-cut="top:0"
                className="absolute top-0 left-0 opacity-0"
              >
                <span className="ml-2 inline-grid -translate-y-full gap-0.5 rounded-[2px] bg-raise/90 px-2 py-1 text-xs whitespace-nowrap text-ink shadow-vitrine">
                  <span className="num">Bay {pad2(col + 1)}</span>
                  {atCut.map((tool, r) => (
                    <span key={r}>{tool ?? "Open bay"}</span>
                  ))}
                </span>
              </span>
            )}
          </>
        }
      />
      <div className="grid gap-2">
        <label htmlFor={id} className="caps">
          Section plane <span className="sr-only">through {name}</span>
        </label>
        <div
          ref={surfaceRef}
          aria-hidden
          data-dragging={dragging || undefined}
          className="relative grid h-14 cursor-ew-resize touch-pan-y select-none"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: cols * rows }, (_, k) => {
            const c = k % cols;
            return (
              <span
                key={k}
                data-cut-bay={c === col && !whole ? "" : undefined}
                className="border border-line-strong bg-raise transition-colors duration-(--duration-ui) data-cut-bay:bg-wood/30"
                style={{ opacity: c > col && !whole ? 0.35 : 1 }}
              />
            );
          })}
          <span
            className="pointer-events-none absolute -inset-y-2 w-0 border-l-2 border-dashed border-cut"
            style={{ left: `${(cut * 100).toFixed(2)}%` }}
          >
            <span className="absolute -top-1 -left-2 grid size-4 place-items-center rounded-full bg-cut text-[0.625rem] leading-none text-ground">
              A
            </span>
          </span>
        </div>
        <input
          id={id}
          {...inputProps}
          type="range"
          aria-valuetext={
            whole
              ? "Whole piece, nothing cut"
              : `Cut at bay ${col + 1} of ${cols}`
          }
          className="sr-only"
        />
        <output htmlFor={id} className="flex flex-wrap gap-x-3 num">
          {whole ? (
            <span>Whole piece: drag the strip or read on to cut it</span>
          ) : (
            <>
              <span>
                Cut A at bay {pad2(col + 1)} of {pad2(cols)}
              </span>
              <span className="text-ink">
                {atCut.map((tool) => tool ?? "open bay").join(" / ")}
              </span>
            </>
          )}
        </output>
      </div>
    </div>
  );
}

/**
 * The cut on a phone, where the model scrolls away above the story: a
 * small elevation of the piece that stays at the top of the screen while
 * the story is read, its kept part in card, the part the plane took in
 * dashes, the plane at A, and the bay it cuts with its tools. It follows
 * the same plane as the model; the slider above stays its control.
 */
export function CutStrip({
  cols,
  rows,
  storeys,
  tools,
  className,
}: {
  cols: number;
  rows: number;
  storeys: number;
  tools: readonly string[];
  className?: string;
}) {
  const cut = useModel((s) => s.cut);
  const whole = cut > 0.995;
  const col = cutBay(cut, cols);
  const atCut = toolsAt(tools, col, cols, rows);
  // The elevation: a bay 12 wide, a storey 7 high, at most eight shown.
  const bay = 12;
  const shown = Math.min(8, Math.max(1, storeys));
  const floor = Math.min(7, 40 / shown);
  const w = cols * bay;
  const h = shown * floor;
  const x = cut * w;
  const lines: string[] = [];
  for (let s = 1; s < shown; s++) lines.push(`M0 ${s * floor}H${w}`);
  for (let c = 1; c < cols; c++) lines.push(`M${c * bay} 0V${h}`);

  return (
    <div
      aria-hidden
      className={`flex items-center gap-3 border-b border-line bg-ground/95 py-2 backdrop-blur-sm ${className ?? ""}`}
    >
      <svg
        viewBox={`-2 -6 ${w + 4} ${h + 8}`}
        className="h-11 w-auto shrink-0 overflow-visible"
      >
        <rect
          x={0}
          y={0}
          width={x}
          height={h}
          className="fill-piece stroke-ink"
          strokeWidth={0.8}
        />
        <path d={lines.join("")} className="stroke-ink/40" strokeWidth={0.5} />
        {whole ? null : (
          <>
            <rect
              x={x}
              y={0}
              width={w - x}
              height={h}
              fill="none"
              className="stroke-ink/45"
              strokeWidth={0.7}
              strokeDasharray="2 1.5"
            />
            <rect
              x={x - 1.5}
              y={0}
              width={1.5}
              height={h}
              className="fill-scene-hatch"
            />
            <path
              d={`M${x} -5V${h + 2}`}
              className="stroke-cut"
              strokeWidth={1}
              strokeDasharray="2.5 1.5"
            />
          </>
        )}
      </svg>
      <p className="min-w-0 text-xs leading-snug">
        {whole ? (
          <span className="num">Whole piece, nothing cut yet</span>
        ) : (
          <>
            <span className="num">
              Cut A · bay {pad2(col + 1)} of {pad2(cols)}
            </span>
            <span className="block truncate text-ink">
              {atCut.map((tool) => tool ?? "open bay").join(" / ")}
            </span>
          </>
        )}
      </p>
    </div>
  );
}
