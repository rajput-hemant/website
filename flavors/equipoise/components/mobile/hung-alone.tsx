"use client";

import * as React from "react";
import { LazySceneLoader } from "@/flavors/equipoise/components/scene/lazy-scene-loader";
import type { Tipped } from "@/flavors/equipoise/lib/mobile/alone";
import { elementItem, encodeBoard } from "@/flavors/equipoise/lib/mobile/board";
import type { ElementSource } from "@/flavors/equipoise/lib/mobile/elements";
import type { Elevation } from "@/flavors/equipoise/lib/mobile/elevation";
import { WEIGHT_EVENT } from "@/flavors/equipoise/lib/mobile/events";
import type { Tag } from "@/flavors/equipoise/lib/mobile/labels";
import { cn, cssVars } from "@/flavors/equipoise/lib/utils";

import { ElevationDrawing } from "./elevation-drawing";

export type HungAloneProps = {
  source: ElementSource;
  newest: number | null;
  tools: readonly string[];
  /** Per tool, the sentence of the entry that names it, or null. */
  lines: readonly (string | null)[];
  /** The drawing with every weight on, from the server. */
  picture: Elevation;
  /** Labels for the weights (element 1..n), placed by the model. */
  placed: readonly Tag[];
  /** The frame's width over height. */
  aspect: number;
  className?: string;
};

const loadAlone = () => import("@/flavors/equipoise/lib/mobile/alone");

/**
 * One sheet hung alone with a weight for every tool it was made with. Each
 * tool is a toggle: take it off and the arm tips toward the sheet (in the
 * scene it swings there; without the scene the drawing is redrawn tipped),
 * and a line says by how much and what the entry says the tool did. The
 * scene's own clicks on a weight arrive as {@link WEIGHT_EVENT}.
 */
export function HungAlone({
  source,
  newest,
  tools,
  lines,
  picture,
  placed,
  aspect,
  className,
}: HungAloneProps) {
  const [off, setOff] = React.useState<readonly number[]>([]);
  const [tippedFor, setTippedFor] = React.useState<{
    key: string;
    tipped: Tipped;
  } | null>(null);
  const [last, setLast] = React.useState<number | null>(null);
  const board = encodeBoard([source], -1, {
    aspects: [aspect],
    alone: { tools, off, newest },
  });
  const offKey = off.join(",");
  const still =
    off.length > 0 && tippedFor?.key === offKey ? tippedFor.tipped : null;

  const toggle = React.useCallback((tool: number) => {
    setLast(tool);
    setOff((now) =>
      now.includes(tool)
        ? now.filter((t) => t !== tool)
        : [...now, tool].sort((a, b) => a - b)
    );
  }, []);

  React.useEffect(() => {
    const onWeight = (e: Event) => {
      if (e instanceof CustomEvent && typeof e.detail === "number") {
        toggle(e.detail);
      }
    };
    addEventListener(WEIGHT_EVENT, onWeight);
    return () => removeEventListener(WEIGHT_EVENT, onWeight);
  }, [toggle]);

  // The scene reads boards from the store; the slot's attribute changing
  // is not a DOM change it watches, so tell it directly.
  React.useEffect(() => {
    let live = true;
    void import("@/lib/scene/store").then(({ sceneStore }) => {
      if (live && sceneStore.getState().board !== board) {
        sceneStore.setState({ board });
      }
    });
    return () => {
      live = false;
    };
  }, [board]);

  // The still picture and the tip, for the poster and the caption.
  React.useEffect(() => {
    if (off.length === 0) return;
    let live = true;
    void loadAlone().then(({ aloneModel, tipped }) => {
      if (!live) return;
      setTippedFor({
        key: off.join(","),
        tipped: tipped(aloneModel(source, newest, tools, aspect), off),
      });
    });
    return () => {
      live = false;
    };
  }, [off, source, newest, tools, aspect]);

  const lastTool = last !== null ? tools[last] : undefined;
  const lastLine = last !== null ? (lines[last] ?? null) : null;
  const tip = still ? Math.round(Math.abs(still.tip)) : 0;

  return (
    <div className={cn("grid gap-6", className)}>
      <div
        data-scene-slot
        data-scene-route="project"
        data-scene-board={board}
        style={cssVars({ "--eq-a": String(aspect) })}
        className="eq-frame eq-alone relative w-full"
      >
        <div
          data-scene-poster
          aria-hidden
          className="absolute inset-0 transition-opacity duration-(--duration-ui)"
        >
          <ElevationDrawing drawing={still?.drawing ?? picture} />
        </div>
        <LazySceneLoader route="project" />
        <div aria-hidden className="pointer-events-none absolute inset-0 z-20">
          {placed.map((tag) => {
            const tool = tag.element - 1;
            return (
              <span
                key={tag.element}
                data-eq-tag={tag.element}
                data-scene-item={elementItem(tag.element)}
                data-off={off.includes(tool) ? "" : undefined}
                className="eq-tag eq-weight-tag absolute"
                style={{
                  left: `${tag.u * 100}%`,
                  top: `${tag.v * 100}%`,
                  ...cssVars({
                    "--dx": `${((still?.du[tag.element] ?? 0) * 100).toFixed(2)}cqw`,
                    "--dy": `${((still?.dv[tag.element] ?? 0) * 100).toFixed(2)}cqh`,
                  }),
                }}
              >
                <span className="caption">{tag.name ?? tools[tool]}</span>
              </span>
            );
          })}
        </div>
      </div>

      {tools.length > 0 ? (
        <fieldset className="min-w-0">
          <legend className="label">
            Weights · {tools.length} {tools.length === 1 ? "tool" : "tools"}
          </legend>
          <p className="mt-2 max-w-[46ch] text-sm text-soft">
            One weight for each tool the work was made with; together they
            balance the sheet. Take one off and see the arm tip.
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {tools.map((tool, i) => {
              const on = !off.includes(i);
              return (
                <li key={`${tool}-${i}`} data-scene-item={elementItem(i + 1)}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(i)}
                    className="eq-weight inline-flex min-h-11 items-center gap-2.5 border border-line-strong px-3.5 text-sm font-medium"
                  >
                    <span aria-hidden className="eq-weight-disc" />
                    {tool}
                    <span className="sr-only">{on ? ", hung" : ", off"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p aria-live="polite" className="mt-4 min-h-[4.5em] text-sm">
            {off.length === 0 ? (
              <span className="text-soft">
                Every weight on: the arm hangs level.
              </span>
            ) : (
              <>
                <span className="font-medium">
                  {off.length === 1
                    ? `Without ${tools[off[0] ?? 0]}`
                    : `Without ${off.length} of its tools`}
                  , the arm tips {tip}° toward the sheet.
                </span>{" "}
                {lastTool && off.includes(last ?? -1) ? (
                  lastLine ? (
                    <span className="caption text-soft">
                      {lastTool} in the entry: &ldquo;{lastLine}&rdquo;
                    </span>
                  ) : (
                    <span className="caption text-soft">
                      The entry does not name {lastTool}.
                    </span>
                  )
                ) : null}
              </>
            )}
          </p>
        </fieldset>
      ) : null}
    </div>
  );
}
